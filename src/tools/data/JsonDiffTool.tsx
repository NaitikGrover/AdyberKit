import { useEffect, useMemo, useState } from 'react';
import { GitCompare } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_LEFT = `{
  "app": "adyber",
  "version": "1.0.0",
  "features": {
    "darkMode": true,
    "telemetry": true
  },
  "ports": [3000, 8080]
}`;

const SAMPLE_RIGHT = `{
  "app": "adyber",
  "version": "1.2.0",
  "features": {
    "darkMode": true,
    "offlineMode": true
  },
  "ports": [3000, 8443, 9000]
}`;

interface DiffEntry {
  path: string;
  kind: 'added' | 'removed' | 'changed';
  left?: unknown;
  right?: unknown;
}

function diffValues(left: unknown, right: unknown, path = '$', out: DiffEntry[] = []): DiffEntry[] {
  if (Object.is(left, right)) return out;

  const leftIsObj = left !== null && typeof left === 'object';
  const rightIsObj = right !== null && typeof right === 'object';

  if (!leftIsObj || !rightIsObj || Array.isArray(left) !== Array.isArray(right)) {
    out.push({ path, kind: 'changed', left, right });
    return out;
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    const maxLen = Math.max(left.length, right.length);
    for (let i = 0; i < maxLen; i++) {
      const p = `${path}[${i}]`;
      if (i >= left.length) out.push({ path: p, kind: 'added', right: right[i] });
      else if (i >= right.length) out.push({ path: p, kind: 'removed', left: left[i] });
      else diffValues(left[i], right[i], p, out);
    }
    return out;
  }

  const lObj = left as Record<string, unknown>;
  const rObj = right as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(lObj), ...Object.keys(rObj)])).sort();

  for (const k of keys) {
    const p = `${path}.${k}`;
    if (!(k in lObj)) out.push({ path: p, kind: 'added', right: rObj[k] });
    else if (!(k in rObj)) out.push({ path: p, kind: 'removed', left: lObj[k] });
    else diffValues(lObj[k], rObj[k], p, out);
  }
  return out;
}

export function JsonDiffTool({ initialText, onStatusChange }: ToolProps) {
  const [leftText, setLeftText] = useState(initialText || SAMPLE_LEFT);
  const [rightText, setRightText] = useState(SAMPLE_RIGHT);

  useEffect(() => {
    if (initialText) setLeftText(initialText);
  }, [initialText]);

  const analysis = useMemo(() => {
    try {
      const l = JSON.parse(leftText);
      const r = JSON.parse(rightText);
      const entries = diffValues(l, r);
      return { mode: 'json' as const, entries };
    } catch {
      // Fallback to line-by-line text comparison
      const lLines = leftText.split('\n');
      const rLines = rightText.split('\n');
      const maxLen = Math.max(lLines.length, rLines.length);
      const entries: DiffEntry[] = [];
      for (let i = 0; i < maxLen; i++) {
        if (i >= lLines.length) entries.push({ path: `Line ${i + 1}`, kind: 'added', right: rLines[i] });
        else if (i >= rLines.length) entries.push({ path: `Line ${i + 1}`, kind: 'removed', left: lLines[i] });
        else if (lLines[i] !== rLines[i]) {
          entries.push({ path: `Line ${i + 1}`, kind: 'changed', left: lLines[i], right: rLines[i] });
        }
      }
      return { mode: 'text' as const, entries };
    }
  }, [leftText, rightText]);

  const counts = useMemo(() => {
    let added = 0;
    let removed = 0;
    let changed = 0;
    for (const e of analysis.entries) {
      if (e.kind === 'added') added++;
      else if (e.kind === 'removed') removed++;
      else changed++;
    }
    return { added, removed, changed };
  }, [analysis.entries]);

  useEffect(() => {
    onStatusChange?.(`${analysis.entries.length} differences (${analysis.mode.toUpperCase()} mode)`);
  }, [analysis, onStatusChange]);

  const summaryText = useMemo(
    () =>
      analysis.entries
        .map((e) => {
          if (e.kind === 'added') return `+ ${e.path}: ${JSON.stringify(e.right)}`;
          if (e.kind === 'removed') return `- ${e.path}: ${JSON.stringify(e.left)}`;
          return `~ ${e.path}: ${JSON.stringify(e.left)} -> ${JSON.stringify(e.right)}`;
        })
        .join('\n'),
    [analysis.entries]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Original (Left)</FieldLabel>
          <textarea
            value={leftText}
            onChange={(e) => setLeftText(e.target.value)}
            spellCheck={false}
            className="w-full h-60 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
        <PanelCard>
          <FieldLabel>Modified (Right)</FieldLabel>
          <textarea
            value={rightText}
            onChange={(e) => setRightText(e.target.value)}
            spellCheck={false}
            className="w-full h-60 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>

      <PanelCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
              <GitCompare size={14} />
              {analysis.mode === 'json' ? 'Structural JSON Diff' : 'Line-by-Line Text Diff'}
            </span>
            <span className="px-2 py-0.5 rounded tabular-nums font-medium" style={{ backgroundColor: 'var(--positive-soft)', color: 'var(--positive)' }}>
              +{counts.added} added
            </span>
            <span className="px-2 py-0.5 rounded tabular-nums font-medium" style={{ backgroundColor: 'var(--negative-soft)', color: 'var(--negative)' }}>
              -{counts.removed} removed
            </span>
            <span className="px-2 py-0.5 rounded tabular-nums font-medium" style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}>
              ~{counts.changed} changed
            </span>
          </div>
          <CopyButton text={summaryText} label="Copy Diff" />
        </div>

        {analysis.entries.length === 0 ? (
          <div
            className="p-6 rounded-lg border text-center text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--positive)' }}
          >
            Both inputs are identical.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-80 overflow-auto">
            {analysis.entries.map((e, i) => {
              const bg =
                e.kind === 'added'
                  ? 'var(--positive-soft)'
                  : e.kind === 'removed'
                    ? 'var(--negative-soft)'
                    : 'var(--warning-soft)';
              const fg =
                e.kind === 'added'
                  ? 'var(--positive)'
                  : e.kind === 'removed'
                    ? 'var(--negative)'
                    : 'var(--warning)';
              return (
                <div
                  key={`${e.path}-${i}`}
                  className="p-2.5 rounded-lg border font-mono-code text-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  style={{ backgroundColor: bg, borderColor: 'var(--border-hairline)' }}
                >
                  <span className="font-semibold" style={{ color: fg }}>
                    {e.kind === 'added' ? '+' : e.kind === 'removed' ? '-' : '~'} {e.path}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {e.left !== undefined && (
                      <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--negative)' }}>
                        {JSON.stringify(e.left)}
                      </span>
                    )}
                    {e.kind === 'changed' && <span style={{ color: 'var(--text-muted)' }}>-&gt;</span>}
                    {e.right !== undefined && (
                      <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--positive)' }}>
                        {JSON.stringify(e.right)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </PanelCard>
    </div>
  );
}
