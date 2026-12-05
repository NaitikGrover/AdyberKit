import { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_A = `function greet(name) {
  const message = "Hello, " + name;
  console.log(message);
  return message;
}`;

const SAMPLE_B = `function greet(name, punctuation = "!") {
  const message = \`Hello, \${name}\${punctuation}\`;
  return message;
}`;

interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  text: string;
  leftNo?: number;
  rightNo?: number;
}

function computeLineDiff(aText: string, bText: string): DiffLine[] {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length;
  const n = b.length;

  // Myers/LCS DP table for reasonable file sizes
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'equal', text: a[i], leftNo: i + 1, rightNo: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'remove', text: a[i], leftNo: i + 1 });
      i++;
    } else {
      result.push({ type: 'add', text: b[j], rightNo: j + 1 });
      j++;
    }
  }
  while (i < m) {
    result.push({ type: 'remove', text: a[i], leftNo: i + 1 });
    i++;
  }
  while (j < n) {
    result.push({ type: 'add', text: b[j], rightNo: j + 1 });
    j++;
  }
  return result;
}

export function DiffCheckerTool({ initialText, onStatusChange }: ToolProps) {
  const [left, setLeft] = useState(initialText || SAMPLE_A);
  const [right, setRight] = useState(SAMPLE_B);
  const [view, setView] = useState<'unified' | 'split'>('unified');

  useEffect(() => {
    if (initialText) setLeft(initialText);
  }, [initialText]);

  const lines = useMemo(() => computeLineDiff(left, right), [left, right]);

  const counts = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const l of lines) {
      if (l.type === 'add') added++;
      else if (l.type === 'remove') removed++;
    }
    return { added, removed };
  }, [lines]);

  useEffect(() => {
    onStatusChange?.(`+${counts.added} / -${counts.removed} lines`);
  }, [counts, onStatusChange]);

  const unifiedText = useMemo(
    () =>
      lines
        .map((l) => `${l.type === 'add' ? '+' : l.type === 'remove' ? '-' : ' '} ${l.text}`)
        .join('\n'),
    [lines]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Original Text</FieldLabel>
          <textarea
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            spellCheck={false}
            className="w-full h-48 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
        <PanelCard>
          <FieldLabel>Modified Text</FieldLabel>
          <textarea
            value={right}
            onChange={(e) => setRight(e.target.value)}
            spellCheck={false}
            className="w-full h-48 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>

      <PanelCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="px-2 py-0.5 rounded tabular-nums font-medium" style={{ backgroundColor: 'var(--positive-soft)', color: 'var(--positive)' }}>
              +{counts.added} added
            </span>
            <span className="px-2 py-0.5 rounded tabular-nums font-medium" style={{ backgroundColor: 'var(--negative-soft)', color: 'var(--negative)' }}>
              -{counts.removed} removed
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              {(['unified', 'split'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className="px-2.5 py-1 rounded-md text-[12px] font-medium capitalize cursor-pointer"
                  style={
                    view === v
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {v}
                </button>
              ))}
            </div>
            <CopyButton text={unifiedText} label="Copy Diff" />
          </div>
        </div>

        {view === 'unified' ? (
          <div className="rounded-lg border overflow-auto max-h-96 font-mono-code text-[12px]" style={{ borderColor: 'var(--border-hairline)' }}>
            {lines.map((l, idx) => (
              <div
                key={idx}
                className="flex items-start px-3 py-0.5 whitespace-pre"
                style={{
                  backgroundColor:
                    l.type === 'add' ? 'var(--positive-soft)' : l.type === 'remove' ? 'var(--negative-soft)' : 'transparent',
                  color: l.type === 'add' ? 'var(--positive)' : l.type === 'remove' ? 'var(--negative)' : 'var(--text-primary)',
                }}
              >
                <span className="w-8 shrink-0 select-none tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {l.leftNo ?? ''}
                </span>
                <span className="w-8 shrink-0 select-none tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {l.rightNo ?? ''}
                </span>
                <span className="w-5 shrink-0 select-none font-bold">
                  {l.type === 'add' ? '+' : l.type === 'remove' ? '-' : ' '}
                </span>
                <span className="flex-1">{l.text}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="rounded-lg border overflow-auto max-h-96 font-mono-code text-[12px]" style={{ borderColor: 'var(--border-hairline)' }}>
              {lines
                .filter((l) => l.type !== 'add')
                .map((l, idx) => (
                  <div
                    key={idx}
                    className="flex px-2.5 py-0.5 whitespace-pre"
                    style={{
                      backgroundColor: l.type === 'remove' ? 'var(--negative-soft)' : 'transparent',
                      color: l.type === 'remove' ? 'var(--negative)' : 'var(--text-primary)',
                    }}
                  >
                    <span className="w-8 shrink-0 select-none tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {l.leftNo}
                    </span>
                    <span>{l.text}</span>
                  </div>
                ))}
            </div>
            <div className="rounded-lg border overflow-auto max-h-96 font-mono-code text-[12px]" style={{ borderColor: 'var(--border-hairline)' }}>
              {lines
                .filter((l) => l.type !== 'remove')
                .map((l, idx) => (
                  <div
                    key={idx}
                    className="flex px-2.5 py-0.5 whitespace-pre"
                    style={{
                      backgroundColor: l.type === 'add' ? 'var(--positive-soft)' : 'transparent',
                      color: l.type === 'add' ? 'var(--positive)' : 'var(--text-primary)',
                    }}
                  >
                    <span className="w-8 shrink-0 select-none tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {l.rightNo}
                    </span>
                    <span>{l.text}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
