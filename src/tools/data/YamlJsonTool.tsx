import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_YAML = `service: adyber-tools
version: 2
enabled: true
tags:
  - local
  - privacy
  - fast
database:
  host: localhost
  port: 5432
  ssl: false
maintainers:
  - name: Ada Lovelace
    role: admin
  - name: Alan Turing
    role: reviewer`;

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((part) => parseScalar(part));
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    try {
      return JSON.parse(s);
    } catch {
      return s;
    }
  }
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    return Number(s);
  }
  return s;
}

function stripComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || line[i - 1] === ' ')) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseYaml(yamlText: string): unknown {
  const rawLines = yamlText.split(/\r?\n/);
  const lines: { indent: number; text: string; lineNo: number }[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const cleaned = stripComment(rawLines[i]).replace(/\s+$/, '');
    if (!cleaned.trim() || cleaned.trim() === '---' || cleaned.trim() === '...') continue;
    const indent = cleaned.search(/\S/);
    lines.push({ indent, text: cleaned.trim(), lineNo: i + 1 });
  }

  if (lines.length === 0) return {};

  let idx = 0;

  function parseBlock(minIndent: number): unknown {
    if (idx >= lines.length) return null;
    const first = lines[idx];
    if (first.text.startsWith('- ') || first.text === '-') {
      return parseArray(first.indent);
    }
    return parseObject(minIndent);
  }

  function parseArray(arrIndent: number): unknown[] {
    const result: unknown[] = [];
    while (idx < lines.length) {
      const cur = lines[idx];
      if (cur.indent < arrIndent || !(cur.text.startsWith('- ') || cur.text === '-')) break;
      if (cur.indent > arrIndent) break;

      const rest = cur.text === '-' ? '' : cur.text.slice(2).trim();
      idx++;

      if (!rest) {
        if (idx < lines.length && lines[idx].indent > arrIndent) {
          result.push(parseBlock(lines[idx].indent));
        } else {
          result.push(null);
        }
      } else {
        const colonIdx = findKeyColon(rest);
        if (colonIdx !== -1) {
          const obj: Record<string, unknown> = {};
          const key = unquoteKey(rest.slice(0, colonIdx).trim());
          const valPart = rest.slice(colonIdx + 1).trim();
          if (valPart === '' && idx < lines.length && lines[idx].indent > arrIndent) {
            obj[key] = parseBlock(lines[idx].indent);
          } else {
            obj[key] = parseScalar(valPart);
          }
          if (idx < lines.length && lines[idx].indent > arrIndent) {
            const extra = parseObject(lines[idx].indent);
            if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
              Object.assign(obj, extra);
            }
          }
          result.push(obj);
        } else {
          result.push(parseScalar(rest));
        }
      }
    }
    return result;
  }

  function parseObject(objIndent: number): Record<string, unknown> {
    const obj: Record<string, unknown> = {};
    while (idx < lines.length) {
      const cur = lines[idx];
      if (cur.indent < objIndent) break;
      if (cur.text.startsWith('- ') || cur.text === '-') break;

      const colonIdx = findKeyColon(cur.text);
      if (colonIdx === -1) {
        throw new Error(`Invalid YAML syntax on line ${cur.lineNo}: "${cur.text}"`);
      }
      const key = unquoteKey(cur.text.slice(0, colonIdx).trim());
      const valPart = cur.text.slice(colonIdx + 1).trim();
      idx++;

      if (valPart === '|' || valPart === '>') {
        const blockLines: string[] = [];
        const baseIndent = idx < lines.length ? lines[idx].indent : cur.indent + 2;
        while (idx < lines.length && lines[idx].indent >= baseIndent) {
          blockLines.push(lines[idx].text);
          idx++;
        }
        obj[key] = valPart === '|' ? blockLines.join('\n') : blockLines.join(' ');
      } else if (valPart === '') {
        if (idx < lines.length && lines[idx].indent > cur.indent) {
          obj[key] = parseBlock(lines[idx].indent);
        } else if (idx < lines.length && lines[idx].indent === cur.indent && (lines[idx].text.startsWith('- ') || lines[idx].text === '-')) {
          obj[key] = parseArray(lines[idx].indent);
        } else {
          obj[key] = null;
        }
      } else {
        obj[key] = parseScalar(valPart);
      }
    }
    return obj;
  }

  return parseBlock(lines[0].indent);
}

function findKeyColon(text: string): number {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === ':' && !inSingle && !inDouble) {
      if (i + 1 === text.length || text[i + 1] === ' ') return i;
    }
  }
  return -1;
}

function unquoteKey(k: string): string {
  if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) {
    return k.slice(1, -1);
  }
  return k;
}

