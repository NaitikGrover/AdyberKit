import { useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_NUMBERS = `12, 15, 18, 22, 22, 25, 28, 31, 35, 42, 48, 55, 64`;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 6 });
}

export function StatsCalculatorTool({ initialText, onStatusChange }: ToolProps) {
  const [raw, setRaw] = useState(initialText || SAMPLE_NUMBERS);

  useEffect(() => {
    if (initialText) setRaw(initialText);
  }, [initialText]);

  const stats = useMemo(() => {
    const matches = raw.match(/-?\d+(?:\.\d+)?/g) || [];
    const nums = matches.map(Number).filter((n) => Number.isFinite(n));
    const count = nums.length;
    if (count === 0) return null;

    const sorted = [...nums].sort((a, b) => a - b);
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / count;
    const mid = Math.floor(count / 2);
    const median = count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

    const freq = new Map<number, number>();
    let maxFreq = 0;
    for (const n of nums) {
      const f = (freq.get(n) || 0) + 1;
      freq.set(n, f);
      if (f > maxFreq) maxFreq = f;
    }
    const modes =
      maxFreq > 1
        ? Array.from(freq.entries())
            .filter(([, f]) => f === maxFreq)
            .map(([n]) => n)
        : [];

    const min = sorted[0];
    const max = sorted[count - 1];
    const range = max - min;

    const sqDiffs = nums.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0);
    const popVariance = sqDiffs / count;
    const sampleVariance = count > 1 ? sqDiffs / (count - 1) : 0;
    const popStdDev = Math.sqrt(popVariance);
    const sampleStdDev = Math.sqrt(sampleVariance);

    return {
      count,
      sum,
      mean,
      median,
      modes,
      maxFreq,
      min,
      max,
      range,
      popVariance,
      sampleVariance,
      popStdDev,
      sampleStdDev,
      p25: percentile(sorted, 25),
      p50: percentile(sorted, 50),
      p75: percentile(sorted, 75),
      p90: percentile(sorted, 90),
      p95: percentile(sorted, 95),
      p99: percentile(sorted, 99),
    };
  }, [raw]);

  useEffect(() => {
    onStatusChange?.(stats ? `${stats.count} values, mean ${fmt(stats.mean)}` : 'Enter numbers to calculate');
  }, [stats, onStatusChange]);

  const summaryText = useMemo(() => {
    if (!stats) return '';
    return [
      `Count: ${stats.count}`,
      `Sum: ${fmt(stats.sum)}`,
      `Mean: ${fmt(stats.mean)}`,
      `Median: ${fmt(stats.median)}`,
      `Mode: ${stats.modes.length ? stats.modes.map(fmt).join(', ') : 'None'}`,
      `Min: ${fmt(stats.min)}`,
      `Max: ${fmt(stats.max)}`,
      `Range: ${fmt(stats.range)}`,
      `Std Dev (Sample): ${fmt(stats.sampleStdDev)}`,
      `Std Dev (Pop): ${fmt(stats.popStdDev)}`,
      `Variance (Sample): ${fmt(stats.sampleVariance)}`,
      `P25 / P50 / P75 / P90 / P95 / P99: ${fmt(stats.p25)} / ${fmt(stats.p50)} / ${fmt(stats.p75)} / ${fmt(stats.p90)} / ${fmt(stats.p95)} / ${fmt(stats.p99)}`,
    ].join('\n');
  }, [stats]);

  const cards = stats
    ? [
        { label: 'Count', value: fmt(stats.count) },
        { label: 'Sum', value: fmt(stats.sum) },
        { label: 'Mean (Average)', value: fmt(stats.mean) },
        { label: 'Median', value: fmt(stats.median) },
        { label: 'Mode', value: stats.modes.length ? `${stats.modes.map(fmt).join(', ')} (${stats.maxFreq}x)` : 'None' },
        { label: 'Min / Max', value: `${fmt(stats.min)} / ${fmt(stats.max)}` },
        { label: 'Range', value: fmt(stats.range) },
        { label: 'Std Dev (Sample)', value: fmt(stats.sampleStdDev) },
        { label: 'Std Dev (Population)', value: fmt(stats.popStdDev) },
        { label: 'Variance (Sample)', value: fmt(stats.sampleVariance) },
        { label: 'Variance (Population)', value: fmt(stats.popVariance) },
        { label: '25th / 75th Percentile', value: `${fmt(stats.p25)} / ${fmt(stats.p75)}` },
        { label: '90th / 95th / 99th', value: `${fmt(stats.p90)} / ${fmt(stats.p95)} / ${fmt(stats.p99)}` },
      ]
    : [];

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-2">
        <div className="flex items-center justify-between">
          <FieldLabel>Numbers (comma, space, or newline separated)</FieldLabel>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRaw(SAMPLE_NUMBERS)}
              className="text-[12px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              Sample
            </button>
            <CopyButton text={summaryText} label="Copy Summary" />
          </div>
        </div>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Paste numbers separated by commas, spaces, or newlines..."
          className="w-full h-32 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </PanelCard>

      {stats ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {cards.map((c) => (
            <PanelCard key={c.label} padding="p-3.5">
              <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {c.label}
              </div>
              <div className="text-[16px] font-semibold mt-1 tabular-nums truncate" title={c.value}>
                {c.value}
              </div>
            </PanelCard>
          ))}
        </div>
      ) : (
        <PanelCard className="text-center py-8">
          <BarChart3 size={24} className="mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Paste numeric values above to compute descriptive statistics.
          </p>
        </PanelCard>
      )}
    </div>
  );
}
