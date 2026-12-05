import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FileDropZone, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_JSON = `{
  "store": {
    "name": "Adyber Books",
    "books": [
      { "title": "Clean Code", "author": "Robert Martin", "price": 32.5, "inStock": true },
      { "title": "Designing Data-Intensive Applications", "author": "Martin Kleppmann", "price": 45, "inStock": true },
      { "title": "Structure and Interpretation", "author": "Harold Abelson", "price": 54, "inStock": false }
    ]
  }
}`;

function downloadText(content: string, filename: string, mime = 'application/json;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* 1. JSON Validator */
export function JsonValidatorTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(initialText || SAMPLE_JSON);

  useEffect(() => {
    if (initialText) setRaw(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then(setRaw).catch(() => {});
  }, [initialFile]);

  const result = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      const countStats = (v: unknown, depth = 0): { keys: number; maxDepth: number } => {
        if (v === null || typeof v !== 'object') return { keys: 0, maxDepth: depth };
        if (Array.isArray(v)) {
          return v.reduce<{ keys: number; maxDepth: number }>(
            (acc, item) => {
              const s = countStats(item, depth + 1);
              return { keys: acc.keys + s.keys, maxDepth: Math.max(acc.maxDepth, s.maxDepth) };
            },
            { keys: 0, maxDepth: depth + 1 }
          );
        }
        const entries = Object.entries(v as Record<string, unknown>);
        return entries.reduce<{ keys: number; maxDepth: number }>(
          (acc, [, val]) => {
            const s = countStats(val, depth + 1);
            return { keys: acc.keys + 1 + s.keys, maxDepth: Math.max(acc.maxDepth, s.maxDepth) };
          },
          { keys: 0, maxDepth: depth + 1 }
        );
      };
      const stats = countStats(parsed);
      return {
        valid: true as const,
        type: Array.isArray(parsed) ? `Array (${parsed.length} items)` : typeof parsed === 'object' && parsed !== null ? `Object (${Object.keys(parsed).length} root keys)` : typeof parsed,
        keys: stats.keys,
        depth: stats.maxDepth,
        bytes: new Blob([raw]).size,
        formatted: JSON.stringify(parsed, null, 2),
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Invalid JSON';
      const posMatch = msg.match(/position\s+(\d+)/i);
      let line: number | undefined;
      let col: number | undefined;
      if (posMatch) {
        const upTo = raw.slice(0, Number(posMatch[1])).split('\n');
        line = upTo.length;
        col = upTo[upTo.length - 1].length + 1;
      }
      const hints: string[] = [];
      if (/,\s*[}\]]/.test(raw)) hints.push('Trailing comma detected before } or ].');
      if (/'[^']*'/.test(raw)) hints.push('Single quotes detected — JSON requires double quotes.');
      if (/\/\/|\/\*/.test(raw)) hints.push('Comments (// or /* */) are not allowed in standard JSON.');
      return { valid: false as const, error: msg, line, col, hints };
    }
  }, [raw]);

  useEffect(() => {
    onStatusChange?.(result.valid ? `Valid JSON (${result.type})` : 'Invalid JSON');
  }, [result, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>JSON Input</FieldLabel>
          <button type="button" onClick={() => setRaw(SAMPLE_JSON)} className="text-[12px] underline cursor-pointer" style={{ color: 'var(--text-muted)' }}>Sample</button>
        </div>
        <FileDropZone compact accept=".json,.txt" title="Drop JSON file or click to browse" onFiles={(files) => { files[0].text().then(setRaw).catch(() => {}); }} />
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={10} spellCheck={false} className="w-full mt-3 rounded-lg border p-3 font-mono-code text-[12px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
      <PanelCard>
        {result.valid ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px] font-medium" style={{ color: 'var(--positive)' }}>
                <CheckCircle2 size={17} />
                <span>Valid JSON</span>
              </div>
              <CopyButton text={result.formatted} label="Copy Formatted" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}><div style={{ color: 'var(--text-muted)' }}>Root Type</div><div className="font-medium mt-0.5">{result.type}</div></div>
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}><div style={{ color: 'var(--text-muted)' }}>Total Keys</div><div className="font-medium mt-0.5">{result.keys}</div></div>
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}><div style={{ color: 'var(--text-muted)' }}>Max Depth</div><div className="font-medium mt-0.5">{result.depth}</div></div>
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}><div style={{ color: 'var(--text-muted)' }}>Size</div><div className="font-medium mt-0.5">{result.bytes} B</div></div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[14px] font-medium" style={{ color: 'var(--negative)' }}>
              <AlertCircle size={17} />
              <span>Invalid JSON {result.line ? `(Line ${result.line}, Col ${result.col})` : ''}</span>
            </div>
            <p className="font-mono-code text-[12px]" style={{ color: 'var(--text-secondary)' }}>{result.error}</p>
            {result.hints.length > 0 && (
              <ul className="list-disc pl-5 text-[12px] space-y-1" style={{ color: 'var(--text-muted)' }}>
                {result.hints.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            )}
          </div>
        )}
      </PanelCard>
    </div>
  );
}

