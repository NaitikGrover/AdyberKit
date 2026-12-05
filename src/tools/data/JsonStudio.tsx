import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, AlertCircle, CheckCircle2, FileJson, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FileDropZone, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

export type JsonTab = 'format' | 'minify' | 'tree' | 'sort' | 'flatten' | 'typescript';
type IndentOption = '2' | '4' | 'tab';

const SAMPLE_JSON = `{
  "service": "adyber-api",
  "version": 2,
  "active": true,
  "tags": ["fast", "local", "privacy-first"],
  "limits": {
    "maxFileMb": 50,
    "timeoutMs": 3000
  },
  "maintainers": [
    { "name": "Ada Lovelace", "role": "admin" },
    { "name": "Alan Turing", "role": "reviewer" }
  ]
}`;

function getJsonErrorDetails(raw: string, err: unknown): { message: string; line?: number; column?: number } {
  const msg = err instanceof Error ? err.message : 'Invalid JSON';
  const posMatch = msg.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const upToPos = raw.slice(0, pos);
    const lines = upToPos.split('\n');
    return { message: msg, line: lines.length, column: lines[lines.length - 1].length + 1 };
  }
  const lineColMatch = msg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return { message: msg, line: Number(lineColMatch[1]), column: Number(lineColMatch[2]) };
  }
  return { message: msg };
}

function sortObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeys);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortObjectKeys((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

function flattenObject(value: unknown, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (value === null || typeof value !== 'object') {
    out[prefix || 'value'] = value;
    return out;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      out[prefix || 'value'] = [];
      return out;
    }
    value.forEach((item, idx) => {
      const nextKey = prefix ? `${prefix}[${idx}]` : `[${idx}]`;
      flattenObject(item, nextKey, out);
    });
    return out;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 && prefix) {
    out[prefix] = {};
    return out;
  }
  for (const [k, v] of entries) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    flattenObject(v, nextKey, out);
  }
  return out;
}

function toPascalCase(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!cleaned) return 'RootObject';
  return cleaned
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