function formatYamlScalar(val: unknown): string {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  const s = String(val);
  if (
    s === '' ||
    s === 'true' ||
    s === 'false' ||
    s === 'null' ||
    /^-?\d+(\.\d+)?$/.test(s) ||
    /[:#\-\[\]{}&*!|>'"%@`]/.test(s) ||
    s.includes('\n')
  ) {
    return JSON.stringify(s);
  }
  return s;
}

function toYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (value === null || typeof value !== 'object') {
    return formatYamlScalar(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = toYaml(item, indent + 1);
          if (Array.isArray(item)) {
            return `${pad}-\n${nested}`;
          }
          const lines = nested.split('\n');
          const firstLine = lines[0].trimStart();
          const rest = lines.slice(1).join('\n');
          return rest ? `${pad}- ${firstLine}\n${rest}` : `${pad}- ${firstLine}`;
        }
        return `${pad}- ${formatYamlScalar(item)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return '{}';
  return entries
    .map(([k, v]) => {
      const keyStr = /^[a-zA-Z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
      if (v !== null && typeof v === 'object') {
        if (Array.isArray(v) && v.length === 0) return `${pad}${keyStr}: []`;
        if (!Array.isArray(v) && Object.keys(v).length === 0) return `${pad}${keyStr}: {}`;
        return `${pad}${keyStr}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${keyStr}: ${formatYamlScalar(v)}`;
    })
    .join('\n');
}

export function YamlJsonTool({ initialText, initialFile, onStatusChange }: ToolProps) {
  const [direction, setDirection] = useState<'yaml-to-json' | 'json-to-yaml'>('yaml-to-json');
  const [input, setInput] = useState<string>(initialText || SAMPLE_YAML);

  useEffect(() => {
    if (initialText) {
      setInput(initialText);
      if (initialText.trim().startsWith('{') || initialText.trim().startsWith('[')) {
        setDirection('json-to-yaml');
      }
    }
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((txt) => {
      setInput(txt);
      if (initialFile.name.endsWith('.json')) setDirection('json-to-yaml');
      else if (initialFile.name.endsWith('.yml') || initialFile.name.endsWith('.yaml')) setDirection('yaml-to-json');
    }).catch(() => {});
  }, [initialFile]);

  const result = useMemo(() => {
    if (!input.trim()) return { ok: false as const, error: 'Empty input', output: '' };
    try {
      if (direction === 'yaml-to-json') {
        const parsed = parseYaml(input);
        return { ok: true as const, output: JSON.stringify(parsed, null, 2) };
      } else {
        const parsed = JSON.parse(input);
        return { ok: true as const, output: toYaml(parsed) };
      }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Conversion failed', output: '' };
    }
  }, [input, direction]);

  useEffect(() => {
    onStatusChange?.(result.ok ? 'Converted successfully' : result.error);
  }, [result, onStatusChange]);

  const handleSwap = () => {
    if (result.ok && result.output) {
      setInput(result.output);
    }
    setDirection((d) => (d === 'yaml-to-json' ? 'json-to-yaml' : 'yaml-to-json'));
  };

  const handleDownload = () => {
    if (!result.ok) return;
    const ext = direction === 'yaml-to-json' ? 'json' : 'yaml';
    const blob = new Blob([result.output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `converted.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <ArrowLeftRight size={14} />
            <span>{direction === 'yaml-to-json' ? 'YAML to JSON' : 'JSON to YAML'}</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <CopyButton text={result.output} />
          <DownloadButton onClick={handleDownload} disabled={!result.ok} label={direction === 'yaml-to-json' ? 'Save .json' : 'Save .yaml'} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="space-y-2">
          <FieldLabel>{direction === 'yaml-to-json' ? 'YAML Input' : 'JSON Input'}</FieldLabel>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            className="w-full h-96 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: result.ok ? 'var(--border-hairline)' : 'var(--negative)',
              color: 'var(--text-primary)',
            }}
          />
          <div className="text-[12px]">
            {result.ok ? (
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--positive)' }}>
                <CheckCircle2 size={14} /> Valid {direction === 'yaml-to-json' ? 'YAML' : 'JSON'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--negative)' }}>
                <AlertCircle size={14} /> {result.error}
              </span>
            )}
          </div>
        </PanelCard>

        <PanelCard className="space-y-2">
          <FieldLabel>{direction === 'yaml-to-json' ? 'JSON Output' : 'YAML Output'}</FieldLabel>
          <textarea
            readOnly
            value={result.ok ? result.output : ''}
            placeholder={result.ok ? '' : 'Fix input syntax to view output'}
            spellCheck={false}
            className="w-full h-96 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>
    </div>
  );
}