/* 2. JSON Schema Generator & Validator */
function inferSchema(val: unknown): Record<string, unknown> {
  if (val === null) return { type: 'null' };
  if (Array.isArray(val)) {
    return {
      type: 'array',
      items: val.length > 0 ? inferSchema(val[0]) : {},
    };
  }
  if (typeof val === 'object') {
    const props: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      props[k] = inferSchema(v);
      required.push(k);
    }
    return { type: 'object', properties: props, required };
  }
  if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
  return { type: typeof val };
}

function validateAgainstSchema(data: unknown, schema: Record<string, unknown>, path = '$'): string[] {
  const errors: string[] = [];
  const expectedType = schema.type as string | undefined;
  if (expectedType) {
    const actualType =
      data === null ? 'null' : Array.isArray(data) ? 'array' : typeof data === 'number' && Number.isInteger(data) ? 'integer' : typeof data;
    const typeMatch = expectedType === actualType || (expectedType === 'number' && actualType === 'integer');
    if (!typeMatch) {
      errors.push(`${path}: expected type "${expectedType}", got "${actualType}"`);
      return errors;
    }
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((v) => JSON.stringify(v) === JSON.stringify(data))) {
    errors.push(`${path}: value must be one of ${JSON.stringify(schema.enum)}`);
  }
  if (typeof data === 'string') {
    if (typeof schema.minLength === 'number' && data.length < schema.minLength) errors.push(`${path}: length < minLength (${schema.minLength})`);
    if (typeof schema.maxLength === 'number' && data.length > schema.maxLength) errors.push(`${path}: length > maxLength (${schema.maxLength})`);
    if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern).test(data)) errors.push(`${path}: does not match pattern /${schema.pattern}/`);
  }
  if (typeof data === 'number') {
    if (typeof schema.minimum === 'number' && data < schema.minimum) errors.push(`${path}: ${data} < minimum (${schema.minimum})`);
    if (typeof schema.maximum === 'number' && data > schema.maximum) errors.push(`${path}: ${data} > maximum (${schema.maximum})`);
  }
  if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(schema.required)) {
      for (const req of schema.required) {
        if (!(String(req) in obj)) errors.push(`${path}.${String(req)}: missing required property`);
      }
    }
    const props = (schema.properties || {}) as Record<string, Record<string, unknown>>;
    for (const [k, v] of Object.entries(obj)) {
      if (props[k]) {
        errors.push(...validateAgainstSchema(v, props[k], `${path}.${k}`));
      } else if (schema.additionalProperties === false) {
        errors.push(`${path}.${k}: additional property not allowed`);
      }
    }
  }
  if (Array.isArray(data) && schema.items && typeof schema.items === 'object') {
    data.forEach((item, idx) => {
      errors.push(...validateAgainstSchema(item, schema.items as Record<string, unknown>, `${path}[${idx}]`));
    });
  }
  return errors;
}

