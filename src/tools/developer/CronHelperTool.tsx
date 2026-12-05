import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, AlertCircle } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const PRESETS = [
  { label: 'Every minute', expr: '* * * * *' },
  { label: 'Every 5 min', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily 9:00 AM', expr: '0 9 * * *' },
  { label: 'Weekdays 8:30 AM', expr: '30 8 * * 1-5' },
  { label: 'Monthly 1st', expr: '0 0 1 * *' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseCronField(field: string, min: number, max: number): Set<number> | null {
  const result = new Set<number>();
  const parts = field.split(',');
  for (const part of parts) {
    if (!part) return null;
    const [rangePart, stepStr] = part.split('/');
    const step = stepStr !== undefined ? Number(stepStr) : 1;
    if (!Number.isInteger(step) || step <= 0) return null;

    if (rangePart === '*') {
      for (let v = min; v <= max; v += step) result.add(v);
    } else if (rangePart.includes('-')) {
      const [aStr, bStr] = rangePart.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) return null;
      for (let v = a; v <= b; v += step) result.add(v);
    } else {
      const val = Number(rangePart);
      if (!Number.isInteger(val) || val < min || val > max) return null;
      if (stepStr !== undefined) {
        for (let v = val; v <= max; v += step) result.add(v);
      } else {
        result.add(val);
      }
    }
  }
  return result.size > 0 ? result : null;
}

function describeField(field: string, unit: string, names?: string[]): string {
  if (field === '*') return `every ${unit}`;
  if (field.startsWith('*/')) return `every ${field.slice(2)} ${unit}s`;
  if (names) {
    return field
      .split(',')
      .map((p) => {
        if (p.includes('-')) {
          const [a, b] = p.split('-').map(Number);
          return `${names[a] ?? a}-${names[b] ?? b}`;
        }
        const n = Number(p);
        return names[n] ?? p;
      })
      .join(', ');
  }
  return `${unit} ${field}`;
}

function computeNextRuns(
  mins: Set<number>,
  hours: Set<number>,
  doms: Set<number>,
  months: Set<number>,
  dows: Set<number>,
  count = 5
): Date[] {
  const runs: Date[] = [];
  const cur = new Date();
  cur.setSeconds(0, 0);
  cur.setMinutes(cur.getMinutes() + 1);

  // Cap search to ~1 year of minutes (525960)
  for (let i = 0; i < 525960 && runs.length < count; i++) {
    const m = cur.getMinutes();
    const h = cur.getHours();
    const dom = cur.getDate();
    const mon = cur.getMonth() + 1;
    const dow = cur.getDay();

    if (mins.has(m) && hours.has(h) && doms.has(dom) && months.has(mon) && dows.has(dow)) {
      runs.push(new Date(cur));
    }
    cur.setMinutes(cur.getMinutes() + 1);
  }
  return runs;
}

export function CronHelperTool({ initialText, onStatusChange }: ToolProps) {
  const [expr, setExpr] = useState(initialText?.trim() || '30 8 * * 1-5');

  useEffect(() => {
    if (initialText) setExpr(initialText.trim());
  }, [initialText]);

  const fields = useMemo(() => expr.trim().split(/\s+/), [expr]);

  const parsed = useMemo(() => {
    if (fields.length !== 5) {
      return { ok: false as const, error: `Expected 5 fields (min hour dom month dow), got ${fields.length}` };
    }
    const [minF, hourF, domF, monF, dowF] = fields;
    const mins = parseCronField(minF, 0, 59);
    const hours = parseCronField(hourF, 0, 23);
    const doms = parseCronField(domF, 1, 31);
    const months = parseCronField(monF, 1, 12);
    const dows = parseCronField(dowF, 0, 6);

    if (!mins || !hours || !doms || !months || !dows) {
      return { ok: false as const, error: 'Invalid cron field value or range' };
    }

    const explanation = `Runs at ${describeField(minF, 'minute')}, ${describeField(hourF, 'hour')}, on ${describeField(domF, 'day of month')}, in ${describeField(monF, 'month')}, on ${describeField(dowF, 'day of week', WEEKDAYS)}.`;
    const nextRuns = computeNextRuns(mins, hours, doms, months, dows, 5);
    return { ok: true as const, explanation, nextRuns };
  }, [fields]);

  useEffect(() => {
    onStatusChange?.(parsed.ok ? parsed.explanation : parsed.error);
  }, [parsed, onStatusChange]);

  const updateField = (idx: number, val: string) => {
    const next = [...fields];
    while (next.length < 5) next.push('*');
    next[idx] = val || '*';
    setExpr(next.slice(0, 5).join(' '));
  };

  const fieldLabels = ['Minute (0-59)', 'Hour (0-23)', 'Day of Month (1-31)', 'Month (1-12)', 'Weekday (0-6)'];

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel>5-Field Cron Expression</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setExpr(p.expr)}
                className="px-2 py-0.5 rounded-md border text-[11px] font-medium cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            spellCheck={false}
            className="flex-1 h-10 px-3 rounded-lg border font-mono-code text-[15px] tracking-wider focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: parsed.ok ? 'var(--border-hairline)' : 'var(--negative)',
              color: 'var(--text-primary)',
            }}
          />
          <CopyButton text={expr} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {fieldLabels.map((lbl, idx) => (
            <div key={lbl}>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                {lbl}
              </label>
              <input
                type="text"
                value={fields[idx] ?? '*'}
                onChange={(e) => updateField(idx, e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border font-mono-code text-[12px] text-center focus:outline-none"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
          ))}
        </div>
      </PanelCard>

      {parsed.ok ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelCard className="space-y-2">
            <FieldLabel>Human-Readable Schedule</FieldLabel>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {parsed.explanation}
            </p>
          </PanelCard>

          <PanelCard className="space-y-2">
            <div className="flex items-center gap-1.5">
              <CalendarClock size={14} style={{ color: 'var(--accent)' }} />
              <FieldLabel>Next 5 Scheduled Runs (Local Time)</FieldLabel>
            </div>
            <div className="space-y-1.5">
              {parsed.nextRuns.length === 0 ? (
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>No matching run within the next year.</p>
              ) : (
                parsed.nextRuns.map((d, i) => (
                  <div
                    key={i}
                    className="px-3 py-1.5 rounded-lg border font-mono-code text-[12px] tabular-nums"
                    style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                  >
                    {d.toLocaleString()}
                  </div>
                ))
              )}
            </div>
          </PanelCard>
        </div>
      ) : (
        <PanelCard>
          <span className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--negative)' }}>
            <AlertCircle size={15} /> {parsed.error}
          </span>
        </PanelCard>
      )}
    </div>
  );
}
