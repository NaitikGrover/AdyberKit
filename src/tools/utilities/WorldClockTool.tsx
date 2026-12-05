import { useEffect, useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const ZONES = [
  { label: 'UTC', tz: 'UTC' },
  { label: 'New York', tz: 'America/New_York' },
  { label: 'San Francisco', tz: 'America/Los_Angeles' },
  { label: 'London', tz: 'Europe/London' },
  { label: 'Berlin', tz: 'Europe/Berlin' },
  { label: 'Dubai', tz: 'Asia/Dubai' },
  { label: 'Mumbai', tz: 'Asia/Kolkata' },
  { label: 'Singapore', tz: 'Asia/Singapore' },
  { label: 'Tokyo', tz: 'Asia/Tokyo' },
  { label: 'Sydney', tz: 'Australia/Sydney' },
];

function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function WorldClockTool(_props: ToolProps) {
  const [now, setNow] = useState(() => new Date());
  const [startDate, setStartDate] = useState(() => toInputDate(new Date()));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return toInputDate(d);
  });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dateDiff = useMemo(() => {
    const a = new Date(`${startDate}T00:00:00`);
    const b = new Date(`${endDate}T00:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    const diffDays = Math.round((b.getTime() - a.getTime()) / 86_400_000);
    const step = diffDays >= 0 ? 1 : -1;
    let weekdays = 0;
    const cur = new Date(a);
    for (let i = 0; i < Math.abs(diffDays); i++) {
      cur.setDate(cur.getDate() + step);
      const day = cur.getDay();
      if (day !== 0 && day !== 6) weekdays++;
    }
    return { totalDays: diffDays, weekdays, weeks: (diffDays / 7).toFixed(1) };
  }, [startDate, endDate]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <div className="flex items-center gap-2">
          <Clock size={15} style={{ color: 'var(--accent)' }} />
          <h3 className="text-[14px] font-semibold">Live World Clocks</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {ZONES.map((z) => {
            const timeStr = new Intl.DateTimeFormat('en-US', {
              timeZone: z.tz,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            }).format(now);
            const dateStr = new Intl.DateTimeFormat('en-US', {
              timeZone: z.tz,
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            }).format(now);
            return (
              <div
                key={z.tz}
                className="rounded-lg p-3 border"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {z.label}
                </div>
                <div className="font-mono-code text-[18px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {timeStr}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {dateStr}
                </div>
              </div>
            );
          })}
        </div>
      </PanelCard>

      <PanelCard className="space-y-4">
        <h3 className="text-[14px] font-semibold">Date Difference &amp; Working Days</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel>Start Date</FieldLabel>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>End Date</FieldLabel>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
        {dateDiff && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Calendar Days</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>
                {dateDiff.totalDays}
              </div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Working Days (Mon–Fri)</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--positive)' }}>
                {dateDiff.weekdays}
              </div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Weeks</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5">
                {dateDiff.weeks}
              </div>
            </div>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
