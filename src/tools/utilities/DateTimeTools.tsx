import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
      <div className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div className="text-[17px] font-semibold font-mono-code tabular-nums mt-0.5 break-all" style={{ color: accent ? 'var(--accent)' : 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  );
}

const toDateStr = (d: Date) => d.toISOString().slice(0, 10);

// 1. Time Calculator (add/subtract HH:MM:SS)
export function TimeCalculatorTool(_props: ToolProps) {
  const [h1, setH1] = useState(2);
  const [m1, setM1] = useState(45);
  const [s1, setS1] = useState(30);
  const [op, setOp] = useState<'+' | '-'>('+');
  const [h2, setH2] = useState(1);
  const [m2, setM2] = useState(25);
  const [s2, setS2] = useState(45);

  const total1 = h1 * 3600 + m1 * 60 + s1;
  const total2 = h2 * 3600 + m2 * 60 + s2;
  const diff = op === '+' ? total1 + total2 : total1 - total2;
  const sign = diff < 0 ? '-' : '';
  const abs = Math.abs(diff);
  const rh = Math.floor(abs / 3600);
  const rm = Math.floor((abs % 3600) / 60);
  const rs = abs % 60;
  const formatted = `${sign}${String(rh).padStart(2, '0')}:${String(rm).padStart(2, '0')}:${String(rs).padStart(2, '0')}`;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
        <div className="grid grid-cols-3 gap-2">
          <div><FieldLabel>Hrs</FieldLabel><input type="number" min={0} value={h1} onChange={(e) => setH1(Number(e.target.value))} className="w-full h-9 px-2 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Min</FieldLabel><input type="number" min={0} value={m1} onChange={(e) => setM1(Number(e.target.value))} className="w-full h-9 px-2 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Sec</FieldLabel><input type="number" min={0} value={s1} onChange={(e) => setS1(Number(e.target.value))} className="w-full h-9 px-2 rounded-lg border text-[13px]" style={inputStyle} /></div>
        </div>
        <select value={op} onChange={(e) => setOp(e.target.value as '+' | '-')} className="h-9 px-3 rounded-lg border text-[15px] font-semibold" style={inputStyle}>
          <option value="+">+</option>
          <option value="-">−</option>
        </select>
        <div className="grid grid-cols-3 gap-2">
          <div><FieldLabel>Hrs</FieldLabel><input type="number" min={0} value={h2} onChange={(e) => setH2(Number(e.target.value))} className="w-full h-9 px-2 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Min</FieldLabel><input type="number" min={0} value={m2} onChange={(e) => setM2(Number(e.target.value))} className="w-full h-9 px-2 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Sec</FieldLabel><input type="number" min={0} value={s2} onChange={(e) => setS2(Number(e.target.value))} className="w-full h-9 px-2 rounded-lg border text-[13px]" style={inputStyle} /></div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Result (HH:MM:SS)" value={formatted} accent />
        <Stat label="Total Seconds" value={`${diff.toLocaleString()} s`} />
      </div>
    </PanelCard>
  );
}

