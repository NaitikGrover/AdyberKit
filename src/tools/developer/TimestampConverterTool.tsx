import { useEffect, useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

function formatRelative(ms: number, nowMs: number): string {
  const diffSec = Math.round((ms - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  const suffix = diffSec >= 0 ? 'from now' : 'ago';
  if (abs < 60) return `${abs}s ${suffix}`;
  if (abs < 3600) return `${Math.floor(abs / 60)}m ${suffix}`;
  if (abs < 86400) return `${Math.floor(abs / 3600)}h ${suffix}`;
  return `${Math.floor(abs / 86400)}d ${suffix}`;
}

export function TimestampConverterTool({ initialText, onStatusChange }: ToolProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [epochInput, setEpochInput] = useState(() => initialText?.trim() || String(Math.floor(Date.now() / 1000)));
  const [isoInput, setIsoInput] = useState(() => new Date().toISOString());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialText) setEpochInput(initialText.trim());
  }, [initialText]);

  const parsedEpoch = useMemo(() => {
    const raw = epochInput.trim();
    if (!raw || !/^-?\d+(\.\d+)?$/.test(raw)) return null;
    const num = Number(raw);
    if (!Number.isFinite(num)) return null;
    // Heuristic: >= 1e12 is milliseconds, otherwise seconds
    const isMs = Math.abs(num) >= 1e12;
    const ms = isMs ? num : num * 1000;
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return null;
    return {
      isMs,
      ms: Math.round(ms),
      sec: Math.floor(ms / 1000),
      iso: date.toISOString(),
      utc: date.toUTCString(),
      local: date.toLocaleString(),
      relative: formatRelative(ms, nowMs),
    };
  }, [epochInput, nowMs]);

  const parsedIso = useMemo(() => {
    const d = new Date(isoInput.trim());
    if (Number.isNaN(d.getTime())) return null;
    return {
      sec: Math.floor(d.getTime() / 1000),
      ms: d.getTime(),
      utc: d.toUTCString(),
      local: d.toLocaleString(),
      relative: formatRelative(d.getTime(), nowMs),
    };
  }, [isoInput, nowMs]);

  useEffect(() => {
    if (parsedEpoch) onStatusChange?.(`Epoch -> ${parsedEpoch.iso}`);
  }, [parsedEpoch, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <Clock size={18} />
          </div>
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Current Unix Epoch
            </div>
            <div className="font-mono-code text-[18px] font-semibold tabular-nums">
              {Math.floor(nowMs / 1000)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CopyButton text={String(Math.floor(nowMs / 1000))} label="Copy Seconds" />
          <CopyButton text={String(nowMs)} label="Copy ms" />
          <button
            type="button"
            onClick={() => {
              const now = Date.now();
              setEpochInput(String(Math.floor(now / 1000)));
              setIsoInput(new Date(now).toISOString());
            }}
            className="h-8 px-3 rounded-lg text-[12px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Use Now
          </button>
        </div>
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="space-y-3">
          <FieldLabel>Unix Timestamp (Seconds or Milliseconds)</FieldLabel>
          <input
            type="text"
            value={epochInput}
            onChange={(e) => setEpochInput(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] tabular-nums focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
          {parsedEpoch ? (
            <div className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Detected Unit</span>
                <span className="font-medium">{parsedEpoch.isMs ? 'Milliseconds' : 'Seconds'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>ISO 8601</span>
                <span className="font-mono-code">{parsedEpoch.iso}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>UTC</span>
                <span className="font-mono-code">{parsedEpoch.utc}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Local</span>
                <span className="font-mono-code">{parsedEpoch.local}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Relative</span>
                <span className="font-medium" style={{ color: 'var(--accent)' }}>{parsedEpoch.relative}</span>
              </div>
            </div>
          ) : (
            <p className="text-[12px]" style={{ color: 'var(--negative)' }}>Enter a valid numeric Unix timestamp.</p>
          )}
        </PanelCard>

        <PanelCard className="space-y-3">
          <FieldLabel>Date / ISO 8601 String</FieldLabel>
          <input
            type="text"
            value={isoInput}
            onChange={(e) => setIsoInput(e.target.value)}
            placeholder="2026-12-05T12:00:00Z"
            className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
          {parsedIso ? (
            <div className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Epoch (Seconds)</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono-code tabular-nums">{parsedIso.sec}</span>
                  <CopyButton text={String(parsedIso.sec)} />
                </div>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Epoch (Milliseconds)</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono-code tabular-nums">{parsedIso.ms}</span>
                  <CopyButton text={String(parsedIso.ms)} />
                </div>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Local</span>
                <span className="font-mono-code">{parsedIso.local}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Relative</span>
                <span className="font-medium" style={{ color: 'var(--accent)' }}>{parsedIso.relative}</span>
              </div>
            </div>
          ) : (
            <p className="text-[12px]" style={{ color: 'var(--negative)' }}>Enter a valid ISO 8601 or date string.</p>
          )}
        </PanelCard>
      </div>
    </div>
  );
}
