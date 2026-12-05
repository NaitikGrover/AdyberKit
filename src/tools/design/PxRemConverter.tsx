import React, { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const SCALE_RATIOS = [
  { label: '1.125 — Major Second', value: 1.125 },
  { label: '1.200 — Minor Third', value: 1.2 },
  { label: '1.250 — Major Third', value: 1.25 },
  { label: '1.333 — Perfect Fourth', value: 1.333 },
  { label: '1.414 — Augmented Fourth', value: 1.414 },
  { label: '1.500 — Perfect Fifth', value: 1.5 },
];

const QUICK_PX = [4, 8, 12, 14, 16, 20, 24, 32, 48, 64];

export const PxRemConverter: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [basePx, setBasePx] = useState(16);
  const [pxInput, setPxInput] = useState('24');
  const [remInput, setRemInput] = useState('1.5');
  const [scaleRatio, setScaleRatio] = useState(1.25);

  const [minFontPx, setMinFontPx] = useState(16);
  const [maxFontPx, setMaxFontPx] = useState(32);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1280);

  const safeBase = basePx > 0 ? basePx : 16;

  const handlePxChange = (val: string) => {
    setPxInput(val);
    const num = parseFloat(val);
    if (!Number.isNaN(num)) {
      setRemInput(parseFloat((num / safeBase).toFixed(4)).toString());
    }
  };

  const handleRemChange = (val: string) => {
    setRemInput(val);
    const num = parseFloat(val);
    if (!Number.isNaN(num)) {
      setPxInput(parseFloat((num * safeBase).toFixed(2)).toString());
    }
  };

  const typeScale = useMemo(() => {
    const steps = [
      { name: 'xs', exp: -2 },
      { name: 'sm', exp: -1 },
      { name: 'base', exp: 0 },
      { name: 'lg', exp: 1 },
      { name: 'xl', exp: 2 },
      { name: '2xl', exp: 3 },
      { name: '3xl', exp: 4 },
      { name: '4xl', exp: 5 },
    ];
    return steps.map((s) => {
      const px = safeBase * Math.pow(scaleRatio, s.exp);
      const rem = px / safeBase;
      return {
        name: s.name,
        px: Number(px.toFixed(2)),
        rem: Number(rem.toFixed(3)),
      };
    });
  }, [safeBase, scaleRatio]);

  const clampCss = useMemo(() => {
    const vwRange = maxVw - minVw;
    if (vwRange <= 0) return 'clamp(1rem, 1rem, 2rem)';
    const minRem = minFontPx / safeBase;
    const maxRem = maxFontPx / safeBase;
    const slope = ((maxFontPx - minFontPx) / vwRange) * 100;
    const yAxisIntersection = (-minVw * ((maxFontPx - minFontPx) / vwRange) + minFontPx) / safeBase;
    const sign = yAxisIntersection >= 0 ? '+' : '-';
    const preferred = `${slope.toFixed(3)}vw ${sign} ${Math.abs(yAxisIntersection).toFixed(4)}rem`;
    return `clamp(${minRem.toFixed(3)}rem, ${preferred}, ${maxRem.toFixed(3)}rem)`;
  }, [minFontPx, maxFontPx, minVw, maxVw, safeBase]);

  useEffect(() => {
    onStatusChange?.(`Base ${safeBase}px · Ratio ${scaleRatio}`);
  }, [safeBase, scaleRatio, onStatusChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard padding="p-4" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              PX ↔ REM Converter
            </h3>
            <div className="flex items-center gap-2 text-[12px]">
              <span style={{ color: 'var(--text-muted)' }}>Base:</span>
              <input
                type="number"
                min={8}
                max={32}
                value={basePx}
                onChange={(e) => {
                  const next = Math.max(1, Number(e.target.value) || 16);
                  setBasePx(next);
                  const pxNum = parseFloat(pxInput);
                  if (!Number.isNaN(pxNum)) {
                    setRemInput(parseFloat((pxNum / next).toFixed(4)).toString());
                  }
                }}
                className="w-16 h-7 px-2 rounded-md border font-mono-code text-[12px] tabular-nums outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
              <span style={{ color: 'var(--text-muted)' }}>px</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Pixels (px)</FieldLabel>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={pxInput}
                  onChange={(e) => handlePxChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border font-mono-code text-[14px] tabular-nums outline-none"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <CopyButton text={`${pxInput}px`} label="" />
              </div>
            </div>

            <div>
              <FieldLabel>REM (rem)</FieldLabel>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.0625"
                  value={remInput}
                  onChange={(e) => handleRemChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border font-mono-code text-[14px] tabular-nums outline-none"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <CopyButton text={`${remInput}rem`} label="" />
              </div>
            </div>
          </div>

          <div>
            <FieldLabel>Quick Reference</FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PX.map((px) => (
                <button
                  key={px}
                  type="button"
                  onClick={() => handlePxChange(String(px))}
                  className="px-2.5 py-1 rounded-md border font-mono-code text-[11px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {px}px = {parseFloat((px / safeBase).toFixed(3))}rem
                </button>
              ))}
            </div>
          </div>
        </PanelCard>

        <PanelCard padding="p-4" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              CSS clamp() Fluid Generator
            </h3>
            <CopyButton text={`font-size: ${clampCss};`} label="Copy CSS" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <FieldLabel>Min Size (px)</FieldLabel>
              <input
                type="number"
                value={minFontPx}
                onChange={(e) => setMinFontPx(Number(e.target.value) || 0)}
                className="w-full h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div>
              <FieldLabel>Max Size (px)</FieldLabel>
              <input
                type="number"
                value={maxFontPx}
                onChange={(e) => setMaxFontPx(Number(e.target.value) || 0)}
                className="w-full h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div>
              <FieldLabel>Min VW (px)</FieldLabel>
              <input
                type="number"
                value={minVw}
                onChange={(e) => setMinVw(Number(e.target.value) || 0)}
                className="w-full h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div>
              <FieldLabel>Max VW (px)</FieldLabel>
              <input
                type="number"
                value={maxVw}
                onChange={(e) => setMaxVw(Number(e.target.value) || 0)}
                className="w-full h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          <pre
            className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto m-0"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {`font-size: ${clampCss};`}
          </pre>
        </PanelCard>
      </div>

      <PanelCard padding="p-4" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Modular Type Scale Preview
          </h3>
          <select
            value={scaleRatio}
            onChange={(e) => setScaleRatio(Number(e.target.value))}
            className="h-8 px-3 rounded-lg border text-[12px] outline-none"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {SCALE_RATIOS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {typeScale
            .slice()
            .reverse()
            .map((step) => (
              <div
                key={step.name}
                className="py-2.5 flex items-baseline justify-between gap-4 overflow-hidden"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3 shrink-0 w-40">
                  <span className="font-mono-code text-[12px] font-semibold w-10" style={{ color: 'var(--accent)' }}>
                    {step.name}
                  </span>
                  <span className="font-mono-code text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {step.px}px / {step.rem}rem
                  </span>
                </div>
                <div
                  className="flex-1 truncate font-semibold"
                  style={{ fontSize: `${Math.min(step.px, 56)}px`, lineHeight: 1.2, color: 'var(--text-primary)' }}
                >
                  Typography Scale
                </div>
              </div>
            ))}
        </div>
      </PanelCard>
    </div>
  );
};
