import { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, Search, Table2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FileDropZone, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

export type CsvMode = 'table' | 'to-json' | 'from-json' | 'to-sql';

export const SAMPLE_CSV = `id,name,department,salary,active
1,Ada Lovelace,Engineering,142000,true
2,Alan Turing,Research,138000,true
3,Grace Hopper,Systems,151000,true
4,Linus Torvalds,Kernel,160000,false
5,Margaret Hamilton,Flight,148000,true`;

export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function escapeCsvCell(val: unknown, delimiter: string): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes('"') || s.includes(delimiter) || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function detectDelimiter(text: string): ',' | '\t' | ';' {
  const firstLine = text.split(/\r?\n/)[0] || '';
  const tabs = (firstLine.match(/\t/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  if (tabs > commas && tabs >= semis) return '\t';
  if (semis > commas && semis > tabs) return ';';
  return ',';
}

export function CsvStudioTool({
  initialFile,
  initialText,
  onStatusChange,
  defaultMode = 'table',
}: ToolProps & { defaultMode?: CsvMode }) {
  const [raw, setRaw] = useState<string>(initialText || SAMPLE_CSV);
  const [delimiter, setDelimiter] = useState<',' | '\t' | ';'>(',');
  const [mode, setMode] = useState<CsvMode>(defaultMode);
  const [filter, setFilter] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [tableName, setTableName] = useState('records');
  const [jsonInput, setJsonInput] = useState('[\n  { "id": 1, "name": "Ada", "role": "Engineer" },\n  { "id": 2, "name": "Alan", "role": "Researcher" }\n]');

  useEffect(() => {
    if (initialText) {
      setRaw(initialText);
      setDelimiter(detectDelimiter(initialText));
    }
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((txt) => {
      setRaw(txt);
      setDelimiter(detectDelimiter(txt));
    }).catch(() => {});
  }, [initialFile]);

  const parsed = useMemo(() => {
    const rows = parseDelimited(raw, delimiter);
    const headers = rows[0] || [];
    const data = rows.slice(1);
    return { headers, data };
  }, [raw, delimiter]);

  useEffect(() => {
    onStatusChange?.(`${parsed.data.length} rows, ${parsed.headers.length} columns`);
  }, [parsed.data.length, parsed.headers.length, onStatusChange]);

  const filteredRows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let rows = parsed.data;
    if (q) {
      rows = rows.filter((r) => r.some((cell) => cell.toLowerCase().includes(q)));
    }
    if (sortCol !== null) {
      rows = [...rows].sort((a, b) => {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        const an = Number(av);
        const bn = Number(bv);
        const cmp = !Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== ''
          ? an - bn
          : av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
    }
    return rows;
  }, [parsed.data, filter, sortCol, sortAsc]);

  const columnStats = useMemo(() => {
    return parsed.headers.map((h, idx) => {
      const vals = parsed.data.map((r) => r[idx] ?? '').filter((v) => v !== '');
      const unique = new Set(vals).size;
      const nums = vals.map(Number).filter((n) => !Number.isNaN(n));
      const isNumeric = vals.length > 0 && nums.length === vals.length;
      const avg = isNumeric ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
      return { name: h, nonEmpty: vals.length, unique, isNumeric, avg };
    });
  }, [parsed]);

  const jsonOutput = useMemo(() => {
    const objs = parsed.data.map((row) => {
      const obj: Record<string, string | number | boolean | null> = {};
      parsed.headers.forEach((h, i) => {
        const val = row[i] ?? '';
        if (val === '') obj[h] = null;
        else if (val === 'true') obj[h] = true;
        else if (val === 'false') obj[h] = false;
        else if (!Number.isNaN(Number(val)) && val.trim() !== '') obj[h] = Number(val);
        else obj[h] = val;
      });
      return obj;
    });
    return JSON.stringify(objs, null, 2);
  }, [parsed]);

  const sqlOutput = useMemo(() => {
    if (parsed.headers.length === 0 || parsed.data.length === 0) return '';
    const cols = parsed.headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(', ');
    const safeTable = tableName.trim() || 'records';
    return parsed.data
      .map((row) => {
        const vals = parsed.headers.map((_, i) => {
          const v = row[i] ?? '';
          if (v === '') return 'NULL';
          if (v === 'true' || v === 'false') return v.toUpperCase();
          if (!Number.isNaN(Number(v)) && v.trim() !== '') return v;
          return `'${v.replace(/'/g, "''")}'`;
        });
        return `INSERT INTO ${safeTable} (${cols}) VALUES (${vals.join(', ')});`;
      })
      .join('\n');
  }, [parsed, tableName]);

  const csvFromJson = useMemo(() => {
    try {
      const arr = JSON.parse(jsonInput);
      if (!Array.isArray(arr) || arr.length === 0) return { ok: false as const, text: 'Provide a non-empty JSON array of objects.' };
      const keys = Array.from(new Set(arr.flatMap((item) => (item && typeof item === 'object' ? Object.keys(item) : []))));
      const headerLine = keys.map((k) => escapeCsvCell(k, delimiter)).join(delimiter);
      const bodyLines = arr.map((item) =>
        keys.map((k) => escapeCsvCell((item as Record<string, unknown>)?.[k], delimiter)).join(delimiter)
      );
      return { ok: true as const, text: [headerLine, ...bodyLines].join('\n') };
    } catch (e) {
      return { ok: false as const, text: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [jsonInput, delimiter]);

  const activeExportText =
    mode === 'to-json' ? jsonOutput : mode === 'to-sql' ? sqlOutput : mode === 'from-json' ? (csvFromJson.ok ? csvFromJson.text : '') : raw;

  const handleDownload = () => {
    if (!activeExportText) return;
    const ext = mode === 'to-json' ? 'json' : mode === 'to-sql' ? 'sql' : 'csv';
    const blob = new Blob([activeExportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `export.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          {[
            { id: 'table' as const, label: 'Table & Stats' },
            { id: 'to-json' as const, label: 'CSV to JSON' },
            { id: 'from-json' as const, label: 'JSON to CSV' },
            { id: 'to-sql' as const, label: 'CSV to SQL' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className="px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer"
              style={
                mode === m.id
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={delimiter}
            onChange={(e) => setDelimiter(e.target.value as ',' | '\t' | ';')}
            aria-label="Delimiter"
            className="h-8 px-2.5 rounded-lg border text-[12px] font-medium"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <option value=",">Comma (,)</option>
            <option value={'\t'}>Tab (TSV)</option>
            <option value=";">Semicolon (;)</option>
          </select>
          <CopyButton text={activeExportText} />
          <DownloadButton onClick={handleDownload} disabled={!activeExportText} label="Export" />
        </div>
      </div>

      {mode === 'from-json' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelCard>
            <FieldLabel>JSON Array Input</FieldLabel>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              spellCheck={false}
              className="w-full h-72 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </PanelCard>
          <PanelCard>
            <FieldLabel>Generated CSV</FieldLabel>
            <textarea
              readOnly
              value={csvFromJson.text}
              spellCheck={false}
              className="w-full h-72 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: csvFromJson.ok ? 'var(--border-hairline)' : 'var(--negative)',
                color: csvFromJson.ok ? 'var(--text-primary)' : 'var(--negative)',
              }}
            />
          </PanelCard>
        </div>
      ) : (
        <>
          <PanelCard className="space-y-3">
            <div className="flex items-center justify-between">
              <FieldLabel>CSV / TSV Input</FieldLabel>
              <button
                type="button"
                onClick={() => setRaw(SAMPLE_CSV)}
                className="text-[12px] font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Load Sample
              </button>
            </div>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              spellCheck={false}
              className="w-full h-36 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
            <FileDropZone
              compact
              accept=".csv,.tsv,.txt,text/csv"
              title="Drop a .csv or .tsv file"
              subtitle="Auto-detects comma, tab, or semicolon delimiters"
              onFiles={(files) => {
                files[0]?.text().then((txt) => {
                  setRaw(txt);
                  setDelimiter(detectDelimiter(txt));
                }).catch(() => {});
              }}
            />
          </PanelCard>

          {mode === 'table' && (
            <PanelCard className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-medium">
                  <Table2 size={15} />
                  <span className="tabular-nums">
                    {filteredRows.length} of {parsed.data.length} rows
                  </span>
                </div>
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-2.5" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter rows..."
                    className="h-8 pl-8 pr-3 rounded-lg border text-[12px] focus:outline-none"
                    style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>

              {columnStats.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {columnStats.map((col) => (
                    <div
                      key={col.name}
                      className="p-2.5 rounded-lg border"
                      style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="text-[12px] font-semibold truncate">{col.name}</div>
                      <div className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {col.nonEmpty} filled / {col.unique} unique
                        {col.avg !== null ? ` / avg ${col.avg.toFixed(1)}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="overflow-auto max-h-80 rounded-lg border" style={{ borderColor: 'var(--border-hairline)' }}>
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-raised)', borderBottom: '1px solid var(--border-hairline)' }}>
                      {parsed.headers.map((h, i) => (
                        <th key={`${h}-${i}`} className="px-3 py-2 font-semibold whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              if (sortCol === i) setSortAsc((a) => !a);
                              else {
                                setSortCol(i);
                                setSortAsc(true);
                              }
                            }}
                            className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                          >
                            <span>{h}</span>
                            <ArrowDownUp size={11} style={{ color: sortCol === i ? 'var(--accent)' : 'var(--text-muted)' }} />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row, rIdx) => (
                      <tr key={rIdx} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                        {parsed.headers.map((_, cIdx) => (
                          <td key={cIdx} className="px-3 py-1.5 font-mono-code whitespace-nowrap">
                            {row[cIdx] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </PanelCard>
          )}

          {mode === 'to-json' && (
            <PanelCard>
              <FieldLabel>JSON Output</FieldLabel>
              <textarea
                readOnly
                value={jsonOutput}
                spellCheck={false}
                className="w-full h-80 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </PanelCard>
          )}

          {mode === 'to-sql' && (
            <PanelCard className="space-y-3">
              <div className="flex items-center gap-3">
                <FieldLabel>Table Name</FieldLabel>
                <input
                  type="text"
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border font-mono-code text-[12px] focus:outline-none"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                />
              </div>
              <textarea
                readOnly
                value={sqlOutput}
                spellCheck={false}
                className="w-full h-72 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </PanelCard>
          )}
        </>
      )}
    </div>
  );
}
