import { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_NUMS = '12, 15, 18, 22, 22, 25, 28, 31, 35, 42, 48, 55, 64';

function calcPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function fmt(n: number): string {
  return Number.isFinite(n) ? (Number.isInteger(n) ? n.toLocaleString() : n.toFixed(6).replace(/\.?0+$/, '')) : '—';
}

export function StandardDeviationTool({ initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(initialText || SAMPLE_NUMS);

  const data = useMemo(() => {
    const nums = (raw.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
    if (nums.length === 0) return null;
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    const sqDiffs = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
    const popVar = sqDiffs / nums.length;
    const sampVar = nums.length > 1 ? sqDiffs / (nums.length - 1) : 0;
    const popSd = Math.sqrt(popVar);
    const sampSd = Math.sqrt(sampVar);
    const sem = sampSd / Math.sqrt(nums.length);
    return { nums, mean, popVar, sampVar, popSd, sampSd, sem };
  }, [raw]);

  useEffect(() => {
    onStatusChange?.(data ? `σ = ${fmt(data.popSd)}, s = ${fmt(data.sampSd)} (n=${data.nums.length})` : 'Enter numbers');
  }, [data, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>Numbers (comma, space, or newline separated)</FieldLabel>
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={4} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              ['Population Std Dev (σ)', fmt(data.popSd)],
              ['Sample Std Dev (s)', fmt(data.sampSd)],
              ['Mean (μ / x̄)', fmt(data.mean)],
              ['Population Variance (σ²)', fmt(data.popVar)],
              ['Sample Variance (s²)', fmt(data.sampVar)],
              ['Standard Error (SEM)', fmt(data.sem)],
            ].map(([label, val]) => (
              <PanelCard key={label}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</div>
                <div className="text-[18px] font-semibold font-mono-code mt-1">{val}</div>
              </PanelCard>
            ))}
          </div>
          <PanelCard>
            <FieldLabel>Z-Scores (Population σ)</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {data.nums.slice(0, 40).map((n, i) => {
                const z = data.popSd === 0 ? 0 : (n - data.mean) / data.popSd;
                return (
                  <span key={i} className="px-2 py-1 rounded text-[11px] font-mono-code border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                    {n}: z={z.toFixed(2)}
                  </span>
                );
              })}
            </div>
          </PanelCard>
        </>
      )}
    </div>
  );
}

export function PercentileCalculatorTool({ initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(initialText || SAMPLE_NUMS);
  const [customP, setCustomP] = useState(95);

  const data = useMemo(() => {
    const nums = (raw.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
    if (nums.length === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const presets = [5, 10, 25, 50, 75, 90, 95, 99].map((p) => ({ p, value: calcPercentile(sorted, p) }));
    const customVal = calcPercentile(sorted, Math.max(0, Math.min(100, customP)));
    const iqr = calcPercentile(sorted, 75) - calcPercentile(sorted, 25);
    return { sorted, presets, customVal, iqr };
  }, [raw, customP]);

  useEffect(() => {
    onStatusChange?.(data ? `P${customP} = ${fmt(data.customVal)} (n=${data.sorted.length})` : 'Enter numbers');
  }, [data, customP, onStatusChange]);

  const summaryText = data
    ? `P${customP}: ${fmt(data.customVal)}\nIQR: ${fmt(data.iqr)}\n` + data.presets.map((x) => `P${x.p}: ${fmt(x.value)}`).join('\n')
    : '';

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>Dataset (comma, space, or newline separated)</FieldLabel>
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={4} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
      <PanelCard>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <FieldLabel>Target Percentile: P{customP}</FieldLabel>
            <input type="range" min={0} max={100} step={1} value={customP} onChange={(e) => setCustomP(Number(e.target.value))} className="flex-1" />
            <input type="number" min={0} max={100} value={customP} onChange={(e) => setCustomP(Number(e.target.value))} className="w-16 h-8 rounded border px-2 text-[13px] font-mono-code" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
          <CopyButton text={summaryText} label="Copy Summary" />
        </div>
        {data && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3 rounded-lg border" style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>P{customP} (Custom)</div>
              <div className="text-[18px] font-semibold font-mono-code mt-0.5">{fmt(data.customVal)}</div>
            </div>
            <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>IQR (P75 - P25)</div>
              <div className="text-[16px] font-semibold font-mono-code mt-0.5">{fmt(data.iqr)}</div>
            </div>
            {data.presets.map((x) => (
              <div key={x.p} className="p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>P{x.p}</div>
                <div className="text-[15px] font-semibold font-mono-code mt-0.5">{fmt(x.value)}</div>
              </div>
            ))}
          </div>
        )}
      </PanelCard>
    </div>
  );
}
