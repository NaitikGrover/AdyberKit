import { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

/* 1. Regex Library */
const REGEX_PATTERNS = [
  { name: 'Email Address', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', sample: 'Contact ada@adyber.dev or support@example.org' },
  { name: 'HTTP/HTTPS URL', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', sample: 'Visit https://adyber.dev/tools?q=regex for more' },
  { name: 'IPv4 Address', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b', sample: 'Servers: 192.168.1.1 and 10.0.0.254' },
  { name: 'UUID v4', pattern: '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}', sample: 'id: 550e8400-e29b-41d4-a716-446655440000' },
  { name: 'ISO 8601 Date', pattern: '\\d{4}-\\d{2}-\\d{2}(?:T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?Z?)?', sample: 'Created at 2026-12-05T14:30:00Z' },
  { name: 'SemVer Version', pattern: 'v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?', sample: 'Release v2.14.0-rc.1+build.9' },
  { name: 'Hex Color', pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b', sample: 'Colors: #fff, #6366f1, #10b98180' },
  { name: 'Slug (kebab-case)', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', sample: 'csv-chart-maker' },
  { name: 'JWT Token', pattern: 'eyJ[A-Za-z0-9_-]+\\.eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+', sample: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig_abc' },
];

export function RegexLibraryTool({ onStatusChange }: ToolProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(REGEX_PATTERNS[0]);
  const [testText, setTestText] = useState(REGEX_PATTERNS[0].sample);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REGEX_PATTERNS.filter((p) => !q || p.name.toLowerCase().includes(q) || p.pattern.toLowerCase().includes(q));
  }, [query]);

  const matches = useMemo(() => {
    try {
      const re = new RegExp(selected.pattern, 'gi');
      return Array.from(testText.matchAll(re)).map((m) => m[0]);
    } catch {
      return [];
    }
  }, [selected, testText]);

  useEffect(() => {
    onStatusChange?.(`${selected.name}: ${matches.length} match(es)`);
  }, [selected.name, matches.length, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter patterns…" className="w-full h-9 rounded-lg border px-3 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        <div className="space-y-2 max-h-[380px] overflow-y-auto">
          {filtered.map((p) => (
            <button key={p.name} type="button" onClick={() => { setSelected(p); setTestText(p.sample); }} className="w-full text-left p-2.5 rounded-lg border cursor-pointer" style={{ backgroundColor: selected.name === p.name ? 'var(--accent-soft)' : 'var(--bg-raised)', borderColor: selected.name === p.name ? 'var(--accent)' : 'var(--border-hairline)' }}>
              <div className="text-[13px] font-medium">{p.name}</div>
              <div className="font-mono-code text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>/{p.pattern}/</div>
            </button>
          ))}
        </div>
      </PanelCard>
      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <FieldLabel>{selected.name} Pattern</FieldLabel>
          <CopyButton text={selected.pattern} />
        </div>
        <div className="p-2.5 rounded-lg font-mono-code text-[12px] break-all" style={{ backgroundColor: 'var(--bg-raised)' }}>/{selected.pattern}/gi</div>
        <FieldLabel>Test Input</FieldLabel>
        <textarea value={testText} onChange={(e) => setTestText(e.target.value)} rows={4} className="w-full rounded-lg border p-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        <FieldLabel>Matches ({matches.length})</FieldLabel>
        <div className="flex flex-wrap gap-1.5">
          {matches.map((m, i) => (
            <span key={i} className="px-2 py-0.5 rounded font-mono-code text-[12px]" style={{ backgroundColor: 'var(--accent-soft)' }}>{m}</span>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}

/* 2. Regex Escape / Splitter / Match Extractor */
export function RegexUtilityTool({
  initialText,
  onStatusChange,
  mode = 'escape',
}: ToolProps & { mode?: 'escape' | 'split' | 'extract' }) {
  const [pattern, setPattern] = useState(mode === 'split' ? '[,;|\\s]+' : '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [input, setInput] = useState(
    initialText ||
      (mode === 'escape'
        ? 'https://adyber.dev/search?q=(a+b)*[1.0]'
        : mode === 'split'
        ? 'alpha, beta; gamma | delta   epsilon'
        : 'Emails: ada@adyber.dev, alan@example.com, grace@navy.mil')
  );

  const { output, count, error } = useMemo(() => {
    try {
      if (mode === 'escape') {
        return { output: input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), count: 1, error: null };
      }
      if (mode === 'split') {
        const re = new RegExp(pattern, 'g');
        const parts = input.split(re).filter((s) => s.length > 0);
        return { output: JSON.stringify(parts, null, 2), count: parts.length, error: null };
      }
      const re = new RegExp(pattern, 'g');
      const matches = Array.from(input.matchAll(re)).map((m) => m[0]);
      return { output: matches.join('\n'), count: matches.length, error: null };
    } catch (e) {
      return { output: '', count: 0, error: e instanceof Error ? e.message : 'Invalid RegExp' };
    }
  }, [pattern, input, mode]);

  useEffect(() => {
    onStatusChange?.(error ? 'Invalid regex' : `${count} item(s)`);
  }, [count, error, onStatusChange]);

  return (
    <div className="space-y-4">
      {mode !== 'escape' && (
        <PanelCard>
          <FieldLabel>Regular Expression Pattern</FieldLabel>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Input Text</FieldLabel>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>{mode === 'escape' ? 'Escaped Regex Literal' : mode === 'split' ? `Split Parts (${count})` : `Extracted Matches (${count})`}</FieldLabel>
            <CopyButton text={output} />
          </div>
          {error ? (
            <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
          ) : (
            <textarea readOnly value={output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}
