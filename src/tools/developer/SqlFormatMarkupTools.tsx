import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Play } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

/* 1. SQL INSERT & IN Clause Builders */
export function SqlQueryBuildersTool({
  initialText,
  onStatusChange,
  mode = 'insert',
}: ToolProps & { mode?: 'insert' | 'in-clause' }) {
  const [table, setTable] = useState('users');
  const [raw, setRaw] = useState(
    initialText ||
      (mode === 'insert'
        ? `[\n  { "id": 1, "name": "Ada", "role": "admin" },\n  { "id": 2, "name": "Alan", "role": "user" }\n]`
        : '101\n102\n103\n104\n105')
  );
  const [quoteStrings, setQuoteStrings] = useState(false);

  const output = useMemo(() => {
    if (mode === 'in-clause') {
      const items = Array.from(new Set(raw.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean)));
      const formatted = items.map((v) => {
        if (!quoteStrings && /^-?\d+(?:\.\d+)?$/.test(v)) return v;
        return `'${v.replace(/'/g, "''")}'`;
      });
      return `WHERE id IN (${formatted.join(', ')})`;
    }
    try {
      const parsed = JSON.parse(raw);
      const rows: Record<string, unknown>[] = Array.isArray(parsed) ? parsed : [parsed];
      if (!rows.length || typeof rows[0] !== 'object' || rows[0] === null) return '';
      const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
      const lit = (v: unknown) =>
        v === null || v === undefined ? 'NULL' :
        typeof v === 'number' || typeof v === 'boolean' ? String(v) :
        `'${String(v).replace(/'/g, "''")}'`;
      const values = rows.map((r) => `  (${cols.map((c) => lit(r[c])).join(', ')})`).join(',\n');
      return `INSERT INTO ${table || 'records'} (${cols.join(', ')})\nVALUES\n${values};`;
    } catch {
      return '-- Invalid JSON array input';
    }
  }, [raw, table, mode, quoteStrings]);

  useEffect(() => {
    onStatusChange?.(mode === 'insert' ? 'SQL INSERT generated' : 'SQL IN clause generated');
  }, [output, mode, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center gap-4">
        {mode === 'insert' ? (
          <div>
            <FieldLabel>Table Name</FieldLabel>
            <input value={table} onChange={(e) => setTable(e.target.value)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
        ) : (
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input type="checkbox" checked={quoteStrings} onChange={(e) => setQuoteStrings(e.target.checked)} />
            <span>Force single quotes around numbers</span>
          </label>
        )}
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>{mode === 'insert' ? 'JSON Rows Input' : 'Values (newline or comma separated)'}</FieldLabel>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={10} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2"><FieldLabel>SQL Output</FieldLabel><CopyButton text={output} /></div>
          <textarea readOnly value={output} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
    </div>
  );
}

/* 2. XML Formatter & Validator */
function formatXmlNode(node: Node, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node.textContent?.trim() || '';
    return t;
  }
  if (node.nodeType === Node.COMMENT_NODE) {
    return `${pad}<!--${node.textContent}-->`;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as Element;
  const attrs = Array.from(el.attributes).map((a) => ` ${a.name}="${a.value}"`).join('');
  const children = Array.from(el.childNodes).filter(
    (c) => c.nodeType !== Node.TEXT_NODE || (c.textContent?.trim() || '') !== ''
  );
  if (children.length === 0) return `${pad}<${el.tagName}${attrs} />`;
  if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
    return `${pad}<${el.tagName}${attrs}>${children[0].textContent?.trim()}</${el.tagName}>`;
  }
  const inner = children.map((c) => formatXmlNode(c, indent + 1)).filter(Boolean).join('\n');
  return `${pad}<${el.tagName}${attrs}>\n${inner}\n${pad}</${el.tagName}>`;
}

