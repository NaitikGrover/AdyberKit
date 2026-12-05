import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const PRESETS = [
  { label: 'Email', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', flags: 'g' },
  { label: 'URL', pattern: 'https?://[^\\s/$.?#].[^\\s]*', flags: 'gi' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
  { label: 'ISO Date', pattern: '(\\d{4})-(\\d{2})-(\\d{2})', flags: 'g' },
  { label: 'Hex Color', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g' },
];

const SAMPLE_TEXT = `Contact ada@adyber.dev or support@example.org before 2026-12-31.
Server IP: 192.168.1.42 | Docs: https://adyber.dev/docs`;

interface MatchItem {
  index: number;
  length: number;
  value: string;
  groups: string[];
}

export function RegexTesterTool({ initialText, onStatusChange }: ToolProps) {
  const [pattern, setPattern] = useState(PRESETS[0].pattern);
  const [flags, setFlags] = useState<{ g: boolean; i: boolean; m: boolean; s: boolean }>({
    g: true,
    i: false,
    m: false,
    s: false,
  });
  const [testText, setTestText] = useState(initialText || SAMPLE_TEXT);

  useEffect(() => {
    if (initialText) setTestText(initialText);
  }, [initialText]);

  const flagString = useMemo(
    () => (['g', 'i', 'm', 's'] as const).filter((f) => flags[f]).join(''),
    [flags]
  );

  const result = useMemo(() => {
    if (!pattern) return { ok: true as const, matches: [] as MatchItem[] };
    try {
      const re = new RegExp(pattern, flagString);
      const matches: MatchItem[] = [];
      if (flags.g) {
        let m: RegExpExecArray | null;
        let guard = 0;
        while ((m = re.exec(testText)) !== null && guard < 1000) {
          guard++;
          matches.push({
            index: m.index,
            length: m[0].length,
            value: m[0],
            groups: m.slice(1).map((g) => g ?? ''),
          });
          if (m[0].length === 0) re.lastIndex++;
        }
      } else {
        const m = re.exec(testText);
        if (m) {
          matches.push({
            index: m.index,
            length: m[0].length,
            value: m[0],
            groups: m.slice(1).map((g) => g ?? ''),
          });
        }
      }
      return { ok: true as const, matches };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Invalid regex' };
    }
  }, [pattern, flagString, flags.g, testText]);

  useEffect(() => {
    if (!result.ok) onStatusChange?.(result.error);
    else onStatusChange?.(`${result.matches.length} match${result.matches.length === 1 ? '' : 'es'}`);
  }, [result, onStatusChange]);

  const highlightedParts = useMemo(() => {
    if (!result.ok || result.matches.length === 0) {
      return [{ text: testText, matched: false }];
    }
    const parts: { text: string; matched: boolean }[] = [];
    let cursor = 0;
    for (const m of result.matches) {
      if (m.index > cursor) {
        parts.push({ text: testText.slice(cursor, m.index), matched: false });
      }
      if (m.length > 0) {
        parts.push({ text: testText.slice(m.index, m.index + m.length), matched: true });
      }
      cursor = Math.max(cursor, m.index + m.length);
    }
    if (cursor < testText.length) {
      parts.push({ text: testText.slice(cursor), matched: false });
    }
    return parts;
  }, [result, testText]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel>Regular Expression</FieldLabel>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setPattern(p.pattern);
                  setFlags({
                    g: p.flags.includes('g'),
                    i: p.flags.includes('i'),
                    m: p.flags.includes('m'),
                    s: p.flags.includes('s'),
                  });
                }}
                className="px-2 py-0.5 rounded-md border text-[11px] font-medium cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex-1 min-w-[240px] flex items-center h-9 px-3 rounded-lg border font-mono-code text-[13px]"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: result.ok ? 'var(--border-hairline)' : 'var(--negative)',
            }}
          >
            <span style={{ color: 'var(--text-muted)' }}>/</span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              spellCheck={false}
              className="flex-1 bg-transparent px-1.5 focus:outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
            <span style={{ color: 'var(--text-muted)' }}>/{flagString}</span>
          </div>

          <div className="flex items-center gap-1">
            {(['g', 'i', 'm', 's'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFlags((prev) => ({ ...prev, [f]: !prev[f] }))}
                className="w-8 h-9 rounded-lg border font-mono-code text-[12px] font-semibold cursor-pointer"
                style={
                  flags[f]
                    ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }
                }
                title={`Flag ${f}`}
              >
                {f}
              </button>
            ))}
          </div>
          <CopyButton text={`/${pattern}/${flagString}`} label="Copy Regex" />
        </div>

        {!result.ok && (
          <div className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--negative)' }}>
            <AlertCircle size={14} /> {result.error}
          </div>
        )}
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Test String</FieldLabel>
          <textarea
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            spellCheck={false}
            className="w-full h-56 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <PanelCard>
          <div className="flex items-center justify-between mb-1.5">
            <FieldLabel>Highlighted Matches</FieldLabel>
            {result.ok && (
              <span className="text-[12px] tabular-nums font-medium" style={{ color: 'var(--accent)' }}>
                {result.matches.length} found
              </span>
            )}
          </div>
          <div
            className="w-full h-56 p-3 rounded-lg border font-mono-code text-[12px] whitespace-pre-wrap break-words overflow-auto"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            {highlightedParts.map((part, idx) =>
              part.matched ? (
                <mark
                  key={idx}
                  className="rounded px-0.5"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)', outline: '1px solid var(--accent)' }}
                >
                  {part.text}
                </mark>
              ) : (
                <React.Fragment key={idx}>{part.text}</React.Fragment>
              )
            )}
          </div>
        </PanelCard>
      </div>

      {result.ok && result.matches.length > 0 && (
        <PanelCard>
          <FieldLabel>Matches & Capture Groups</FieldLabel>
          <div className="overflow-auto max-h-64 rounded-lg border" style={{ borderColor: 'var(--border-hairline)' }}>
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-raised)', borderBottom: '1px solid var(--border-hairline)' }}>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Index</th>
                  <th className="px-3 py-2">Match</th>
                  <th className="px-3 py-2">Capture Groups</th>
                </tr>
              </thead>
              <tbody>
                {result.matches.map((m, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                    <td className="px-3 py-1.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                    <td className="px-3 py-1.5 tabular-nums font-mono-code">{m.index}</td>
                    <td className="px-3 py-1.5 font-mono-code font-medium">{m.value}</td>
                    <td className="px-3 py-1.5 font-mono-code" style={{ color: 'var(--text-secondary)' }}>
                      {m.groups.length > 0 ? m.groups.map((g, gi) => `$${gi + 1}: ${JSON.stringify(g)}`).join('  ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelCard>
      )}
    </div>
  );
}