function jsonToTypeScript(value: unknown, rootName = 'Root'): string {
  const interfaces = new Map<string, string>();

  function inferType(val: unknown, nameHint: string): string {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const itemTypes = Array.from(new Set(val.map((item) => inferType(item, `${nameHint}Item`))));
      const union = itemTypes.length === 1 ? itemTypes[0] : `(${itemTypes.join(' | ')})`;
      return `${union}[]`;
    }
    if (typeof val === 'object') {
      const typeName = toPascalCase(nameHint);
      if (!interfaces.has(typeName)) {
        const entries = Object.entries(val as Record<string, unknown>);
        const lines = entries.map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${safeKey}: ${inferType(v, k)};`;
        });
        interfaces.set(typeName, `export interface ${typeName} {\n${lines.join('\n')}\n}`);
      }
      return typeName;
    }
    return typeof val;
  }

  const rootType = inferType(value, rootName);
  const defs = Array.from(interfaces.values());
  if (!interfaces.has(toPascalCase(rootName)) && defs.length === 0) {
    return `export type ${toPascalCase(rootName)} = ${rootType};`;
  }
  if (!interfaces.has(toPascalCase(rootName))) {
    defs.push(`export type ${toPascalCase(rootName)} = ${rootType};`);
  }
  return defs.join('\n\n');
}

function JsonTreeNode({ name, value, depth = 0 }: { name?: string; value: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  const isObj = value !== null && typeof value === 'object';
  const isArr = Array.isArray(value);

  if (!isObj) {
    let color = 'var(--text-primary)';
    if (typeof value === 'string') color = 'var(--positive)';
    else if (typeof value === 'number') color = 'var(--accent)';
    else if (typeof value === 'boolean') color = 'var(--warning)';
    else if (value === null) color = 'var(--text-muted)';

    return (
      <div className="flex items-baseline gap-1.5 py-0.5 font-mono-code text-[12px]" style={{ paddingLeft: depth * 16 }}>
        {name !== undefined && (
          <span style={{ color: 'var(--text-secondary)' }}>
            {name}:
          </span>
        )}
        <span style={{ color }}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = isArr
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div className="font-mono-code text-[12px]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 py-0.5 rounded px-1 -ml-1 hover:bg-[var(--bg-hover)] cursor-pointer text-left"
        style={{ marginLeft: depth * 16 }}
      >
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        {name !== undefined && <span style={{ color: 'var(--text-secondary)' }}>{name}:</span>}
        <span style={{ color: 'var(--text-muted)' }}>
          {isArr ? `Array(${entries.length})` : `Object(${entries.length})`}
        </span>
      </button>
      {open && (
        <div>
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} name={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonStudioTool({
  initialFile,
  initialText,
  onStatusChange,
  defaultTab = 'format',
}: ToolProps & { defaultTab?: JsonTab }) {
  const [raw, setRaw] = useState<string>(initialText || SAMPLE_JSON);
  const [tab, setTab] = useState<JsonTab>(defaultTab);
  const [indent, setIndent] = useState<IndentOption>('2');

  useEffect(() => {
    if (initialText) {
      setRaw(initialText);
    }
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((text) => setRaw(text)).catch(() => {});
  }, [initialFile]);

  const parsed = useMemo(() => {
    if (!raw.trim()) {
      return { ok: false as const, error: { message: 'Empty input' } };
    }
    try {
      const value = JSON.parse(raw);
      return { ok: true as const, value };
    } catch (err) {
      return { ok: false as const, error: getJsonErrorDetails(raw, err) };
    }
  }, [raw]);

  useEffect(() => {
    if (parsed.ok) {
      onStatusChange?.(`Valid JSON (${raw.length} chars)`);
    } else {
      onStatusChange?.(parsed.error.line ? `Syntax error on line ${parsed.error.line}` : 'Invalid JSON');
    }
  }, [parsed, raw.length, onStatusChange]);

  const indentValue = indent === 'tab' ? '\t' : Number(indent);

  const output = useMemo(() => {
    if (!parsed.ok) return '';
    switch (tab) {
      case 'format':
        return JSON.stringify(parsed.value, null, indentValue);
      case 'minify':
        return JSON.stringify(parsed.value);
      case 'sort':
        return JSON.stringify(sortObjectKeys(parsed.value), null, indentValue);
      case 'flatten':
        return JSON.stringify(flattenObject(parsed.value), null, indentValue);
      case 'typescript':
        return jsonToTypeScript(parsed.value);
      case 'tree':
        return JSON.stringify(parsed.value, null, indentValue);
    }
  }, [parsed, tab, indentValue]);

  const handleDownload = () => {
    if (!output) return;
    const ext = tab === 'typescript' ? 'ts' : 'json';
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `output.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { id: JsonTab; label: string }[] = [
    { id: 'format', label: 'Format' },
    { id: 'minify', label: 'Minify' },
    { id: 'tree', label: 'Tree Viewer' },
    { id: 'sort', label: 'Sort Keys' },
    { id: 'flatten', label: 'Flatten' },
    { id: 'typescript', label: 'TypeScript' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer"
              style={
                tab === t.id
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={indent}
            onChange={(e) => setIndent(e.target.value as IndentOption)}
            aria-label="Indentation"
            className="h-8 px-2.5 rounded-lg border text-[12px] font-medium"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
          <CopyButton text={output} />
          <DownloadButton onClick={handleDownload} disabled={!output} label={tab === 'typescript' ? 'Save .ts' : 'Save .json'} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <FieldLabel>Raw JSON Input</FieldLabel>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRaw(SAMPLE_JSON)}
                className="text-[12px] font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Sample
              </button>
              <button
                type="button"
                onClick={() => setRaw('')}
                className="inline-flex items-center gap-1 text-[12px] hover:underline cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 size={12} /> Clear
              </button>
            </div>
          </div>
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            spellCheck={false}
            placeholder="Paste JSON here..."
            className="w-full h-80 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: parsed.ok ? 'var(--border-hairline)' : 'var(--negative)',
              color: 'var(--text-primary)',
            }}
          />
          <div className="flex items-center justify-between text-[12px]">
            {parsed.ok ? (
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--positive)' }}>
                <CheckCircle2 size={14} /> Valid JSON
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--negative)' }}>
                <AlertCircle size={14} />
                {parsed.error.line ? `Line ${parsed.error.line}, Col ${parsed.error.column}: ` : ''}
                {parsed.error.message}
              </span>
            )}
            <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {raw.length.toLocaleString()} chars
            </span>
          </div>
          <FileDropZone
            compact
            accept=".json,.txt,application/json"
            title="Drop a .json file"
            subtitle="Loads directly into the editor"
            onFiles={(files) => {
              files[0]?.text().then((txt) => setRaw(txt)).catch(() => {});
            }}
          />
        </PanelCard>

        <PanelCard className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <FieldLabel>
              <span className="inline-flex items-center gap-1.5">
                <FileJson size={13} />
                {tabs.find((t) => t.id === tab)?.label} Output
              </span>
            </FieldLabel>
            {parsed.ok && (
              <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {output.split('\n').length} lines
              </span>
            )}
          </div>
          {!parsed.ok ? (
            <div
              className="h-80 rounded-lg border flex items-center justify-center p-4 text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              Fix the JSON syntax error on the left to inspect output.
            </div>
          ) : tab === 'tree' ? (
            <div
              className="h-[410px] overflow-auto rounded-lg border p-3"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              <JsonTreeNode value={parsed.value} />
            </div>
          ) : (
            <textarea
              readOnly
              value={output}
              spellCheck={false}
              className="w-full h-[410px] p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          )}
        </PanelCard>
      </div>
    </div>
  );
}