export function XmlTools({
  initialText,
  onStatusChange,
  mode = 'format',
}: ToolProps & { mode?: 'format' | 'validate' }) {
  const [raw, setRaw] = useState(
    initialText || '<catalog><book id="101"><title>Clean Code</title><author>Robert Martin</author></book></catalog>'
  );

  const result = useMemo(() => {
    const doc = new DOMParser().parseFromString(raw, 'application/xml');
    const errNode = doc.querySelector('parsererror');
    if (errNode) {
      return { valid: false as const, error: errNode.textContent || 'Invalid XML', formatted: '' };
    }
    return { valid: true as const, error: null, formatted: formatXmlNode(doc.documentElement) };
  }, [raw]);

  useEffect(() => {
    onStatusChange?.(result.valid ? 'Valid XML' : 'Invalid XML');
  }, [result.valid, onStatusChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>XML Input</FieldLabel>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>{mode === 'validate' ? 'Validation Result' : 'Formatted XML'}</FieldLabel>
            {result.valid && <CopyButton text={result.formatted} />}
          </div>
          {!result.valid ? (
            <div className="p-3 rounded-lg border text-[12px] space-y-1" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center gap-1.5 font-medium"><AlertCircle size={15} /> Invalid XML</div>
              <div className="font-mono-code">{result.error}</div>
            </div>
          ) : mode === 'validate' ? (
            <div className="p-3 rounded-lg border text-[13px] flex items-center gap-2" style={{ color: 'var(--positive)', borderColor: 'var(--border-hairline)' }}>
              <CheckCircle2 size={16} /> Well-formed XML document
            </div>
          ) : (
            <textarea readOnly value={result.formatted} rows={12} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* 3. HTML & CSS Formatter / Minifier */
function formatHtml(html: string): string {
  const tokens = html.replace(/>\s+</g, '><').replace(/</g, '\n<').replace(/>/g, '>\n').split('\n').map((s) => s.trim()).filter(Boolean);
  let indent = 0;
  const voids = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  return tokens
    .map((tok) => {
      if (tok.startsWith('</')) indent = Math.max(0, indent - 1);
      const line = `${'  '.repeat(indent)}${tok}`;
      const tagMatch = tok.match(/^<([a-zA-Z0-9-]+)/);
      if (tagMatch && !tok.startsWith('</') && !tok.endsWith('/>') && !voids.has(tagMatch[1].toLowerCase())) {
        indent++;
      }
      return line;
    })
    .join('\n');
}

function formatCss(css: string): string {
  return css
    .replace(/\s+/g, ' ')
    .replace(/\s*{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ')
    .replace(/\s*}\s*/g, '\n}\n\n')
    .replace(/\n  \n}/g, '\n}')
    .trim();
}

export function HtmlCssFormatterTool({
  initialText,
  onStatusChange,
  lang = 'html',
  defaultMode = 'format',
}: ToolProps & { lang?: 'html' | 'css'; defaultMode?: 'format' | 'minify' }) {
  const [mode, setMode] = useState<'format' | 'minify'>(defaultMode);
  const [raw, setRaw] = useState(
    initialText ||
      (lang === 'html'
        ? '<div class="card"><h2>Hello Adyber</h2><p>Fast local tools.</p></div>'
        : '.card { display: flex; gap: 12px; padding: 16px; background: #fff; } .card h2 { margin: 0; font-size: 18px; }')
  );

  const output = useMemo(() => {
    if (mode === 'minify') {
      return lang === 'html'
        ? raw.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim()
        : raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').replace(/;}/g, '}').trim();
    }
    return lang === 'html' ? formatHtml(raw) : formatCss(raw);
  }, [raw, lang, mode]);

  useEffect(() => {
    onStatusChange?.(`${lang.toUpperCase()} ${mode}ted (${output.length} chars)`);
  }, [lang, mode, output.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex gap-2">
        {(['format', 'minify'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer" style={{ backgroundColor: mode === m ? 'var(--accent)' : 'var(--bg-raised)', color: mode === m ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
            {m}
          </button>
        ))}
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>{lang.toUpperCase()} Input</FieldLabel>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2"><FieldLabel>Output</FieldLabel><CopyButton text={output} /></div>
          <textarea readOnly value={output} rows={12} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
    </div>
  );
}

/* 4. HTML / CSS / JavaScript Playgrounds */
export function PlaygroundsTool({
  initialText,
  onStatusChange,
  kind = 'html',
}: ToolProps & { kind?: 'html' | 'css' | 'js' }) {
  const [html, setHtml] = useState(initialText && kind === 'html' ? initialText : '<div class="box">\n  <h2>Live Preview</h2>\n  <p>Edit code on the left to see instant updates.</p>\n</div>');
  const [css, setCss] = useState(initialText && kind === 'css' ? initialText : '.box {\n  font-family: system-ui, sans-serif;\n  padding: 20px;\n  border-radius: 12px;\n  background: linear-gradient(135deg, #6366f1, #8b5cf6);\n  color: white;\n}');
  const [js, setJs] = useState(initialText && kind === 'js' ? initialText : 'const nums = [1, 2, 3, 4, 5];\nconst sum = nums.reduce((a, b) => a + b, 0);\nconsole.log("Sum:", sum);\nconsole.log("Squared:", nums.map(n => n * n));');
  const [logs, setLogs] = useState<{ level: string; text: string }[]>([]);

  const runJs = () => {
    const captured: { level: string; text: string }[] = [];
    const fakeConsole = {
      log: (...args: unknown[]) => captured.push({ level: 'log', text: args.map((a) => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }),
      warn: (...args: unknown[]) => captured.push({ level: 'warn', text: args.map(String).join(' ') }),
      error: (...args: unknown[]) => captured.push({ level: 'error', text: args.map(String).join(' ') }),
    };
    try {
      const fn = new Function('console', js);
      const ret = fn(fakeConsole);
      if (ret !== undefined) captured.push({ level: 'return', text: `← ${typeof ret === 'object' ? JSON.stringify(ret) : String(ret)}` });
      onStatusChange?.(`Executed (${captured.length} log lines)`);
    } catch (e) {
      captured.push({ level: 'error', text: e instanceof Error ? e.message : String(e) });
      onStatusChange?.('Runtime error');
    }
    setLogs(captured);
  };

  useEffect(() => {
    if (kind === 'js') runJs();
    else onStatusChange?.(`Live ${kind.toUpperCase()} preview`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  if (kind === 'js') {
    return (
      <div className="space-y-4">
        <PanelCard className="flex items-center justify-between">
          <FieldLabel>JavaScript Sandbox</FieldLabel>
          <button type="button" onClick={runJs} className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
            <Play size={14} /> Run Code
          </button>
        </PanelCard>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelCard>
            <FieldLabel>Script</FieldLabel>
            <textarea value={js} onChange={(e) => setJs(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </PanelCard>
          <PanelCard>
            <FieldLabel>Console Output</FieldLabel>
            <div className="rounded-lg border p-3 font-mono-code text-[12px] min-h-[240px] space-y-1" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              {logs.map((l, i) => (
                <div key={i} style={{ color: l.level === 'error' ? 'var(--negative)' : l.level === 'warn' ? '#f59e0b' : 'var(--text-primary)' }}>
                  {l.text}
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      </div>
    );
  }

  const srcDoc = `<!doctype html><html><head><style>body{margin:16px;font-family:system-ui,sans-serif}${css}</style></head><body>${html}</body></html>`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        {kind === 'html' ? (
          <>
            <FieldLabel>HTML</FieldLabel>
            <textarea value={html} onChange={(e) => setHtml(e.target.value)} rows={7} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
            <FieldLabel>CSS</FieldLabel>
            <textarea value={css} onChange={(e) => setCss(e.target.value)} rows={5} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </>
        ) : (
          <>
            <FieldLabel>CSS</FieldLabel>
            <textarea value={css} onChange={(e) => setCss(e.target.value)} rows={8} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
            <FieldLabel>HTML Markup</FieldLabel>
            <textarea value={html} onChange={(e) => setHtml(e.target.value)} rows={4} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </>
        )}
      </PanelCard>
      <PanelCard>
        <FieldLabel>Sandboxed Preview</FieldLabel>
        <iframe title="Preview" sandbox="" srcDoc={srcDoc} className="w-full h-[320px] rounded-lg border bg-white" style={{ borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
    </div>
  );
}
