import React, { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

// ---------------------------------------------------------------------------
// 1. Spacing Calculator
// ---------------------------------------------------------------------------

export const SpacingCalculatorTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [baseUnit, setBaseUnit] = useState(4);
  const [scaleMode, setScaleMode] = useState<'tailwind' | 'fibonacci' | 'linear'>('tailwind');

  const steps = useMemo(() => {
    if (scaleMode === 'fibonacci') {
      const fib = [1, 2, 3, 5, 8, 13, 21, 34];
      return fib.map((m, i) => ({ token: `space-${i + 1}`, px: m * baseUnit, rem: Number(((m * baseUnit) / 16).toFixed(3)) }));
    }
    if (scaleMode === 'linear') {
      return [1, 2, 3, 4, 5, 6, 8, 10, 12].map((m) => ({
        token: `space-${m}`,
        px: m * baseUnit,
        rem: Number(((m * baseUnit) / 16).toFixed(3)),
      }));
    }
    const mults = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];
    return mults.map((m) => ({
      token: `space-${m}`,
      px: m * baseUnit,
      rem: Number(((m * baseUnit) / 16).toFixed(3)),
    }));
  }, [baseUnit, scaleMode]);

  const cssVars = useMemo(
    () => `:root {\n${steps.map((s) => `  --${s.token}: ${s.rem}rem; /* ${s.px}px */`).join('\n')}\n}`,
    [steps],
  );

  useEffect(() => {
    onStatusChange?.(`Base ${baseUnit}px · ${scaleMode}`);
  }, [baseUnit, scaleMode, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="flex flex-wrap items-center gap-4">
        <div>
          <FieldLabel>Base Unit (px)</FieldLabel>
          <select
            value={baseUnit}
            onChange={(e) => setBaseUnit(Number(e.target.value))}
            className="h-9 px-3 rounded-lg border text-[13px] outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <option value={4}>4px (Standard)</option>
            <option value={8}>8px (8pt Grid)</option>
            <option value={2}>2px (Fine)</option>
          </select>
        </div>
        <div>
          <FieldLabel>Progression</FieldLabel>
          <select
            value={scaleMode}
            onChange={(e) => setScaleMode(e.target.value as typeof scaleMode)}
            className="h-9 px-3 rounded-lg border text-[13px] outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <option value="tailwind">UI Multipliers</option>
            <option value="fibonacci">Fibonacci</option>
            <option value="linear">Linear</option>
          </select>
        </div>
      </PanelCard>

      <PanelCard padding="p-4" className="space-y-2.5">
        {steps.map((s) => (
          <div key={s.token} className="flex items-center gap-4">
            <span className="w-24 font-mono-code text-[12px] shrink-0" style={{ color: 'var(--text-secondary)' }}>
              {s.token}
            </span>
            <span className="w-24 font-mono-code text-[12px] tabular-nums shrink-0" style={{ color: 'var(--text-primary)' }}>
              {s.px}px ({s.rem}rem)
            </span>
            <div className="flex-1">
              <div className="h-3 rounded-sm" style={{ width: `${Math.min(100, (s.px / 140) * 100)}%`, backgroundColor: 'var(--accent)' }} />
            </div>
          </div>
        ))}
      </PanelCard>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>CSS Variables</FieldLabel>
          <CopyButton text={cssVars} label="Copy CSS" />
        </div>
        <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {cssVars}
        </pre>
      </PanelCard>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Viewport Calculator
// ---------------------------------------------------------------------------

const DEVICE_PRESETS = [
  { name: 'Mobile (390×844)', w: 390, h: 844 },
  { name: 'Tablet (768×1024)', w: 768, h: 1024 },
  { name: 'Laptop (1280×800)', w: 1280, h: 800 },
  { name: 'Desktop (1920×1080)', w: 1920, h: 1080 },
];

export const ViewportCalculatorTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [vwWidth, setVwWidth] = useState(1440);
  const [vhHeight, setVhHeight] = useState(900);
  const [pxVal, setPxVal] = useState(24);

  const metrics = useMemo(() => {
    const vmin = Math.min(vwWidth, vhHeight);
    const vmax = Math.max(vwWidth, vhHeight);
    return {
      vw: ((pxVal / Math.max(1, vwWidth)) * 100).toFixed(3),
      vh: ((pxVal / Math.max(1, vhHeight)) * 100).toFixed(3),
      vmin: ((pxVal / Math.max(1, vmin)) * 100).toFixed(3),
      vmax: ((pxVal / Math.max(1, vmax)) * 100).toFixed(3),
    };
  }, [vwWidth, vhHeight, pxVal]);

  useEffect(() => {
    onStatusChange?.(`${pxVal}px = ${metrics.vw}vw @ ${vwWidth}×${vhHeight}`);
  }, [pxVal, metrics.vw, vwWidth, vhHeight, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {DEVICE_PRESETS.map((d) => (
            <button
              key={d.name}
              type="button"
              onClick={() => {
                setVwWidth(d.w);
                setVhHeight(d.h);
              }}
              className="h-7 px-2.5 rounded-md border text-[12px] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {d.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel>Viewport Width (px)</FieldLabel>
            <input type="number" value={vwWidth} onChange={(e) => setVwWidth(Math.max(1, Number(e.target.value) || 1))} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Viewport Height (px)</FieldLabel>
            <input type="number" value={vhHeight} onChange={(e) => setVhHeight(Math.max(1, Number(e.target.value) || 1))} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Target Pixels (px)</FieldLabel>
            <input type="number" value={pxVal} onChange={(e) => setPxVal(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
        </div>
      </PanelCard>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { unit: 'vw', val: `${metrics.vw}vw` },
          { unit: 'vh', val: `${metrics.vh}vh` },
          { unit: 'vmin', val: `${metrics.vmin}vmin` },
          { unit: 'vmax', val: `${metrics.vmax}vmax` },
        ].map((item) => (
          <PanelCard key={item.unit} padding="p-4" className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{item.unit}</div>
              <div className="text-[18px] font-semibold font-mono-code mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {item.val}
              </div>
            </div>
            <CopyButton text={item.val} className="!h-7 !px-2 !text-[11px]" />
          </PanelCard>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Grid Calculator
// ---------------------------------------------------------------------------

export const GridCalculatorTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [containerWidth, setContainerWidth] = useState(1200);
  const [columns, setColumns] = useState(12);
  const [gutter, setGutter] = useState(24);
  const [margin, setMargin] = useState(32);

  const calc = useMemo(() => {
    const usable = Math.max(0, containerWidth - margin * 2);
    const totalGutters = Math.max(0, columns - 1) * gutter;
    const colWidth = columns > 0 ? Math.max(0, (usable - totalGutters) / columns) : 0;
    return {
      usable,
      colWidth: Number(colWidth.toFixed(2)),
    };
  }, [containerWidth, columns, gutter, margin]);

  const cssSnippet = `.grid-container {\n  max-width: ${containerWidth}px;\n  margin-inline: auto;\n  padding-inline: ${margin}px;\n  display: grid;\n  grid-template-columns: repeat(${columns}, minmax(0, 1fr));\n  gap: ${gutter}px;\n}`;

  useEffect(() => {
    onStatusChange?.(`${columns} cols · ${calc.colWidth}px each`);
  }, [columns, calc.colWidth, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Container (px)', val: containerWidth, set: setContainerWidth },
          { label: 'Columns', val: columns, set: (v: number) => setColumns(Math.min(24, Math.max(1, v))) },
          { label: 'Gutter (px)', val: gutter, set: setGutter },
          { label: 'Side Margin (px)', val: margin, set: setMargin },
        ].map((f) => (
          <div key={f.label}>
            <FieldLabel>{f.label}</FieldLabel>
            <input type="number" value={f.val} onChange={(e) => f.set(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
        ))}
      </PanelCard>

      <PanelCard padding="p-4" className="space-y-3">
        <div className="flex flex-wrap gap-4 text-[13px]">
          <span style={{ color: 'var(--text-secondary)' }}>
            Column Width: <strong className="font-mono-code" style={{ color: 'var(--text-primary)' }}>{calc.colWidth}px</strong>
          </span>
          <span style={{ color: 'var(--text-secondary)' }}>
            Usable Width: <strong className="font-mono-code" style={{ color: 'var(--text-primary)' }}>{calc.usable}px</strong>
          </span>
        </div>
        <div
          className="h-24 rounded-lg border p-2 flex items-stretch overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-raised)',
            borderColor: 'var(--border-hairline)',
            gap: `${Math.min(16, Math.max(2, Math.round(gutter / 3)))}px`,
          }}
        >
          {Array.from({ length: columns }).map((_, idx) => (
            <div
              key={idx}
              className="flex-1 rounded flex items-center justify-center text-[10px] font-mono-code font-semibold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              {idx + 1}
            </div>
          ))}
        </div>
      </PanelCard>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>CSS Grid Snippet</FieldLabel>
          <CopyButton text={cssSnippet} label="Copy CSS" />
        </div>
        <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {cssSnippet}
        </pre>
      </PanelCard>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Golden Ratio Calculator
// ---------------------------------------------------------------------------

const PHI = 1.61803398875;

export const GoldenRatioTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [total, setTotal] = useState(1000);

  const major = useMemo(() => Number((total / PHI).toFixed(2)), [total]);
  const minor = useMemo(() => Number((total - major).toFixed(2)), [total, major]);

  useEffect(() => {
    onStatusChange?.(`${major} : ${minor} (φ = 1.618)`);
  }, [major, minor, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <FieldLabel>Total Dimension (px / rem / %)</FieldLabel>
          <input
            type="number"
            value={total}
            onChange={(e) => setTotal(Math.max(1, Number(e.target.value) || 1))}
            className="w-full h-10 px-3 rounded-lg border font-mono-code text-[14px] outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div className="p-3 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Major Section (61.8%)</div>
          <div className="text-[18px] font-semibold font-mono-code" style={{ color: 'var(--text-primary)' }}>{major}</div>
        </div>
        <div className="p-3 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Minor Section (38.2%)</div>
          <div className="text-[18px] font-semibold font-mono-code" style={{ color: 'var(--text-primary)' }}>{minor}</div>
        </div>
      </PanelCard>

      <PanelCard padding="p-4" className="space-y-2">
        <FieldLabel>Visual Proportion (φ = 1.618034)</FieldLabel>
        <div className="h-24 rounded-lg overflow-hidden flex border" style={{ borderColor: 'var(--border-hairline)' }}>
          <div
            className="flex items-center justify-center font-mono-code text-[13px] font-semibold"
            style={{ width: '61.8034%', backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Major · {major}
          </div>
          <div
            className="flex items-center justify-center font-mono-code text-[13px] font-semibold"
            style={{ width: '38.1966%', backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            Minor · {minor}
          </div>
        </div>
      </PanelCard>
    </div>
  );
};