export function JsonSchemaTool({ initialText, onStatusChange }: ToolProps) {
  const [dataRaw, setDataRaw] = useState(initialText || `{\n  "id": 1,\n  "name": "Ada Lovelace",\n  "email": "ada@example.com",\n  "active": true\n}`);
  const [schemaRaw, setSchemaRaw] = useState(`{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "type": "object",\n  "required": ["id", "name", "email"],\n  "properties": {\n    "id": { "type": "integer", "minimum": 1 },\n    "name": { "type": "string", "minLength": 2 },\n    "email": { "type": "string" },\n    "active": { "type": "boolean" }\n  }\n}`);

  const validation = useMemo(() => {
    try {
      const data = JSON.parse(dataRaw);
      const schema = JSON.parse(schemaRaw);
      const errors = validateAgainstSchema(data, schema);
      return { parseError: null, errors };
    } catch (e) {
      return { parseError: e instanceof Error ? e.message : 'Invalid JSON', errors: [] as string[] };
    }
  }, [dataRaw, schemaRaw]);

  useEffect(() => {
    if (validation.parseError) onStatusChange?.('JSON parse error');
    else onStatusChange?.(validation.errors.length === 0 ? 'Schema validation passed' : `${validation.errors.length} schema error(s)`);
  }, [validation, onStatusChange]);

  const handleInfer = () => {
    try {
      const data = JSON.parse(dataRaw);
      const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', ...inferSchema(data) };
      setSchemaRaw(JSON.stringify(schema, null, 2));
    } catch { /* ignore */ }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>JSON Data</FieldLabel>
            <button type="button" onClick={handleInfer} className="text-[12px] px-2.5 py-1 rounded border cursor-pointer" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              Infer Schema from Data
            </button>
          </div>
          <textarea value={dataRaw} onChange={(e) => setDataRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>JSON Schema</FieldLabel>
            <CopyButton text={schemaRaw} />
          </div>
          <textarea value={schemaRaw} onChange={(e) => setSchemaRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
      </div>
      <PanelCard>
        {validation.parseError ? (
          <div className="text-[13px]" style={{ color: 'var(--negative)' }}>{validation.parseError}</div>
        ) : validation.errors.length === 0 ? (
          <div className="flex items-center gap-2 text-[14px] font-medium" style={{ color: 'var(--positive)' }}>
            <CheckCircle2 size={16} />
            <span>JSON matches schema</span>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[14px] font-medium" style={{ color: 'var(--negative)' }}>
              <AlertCircle size={16} />
              <span>{validation.errors.length} validation error(s)</span>
            </div>
            <ul className="list-disc pl-5 font-mono-code text-[12px] space-y-1" style={{ color: 'var(--text-secondary)' }}>
              {validation.errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}
      </PanelCard>
    </div>
  );
}

/* 3. JSON Unflatten */
function unflattenObject(flat: Record<string, unknown>): unknown {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(flat)) {
    const tokens = key.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
    let curr: Record<string, unknown> | unknown[] = result;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const nextTok = tokens[i + 1];
      const isLast = i === tokens.length - 1;
      const nextIsIndex = nextTok !== undefined && /^\d+$/.test(nextTok);
      if (isLast) {
        (curr as Record<string, unknown>)[tok] = val;
      } else {
        const record = curr as Record<string, unknown>;
        if (record[tok] === undefined || typeof record[tok] !== 'object' || record[tok] === null) {
          record[tok] = nextIsIndex ? [] : {};
        }
        curr = record[tok] as Record<string, unknown> | unknown[];
      }
    }
  }
  return result;
}

export function JsonUnflattenTool({ initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(initialText || `{\n  "user.name": "Ada Lovelace",\n  "user.roles[0]": "admin",\n  "user.roles[1]": "editor",\n  "limits.maxMb": 50\n}`);

  const { output, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { output: '', error: 'Input must be a flat JSON object.' };
      }
      return { output: JSON.stringify(unflattenObject(parsed as Record<string, unknown>), null, 2), error: null };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [raw]);

  useEffect(() => {
    onStatusChange?.(error ? 'Invalid input' : 'Unflattened JSON');
  }, [error, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PanelCard>
        <FieldLabel>Flattened JSON Input</FieldLabel>
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Nested JSON Output</FieldLabel>
          <div className="flex gap-2">
            <CopyButton text={output} />
            <DownloadButton onClick={() => downloadText(output, 'unflattened.json')} disabled={!output} />
          </div>
        </div>
        {error ? (
          <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
        ) : (
          <textarea readOnly value={output} rows={12} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        )}
      </PanelCard>
    </div>
  );
}

/* 4. JSON Escape / Unescape */
export function JsonEscapeTool({ initialText, onStatusChange, defaultMode = 'escape' }: ToolProps & { defaultMode?: 'escape' | 'unescape' }) {
  const [mode, setMode] = useState<'escape' | 'unescape'>(defaultMode);
  const [raw, setRaw] = useState(
    initialText || (defaultMode === 'escape' ? '{\n  "message": "Hello \\"World\\"",\n  "line": 1\n}' : '"{\\n  \\"message\\": \\"Hello\\\\\\"World\\\\\\"\\",\\n  \\"line\\": 1\\n}"')
  );

  const { output, error } = useMemo(() => {
    try {
      if (mode === 'escape') {
        return { output: JSON.stringify(raw), error: null };
      }
      const trimmed = raw.trim();
      const unescaped = trimmed.startsWith('"') && trimmed.endsWith('"')
        ? String(JSON.parse(trimmed))
        : String(JSON.parse(`"${trimmed.replace(/(?<!\\)"/g, '\\"')}"`));
      return { output: unescaped, error: null };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Conversion failed' };
    }
  }, [raw, mode]);

  useEffect(() => {
    onStatusChange?.(error ? 'Error' : `${mode === 'escape' ? 'Escaped' : 'Unescaped'} (${output.length} chars)`);
  }, [mode, output.length, error, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <div className="flex gap-2">
          {(['escape', 'unescape'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className="px-3 py-1.5 rounded-lg text-[13px] font-medium border cursor-pointer capitalize" style={{ backgroundColor: mode === m ? 'var(--accent)' : 'var(--bg-raised)', color: mode === m ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {m}
            </button>
          ))}
        </div>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Input</FieldLabel>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={10} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Output</FieldLabel>
            <CopyButton text={output} />
          </div>
          {error ? (
            <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
          ) : (
            <textarea readOnly value={output} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* 5. JSONPath Evaluator */
function evalJsonPath(root: unknown, expr: string): unknown[] {
  const path = expr.trim();
  if (!path || path === '$') return [root];
  const clean = path.startsWith('$') ? path.slice(1) : path;
  const tokens: string[] = [];
  let i = 0;
  while (i < clean.length) {
    if (clean[i] === '.' && clean[i + 1] === '.') {
      tokens.push('..');
      i += 2;
    } else if (clean[i] === '.') {
      i++;
    } else if (clean[i] === '[') {
      const end = clean.indexOf(']', i);
      if (end === -1) break;
      tokens.push(clean.slice(i, end + 1));
      i = end + 1;
    } else {
      let j = i;
      while (j < clean.length && clean[j] !== '.' && clean[j] !== '[') j++;
      tokens.push(clean.slice(i, j));
      i = j;
    }
  }

  let current: unknown[] = [root];
  let recursive = false;

  const collectRecursive = (node: unknown, out: unknown[]) => {
    out.push(node);
    if (Array.isArray(node)) node.forEach((n) => collectRecursive(n, out));
    else if (node !== null && typeof node === 'object') Object.values(node).forEach((v) => collectRecursive(v, out));
  };

  for (const tok of tokens) {
    if (tok === '..') {
      recursive = true;
      continue;
    }
    const pool: unknown[] = recursive
      ? current.flatMap((n) => {
          const acc: unknown[] = [];
          collectRecursive(n, acc);
          return acc;
        })
      : current;
    recursive = false;

    const next: unknown[] = [];
    for (const item of pool) {
      if (tok === '*' || tok === '[*]') {
        if (Array.isArray(item)) next.push(...item);
        else if (item !== null && typeof item === 'object') next.push(...Object.values(item));
      } else if (tok.startsWith('[') && tok.endsWith(']')) {
        const inner = tok.slice(1, -1).trim();
        if (inner.startsWith('?(') && Array.isArray(item)) {
          const cond = inner.slice(2, -1).trim();
          const m = cond.match(/^@\.([a-zA-Z0-9_]+)\s*(==|!=|>|<|>=|<=)\s*(.+)$/);
          if (m) {
            const [, field, op, rawVal] = m;
            const targetVal = rawVal.replace(/^['"]|['"]$/g, '');
            for (const el of item) {
              if (el && typeof el === 'object' && field in (el as Record<string, unknown>)) {
                const v = (el as Record<string, unknown>)[field];
                const numV = Number(v);
                const numT = Number(targetVal);
                const ok =
                  op === '==' ? String(v) === targetVal :
                  op === '!=' ? String(v) !== targetVal :
                  op === '>' ? numV > numT :
                  op === '<' ? numV < numT :
                  op === '>=' ? numV >= numT : numV <= numT;
                if (ok) next.push(el);
              }
            }
          }
        } else if (inner.includes(',') && Array.isArray(item)) {
          inner.split(',').forEach((idxStr) => {
            const idx = Number(idxStr.trim());
            if (Number.isInteger(idx) && item[idx] !== undefined) next.push(item[idx]);
          });
        } else if (/^-?\d+$/.test(inner) && Array.isArray(item)) {
          const idx = Number(inner) < 0 ? item.length + Number(inner) : Number(inner);
          if (item[idx] !== undefined) next.push(item[idx]);
        } else if (item && typeof item === 'object') {
          const key = inner.replace(/^['"]|['"]$/g, '');
          if (key in (item as Record<string, unknown>)) next.push((item as Record<string, unknown>)[key]);
        }
      } else if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        if (tok in (item as Record<string, unknown>)) next.push((item as Record<string, unknown>)[tok]);
      }
    }
    current = next;
  }
  return current;
}

export function JsonPathTool({ initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(initialText || SAMPLE_JSON);
  const [path, setPath] = useState('$.store.books[*].author');

  const { output, count, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      const matches = evalJsonPath(parsed, path);
      return { output: JSON.stringify(matches, null, 2), count: matches.length, error: null };
    } catch (e) {
      return { output: '', count: 0, error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [raw, path]);

  useEffect(() => {
    onStatusChange?.(error ? 'JSON error' : `${count} match(es)`);
  }, [count, error, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>JSONPath Expression</FieldLabel>
        <input value={path} onChange={(e) => setPath(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        <div className="flex flex-wrap gap-2 mt-2">
          {['$.store.books[*].title', '$.store.books[0]', '$..price', '$.store.books[?(@.price>40)]'].map((p) => (
            <button key={p} type="button" onClick={() => setPath(p)} className="text-[11px] font-mono-code px-2 py-1 rounded border cursor-pointer" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
              {p}
            </button>
          ))}
        </div>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>JSON Document</FieldLabel>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Matches ({count})</FieldLabel>
            <CopyButton text={output} />
          </div>
          {error ? (
            <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
          ) : (
            <textarea readOnly value={output} rows={12} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* 6. JSON to SQL */
export function JsonToSqlTool({ initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(
    initialText || `[\n  { "id": 1, "name": "Ada Lovelace", "role": "Engineer", "active": true },\n  { "id": 2, "name": "Alan Turing", "role": "Researcher", "active": true }\n]`
  );
  const [tableName, setTableName] = useState('users');
  const [includeCreate, setIncludeCreate] = useState(true);

  const { sql, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      const rows: Record<string, unknown>[] = Array.isArray(parsed) ? parsed : [parsed];
      if (rows.length === 0 || typeof rows[0] !== 'object' || rows[0] === null) {
        return { sql: '', error: 'Provide a JSON object or array of objects.' };
      }
      const cols = Array.from(new Set(rows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : []))));
      const safeTable = tableName.replace(/[^a-zA-Z0-9_]/g, '_') || 'records';
      const lines: string[] = [];

      if (includeCreate) {
        const colDefs = cols.map((c) => {
          const sample = rows.find((r) => r[c] !== null && r[c] !== undefined)?.[c];
          const sqlType =
            typeof sample === 'number' ? (Number.isInteger(sample) ? 'INTEGER' : 'REAL') :
            typeof sample === 'boolean' ? 'BOOLEAN' : 'TEXT';
          return `  "${c}" ${sqlType}`;
        });
        lines.push(`CREATE TABLE "${safeTable}" (\n${colDefs.join(',\n')}\n);\n`);
      }

      const toSqlLit = (v: unknown) => {
        if (v === null || v === undefined) return 'NULL';
        if (typeof v === 'number' || typeof v === 'boolean') return String(v);
        if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'`;
        return `'${String(v).replace(/'/g, "''")}'`;
      };

      const colList = cols.map((c) => `"${c}"`).join(', ');
      rows.forEach((r) => {
        const vals = cols.map((c) => toSqlLit(r[c])).join(', ');
        lines.push(`INSERT INTO "${safeTable}" (${colList}) VALUES (${vals});`);
      });
      return { sql: lines.join('\n'), error: null };
    } catch (e) {
      return { sql: '', error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [raw, tableName, includeCreate]);

  useEffect(() => {
    onStatusChange?.(error ? 'Invalid JSON' : 'SQL generated');
  }, [error, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <FieldLabel>Table Name</FieldLabel>
            <input value={tableName} onChange={(e) => setTableName(e.target.value)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer pb-1" style={{ color: 'var(--text-primary)' }}>
            <input type="checkbox" checked={includeCreate} onChange={(e) => setIncludeCreate(e.target.checked)} />
            <span>Include CREATE TABLE</span>
          </label>
        </div>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>JSON Array Input</FieldLabel>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={12} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>SQL Output</FieldLabel>
            <div className="flex gap-2">
              <CopyButton text={sql} />
              <DownloadButton onClick={() => downloadText(sql, `${tableName || 'data'}.sql`, 'text/sql')} disabled={!sql} />
            </div>
          </div>
          {error ? (
            <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
          ) : (
            <textarea readOnly value={sql} rows={12} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}
