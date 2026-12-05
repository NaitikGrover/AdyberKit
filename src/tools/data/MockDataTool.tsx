import { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

type FieldType = 'name' | 'email' | 'uuid' | 'number' | 'date' | 'boolean';
type ExportFormat = 'json' | 'csv' | 'sql';

interface SchemaField {
  id: string;
  name: string;
  type: FieldType;
}

const FIRST_NAMES = ['Ada', 'Alan', 'Grace', 'Linus', 'Margaret', 'Ken', 'Barbara', 'Tim', 'Edsger', 'Donald', 'Sophie', 'Radia'];
const LAST_NAMES = ['Lovelace', 'Turing', 'Hopper', 'Torvalds', 'Hamilton', 'Thompson', 'Liskov', 'Berners-Lee', 'Dijkstra', 'Knuth', 'Wilson', 'Perlman'];
const DOMAINS = ['example.com', 'adyber.dev', 'acme.io', 'mail.org', 'studio.net'];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateValue(type: FieldType, rowNameHint?: string): string | number | boolean {
  switch (type) {
    case 'name': {
      const f = FIRST_NAMES[randomInt(0, FIRST_NAMES.length - 1)];
      const l = LAST_NAMES[randomInt(0, LAST_NAMES.length - 1)];
      return `${f} ${l}`;
    }
    case 'email': {
      const base = (rowNameHint || `${FIRST_NAMES[randomInt(0, FIRST_NAMES.length - 1)]}.${LAST_NAMES[randomInt(0, LAST_NAMES.length - 1)]}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.');
      const domain = DOMAINS[randomInt(0, DOMAINS.length - 1)];
      return `${base}${randomInt(1, 99)}@${domain}`;
    }
    case 'uuid':
      return crypto.randomUUID();
    case 'number':
      return randomInt(1, 10000);
    case 'date': {
      const start = Date.now() - 365 * 24 * 60 * 60 * 1000 * 3;
      const ts = start + Math.floor(Math.random() * (Date.now() - start));
      return new Date(ts).toISOString().slice(0, 10);
    }
    case 'boolean':
      return Math.random() >= 0.5;
  }
}

export function MockDataTool({
  onStatusChange,
  defaultFormat = 'json',
}: ToolProps & { defaultFormat?: ExportFormat }) {
  const [fields, setFields] = useState<SchemaField[]>([
    { id: '1', name: 'id', type: 'uuid' },
    { id: '2', name: 'full_name', type: 'name' },
    { id: '3', name: 'email', type: 'email' },
    { id: '4', name: 'score', type: 'number' },
    { id: '5', name: 'joined_at', type: 'date' },
    { id: '6', name: 'active', type: 'boolean' },
  ]);
  const [count, setCount] = useState<number>(15);
  const [format, setFormat] = useState<ExportFormat>(defaultFormat);
  const [tableName, setTableName] = useState('users');
  const [seedTick, setSeedTick] = useState(0);

  const rows = useMemo(() => {
    void seedTick;
    const safeCount = Math.max(1, Math.min(200, count));
    return Array.from({ length: safeCount }, () => {
      const obj: Record<string, string | number | boolean> = {};
      let nameHint: string | undefined;
      for (const f of fields) {
        const key = f.name.trim() || 'field';
        const val = generateValue(f.type, f.type === 'email' ? nameHint : undefined);
        if (f.type === 'name' && typeof val === 'string') nameHint = val;
        obj[key] = val;
      }
      return obj;
    });
  }, [fields, count, seedTick]);

  useEffect(() => {
    onStatusChange?.(`Generated ${rows.length} rows (${format.toUpperCase()})`);
  }, [rows.length, format, onStatusChange]);

  const output = useMemo(() => {
    if (fields.length === 0) return '';
    if (format === 'json') {
      return JSON.stringify(rows, null, 2);
    }
    const keys = fields.map((f) => f.name.trim() || 'field');
    if (format === 'csv') {
      const esc = (v: unknown) => {
        const s = String(v ?? '');
        return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
      };
      return [keys.map(esc).join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
    }
    const safeTable = tableName.trim() || 'users';
    const cols = keys.map((k) => `"${k.replace(/"/g, '""')}"`).join(', ');
    return rows
      .map((r) => {
        const vals = keys.map((k) => {
          const v = r[k];
          if (typeof v === 'number') return String(v);
          if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
          return `'${String(v).replace(/'/g, "''")}'`;
        });
        return `INSERT INTO ${safeTable} (${cols}) VALUES (${vals.join(', ')});`;
      })
      .join('\n');
  }, [fields, rows, format, tableName]);

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mock-data.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PanelCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <FieldLabel>Schema Fields</FieldLabel>
            <button
              type="button"
              onClick={() =>
                setFields((prev) => [...prev, { id: String(Date.now()), name: `field_${prev.length + 1}`, type: 'name' }])
              }
              className="inline-flex items-center gap-1 text-[12px] font-medium cursor-pointer hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              <Plus size={13} /> Add Field
            </button>
          </div>

          <div className="space-y-2 max-h-72 overflow-auto pr-1">
            {fields.map((field) => (
              <div key={field.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={field.name}
                  onChange={(e) =>
                    setFields((prev) => prev.map((f) => (f.id === field.id ? { ...f, name: e.target.value } : f)))
                  }
                  placeholder="Field name"
                  className="flex-1 h-8 px-2.5 rounded-lg border font-mono-code text-[12px] focus:outline-none"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                />
                <select
                  value={field.type}
                  onChange={(e) =>
                    setFields((prev) =>
                      prev.map((f) => (f.id === field.id ? { ...f, type: e.target.value as FieldType } : f))
                    )
                  }
                  className="h-8 px-2 rounded-lg border text-[12px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="name">Name</option>
                  <option value="email">Email</option>
                  <option value="uuid">UUID</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                  <option value="boolean">Boolean</option>
                </select>
                <button
                  type="button"
                  onClick={() => setFields((prev) => prev.filter((f) => f.id !== field.id))}
                  aria-label="Remove field"
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <FieldLabel>Row Count (1-200)</FieldLabel>
              <input
                type="number"
                min={1}
                max={200}
                value={count}
                onChange={(e) => setCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                className="w-full h-8 px-2.5 rounded-lg border text-[12px] tabular-nums focus:outline-none"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <FieldLabel>Format</FieldLabel>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ExportFormat)}
                className="w-full h-8 px-2.5 rounded-lg border text-[12px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
                <option value="sql">SQL INSERT</option>
              </select>
            </div>
          </div>

          {format === 'sql' && (
            <div>
              <FieldLabel>SQL Table Name</FieldLabel>
              <input
                type="text"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border font-mono-code text-[12px] focus:outline-none"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setSeedTick((t) => t + 1)}
            className="w-full h-9 rounded-lg font-medium text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <RefreshCw size={14} /> Regenerate Data
          </button>
        </PanelCard>

        <PanelCard className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel>Generated Output ({rows.length} rows)</FieldLabel>
            <div className="flex items-center gap-2">
              <CopyButton text={output} />
              <DownloadButton onClick={handleDownload} disabled={!output} label={`Save .${format}`} />
            </div>
          </div>
          <textarea
            readOnly
            value={output}
            spellCheck={false}
            className="w-full h-[420px] p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>
    </div>
  );
}