// 2 & 3. Date Difference & Working Days
export function DateDifferenceTool({ focusWorkdays = false }: ToolProps & { focusWorkdays?: boolean }) {
  const [start, setStart] = useState(() => toDateStr(new Date()));
  const [end, setEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return toDateStr(d);
  });

  const res = useMemo(() => {
    const a = new Date(`${start}T00:00:00`);
    const b = new Date(`${end}T00:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    const days = Math.round((b.getTime() - a.getTime()) / 86_400_000);
    const step = days >= 0 ? 1 : -1;
    let workdays = 0;
    let weekends = 0;
    const cur = new Date(a);
    for (let i = 0; i < Math.abs(days); i++) {
      cur.setDate(cur.getDate() + step);
      const dow = cur.getDay();
      if (dow === 0 || dow === 6) weekends++;
      else workdays++;
    }
    return { days, workdays, weekends, weeks: (days / 7).toFixed(2) };
  }, [start, end]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Start Date</FieldLabel><input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>End Date</FieldLabel><input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      {res && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label={focusWorkdays ? 'Working Days (Mon–Fri)' : 'Calendar Days'} value={String(focusWorkdays ? res.workdays : res.days)} accent />
          <Stat label={focusWorkdays ? 'Calendar Days' : 'Working Days'} value={String(focusWorkdays ? res.days : res.workdays)} />
          <Stat label="Weekend Days" value={String(res.weekends)} />
          <Stat label="Weeks" value={res.weeks} />
        </div>
      )}
    </PanelCard>
  );
}

export function WorkingDaysTool(props: ToolProps) { return <DateDifferenceTool {...props} focusWorkdays />; }

// 4. Add / Subtract Days
export function AddDaysTool(_props: ToolProps) {
  const [baseDate, setBaseDate] = useState(() => toDateStr(new Date()));
  const [offset, setOffset] = useState(45);
  const [unit, setUnit] = useState<'days' | 'weeks' | 'months' | 'years'>('days');

  const resultDate = useMemo(() => {
    const d = new Date(`${baseDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    if (unit === 'days') d.setDate(d.getDate() + offset);
    else if (unit === 'weeks') d.setDate(d.getDate() + offset * 7);
    else if (unit === 'months') d.setMonth(d.getMonth() + offset);
    else d.setFullYear(d.getFullYear() + offset);
    return d;
  }, [baseDate, offset, unit]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Start Date</FieldLabel><input type="date" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Add / Subtract (use negative)</FieldLabel><input type="number" value={offset} onChange={(e) => setOffset(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div>
          <FieldLabel>Unit</FieldLabel>
          <select value={unit} onChange={(e) => setUnit(e.target.value as 'days' | 'weeks' | 'months' | 'years')} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            <option value="days">Days</option>
            <option value="weeks">Weeks</option>
            <option value="months">Months</option>
            <option value="years">Years</option>
          </select>
        </div>
      </div>
      {resultDate && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Stat label="Result Date" value={toDateStr(resultDate)} accent />
          <Stat label="Formatted" value={resultDate.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} />
        </div>
      )}
    </PanelCard>
  );
}

// 5. Timezone Converter
const TIMEZONES = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Asia/Dubai',
  'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney',
];

export function TimezoneConverterTool(_props: ToolProps) {
  const [dateTime, setDateTime] = useState(() => new Date().toISOString().slice(0, 16));
  const [fromTz, setFromTz] = useState('UTC');
  const [toTz, setToTz] = useState('America/New_York');

  const converted = useMemo(() => {
    const d = new Date(dateTime);
    if (Number.isNaN(d.getTime())) return { from: '—', to: '—' };
    const fmt = (tz: string) =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        dateStyle: 'medium',
        timeStyle: 'medium',
      }).format(d);
    return { from: fmt(fromTz), to: fmt(toTz) };
  }, [dateTime, fromTz, toTz]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Date &amp; Time</FieldLabel><input type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div>
          <FieldLabel>Reference Zone</FieldLabel>
          <select value={fromTz} onChange={(e) => setFromTz(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            {TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Target Zone</FieldLabel>
          <select value={toTz} onChange={(e) => setToTz(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            {TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label={fromTz} value={converted.from} />
        <Stat label={toTz} value={converted.to} accent />
      </div>
    </PanelCard>
  );
}

// 6. Week Number
export function WeekNumberTool(_props: ToolProps) {
  const [dateStr, setDateStr] = useState(() => toDateStr(new Date()));

  const info = useMemo(() => {
    const d = new Date(`${dateStr}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return null;
    const target = new Date(d.valueOf());
    const dayNr = (d.getUTCDay() + 6) % 7;
    target.setUTCDate(target.getUTCDate() - dayNr + 3);
    const firstThursday = target.valueOf();
    target.setUTCMonth(0, 1);
    if (target.getUTCDay() !== 4) {
      target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7));
    }
    const isoWeek = 1 + Math.ceil((firstThursday - target.valueOf()) / 604_800_000);
    const startOfYear = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const dayOfYear = Math.floor((d.getTime() - startOfYear.getTime()) / 86_400_000) + 1;
    const quarter = Math.floor(d.getUTCMonth() / 3) + 1;
    return { isoWeek, dayOfYear, quarter: `Q${quarter}` };
  }, [dateStr]);

  return (
    <PanelCard className="space-y-4">
      <div><FieldLabel>Select Date</FieldLabel><input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      {info && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Stat label="ISO Week Number" value={`Week ${info.isoWeek}`} accent />
          <Stat label="Day of Year" value={`${info.dayOfYear} / 365`} />
          <Stat label="Quarter" value={info.quarter} />
        </div>
      )}
    </PanelCard>
  );
}

// 7. ISO 8601 Formatter
export function Iso8601FormatterTool(_props: ToolProps) {
  const [input, setInput] = useState(() => new Date().toISOString());

  const parsed = useMemo(() => {
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    return {
      isoUtc: d.toISOString(),
      rfc2822: d.toUTCString(),
      unixSec: String(Math.floor(d.getTime() / 1000)),
      unixMs: String(d.getTime()),
      dateOnly: d.toISOString().slice(0, 10),
    };
  }, [input]);

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[240px]">
          <FieldLabel>Date / Timestamp Input</FieldLabel>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px] font-mono-code" style={inputStyle} />
        </div>
        <button type="button" onClick={() => setInput(new Date().toISOString())} className="h-9 px-3 rounded-lg border text-[12px] font-medium cursor-pointer" style={inputStyle}>
          Now
        </button>
      </div>
      {parsed ? (
        <div className="space-y-2">
          {Object.entries({
            'ISO 8601 (UTC)': parsed.isoUtc,
            'Date Only (YYYY-MM-DD)': parsed.dateOnly,
            'RFC 2822': parsed.rfc2822,
            'Unix Seconds': parsed.unixSec,
            'Unix Milliseconds': parsed.unixMs,
          }).map(([label, val]) => (
            <div key={label} className="flex items-center justify-between gap-2 rounded-lg p-2.5 border" style={inputStyle}>
              <div>
                <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{label}</div>
                <div className="text-[13px] font-mono-code">{val}</div>
              </div>
              <CopyButton text={val} />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px]" style={{ color: 'var(--negative)' }}>Invalid date string</p>
      )}
    </PanelCard>
  );
}

// 8. Relative Time
export function RelativeTimeTool(_props: ToolProps) {
  const [target, setTarget] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 3);
    return d.toISOString().slice(0, 16);
  });

  const rel = useMemo(() => {
    const d = new Date(target);
    if (Number.isNaN(d.getTime())) return '—';
    const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const abs = Math.abs(diffSec);
    if (abs < 60) return rtf.format(diffSec, 'second');
    if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
    if (abs < 2592000) return rtf.format(Math.round(diffSec / 86400), 'day');
    if (abs < 31536000) return rtf.format(Math.round(diffSec / 2592000), 'month');
    return rtf.format(Math.round(diffSec / 31536000), 'year');
  }, [target]);

  return (
    <PanelCard className="space-y-4">
      <div><FieldLabel>Target Date &amp; Time</FieldLabel><input type="datetime-local" value={target} onChange={(e) => setTarget(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      <Stat label="Relative Time (from now)" value={rel} accent />
    </PanelCard>
  );
}

// 9. Duration Calculator
export function DurationCalculatorTool(_props: ToolProps) {
  const [val, setVal] = useState(3665);
  const [unit, setUnit] = useState<'ms' | 's' | 'min' | 'hr' | 'day'>('s');

  const msFactor = { ms: 1, s: 1000, min: 60_000, hr: 3_600_000, day: 86_400_000 }[unit];
  const ms = val * msFactor;
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Duration</FieldLabel><input type="number" step="any" value={val} onChange={(e) => setVal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div>
          <FieldLabel>Input Unit</FieldLabel>
          <select value={unit} onChange={(e) => setUnit(e.target.value as 'ms' | 's' | 'min' | 'hr' | 'day')} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            <option value="ms">Milliseconds</option>
            <option value="s">Seconds</option>
            <option value="min">Minutes</option>
            <option value="hr">Hours</option>
            <option value="day">Days</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="HH:MM:SS" value={`${h}h ${m}m ${s}s`} accent />
        <Stat label="Seconds" value={(ms / 1000).toLocaleString(undefined, { maximumFractionDigits: 3 })} />
        <Stat label="Minutes" value={(ms / 60_000).toLocaleString(undefined, { maximumFractionDigits: 3 })} />
        <Stat label="Hours" value={(ms / 3_600_000).toLocaleString(undefined, { maximumFractionDigits: 4 })} />
      </div>
    </PanelCard>
  );
}

// 10. Countdown Timer
export function CountdownTimerTool(_props: ToolProps) {
  const [mins, setMins] = useState(5);
  const [secsLeft, setSecsLeft] = useState(300);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const m = Math.floor(secsLeft / 60);
  const s = secsLeft % 60;

  return (
    <PanelCard className="space-y-5 text-center">
      <div className="text-5xl font-bold font-mono-code tabular-nums py-4" style={{ color: 'var(--accent)' }}>
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <input
          type="number"
          min={1}
          max={999}
          value={mins}
          onChange={(e) => {
            const v = Math.max(1, Number(e.target.value));
            setMins(v);
            if (!running) setSecsLeft(v * 60);
          }}
          className="w-24 h-9 px-3 rounded-lg border text-[13px] text-center"
          style={inputStyle}
        />
        <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>min</span>
        <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          {running ? <Pause size={14} /> : <Play size={14} />}
          <span>{running ? 'Pause' : 'Start'}</span>
        </button>
        <button type="button" onClick={() => { setRunning(false); setSecsLeft(mins * 60); }} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] border cursor-pointer" style={inputStyle}>
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </div>
    </PanelCard>
  );
}
