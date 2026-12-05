import React, { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { hexToRgb } from './colorUtils';

interface ShadowState {
  x: number;
  y: number;
  blur: number;
  spread: number;
  opacity: number;
  color: string;
  inset: boolean;
}

interface GlassState {
  blur: number;
  bgOpacity: number;
  borderOpacity: number;
  radius: number;
  tint: string;
}

export function createShadowTool(defaultMode: 'shadow' | 'glass'): React.FC<ToolProps> {
  const Tool: React.FC<ToolProps> = ({ onStatusChange }) => {
    const [mode, setMode] = useState<'shadow' | 'glass'>(defaultMode);
  const [shadow, setShadow] = useState<ShadowState>({
    x: 0,
    y: 12,
    blur: 32,
    spread: -4,
    opacity: 0.18,
    color: '#0F172A',
    inset: false,
  });

  const [glass, setGlass] = useState<GlassState>({
    blur: 16,
    bgOpacity: 0.22,
    borderOpacity: 0.35,
    radius: 16,
    tint: '#FFFFFF',
  });

  const boxShadowCss = useMemo(() => {
    const rgb = hexToRgb(shadow.color) ?? { r: 15, g: 23, b: 42 };
    const rgba = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${shadow.opacity.toFixed(2)})`;
    return `${shadow.inset ? 'inset ' : ''}${shadow.x}px ${shadow.y}px ${shadow.blur}px ${shadow.spread}px ${rgba}`;
  }, [shadow]);

  const glassStyle = useMemo(() => {
    const rgb = hexToRgb(glass.tint) ?? { r: 255, g: 255, b: 255 };
    return {
      background: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${glass.bgOpacity.toFixed(2)})`,
      backdropFilter: `blur(${glass.blur}px)`,
      border: `1px solid rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${glass.borderOpacity.toFixed(2)})`,
      borderRadius: `${glass.radius}px`,
    };
  }, [glass]);

  const cssOutput = useMemo(() => {
    if (mode === 'shadow') {
      return `box-shadow: ${boxShadowCss};`;
    }
    return [
      `background: ${glassStyle.background};`,
      `backdrop-filter: ${glassStyle.backdropFilter};`,
      `-webkit-backdrop-filter: ${glassStyle.backdropFilter};`,
      `border: ${glassStyle.border};`,
      `border-radius: ${glassStyle.borderRadius};`,
    ].join('\n');
  }, [mode, boxShadowCss, glassStyle]);

  useEffect(() => {
    onStatusChange?.(mode === 'shadow' ? 'Box Shadow' : 'Glassmorphism');
  }, [mode, onStatusChange]);

  const shadowPresets: { name: string; state: ShadowState }[] = [
    { name: 'Soft', state: { x: 0, y: 4, blur: 16, spread: 0, opacity: 0.08, color: '#000000', inset: false } },
    { name: 'Elevated', state: { x: 0, y: 16, blur: 40, spread: -8, opacity: 0.2, color: '#0F172A', inset: false } },
    { name: 'Hard Offset', state: { x: 6, y: 6, blur: 0, spread: 0, opacity: 0.9, color: '#18181B', inset: false } },
    { name: 'Inner Glow', state: { x: 0, y: 2, blur: 12, spread: 0, opacity: 0.25, color: '#2563EB', inset: true } },
  ];

  const glassPresets: { name: string; state: GlassState }[] = [
    { name: 'Frosted Light', state: { blur: 16, bgOpacity: 0.22, borderOpacity: 0.35, radius: 16, tint: '#FFFFFF' } },
    { name: 'Subtle Mist', state: { blur: 8, bgOpacity: 0.12, borderOpacity: 0.2, radius: 12, tint: '#FFFFFF' } },
    { name: 'Smoked Dark', state: { blur: 20, bgOpacity: 0.45, borderOpacity: 0.18, radius: 18, tint: '#0F172A' } },
  ];

  return (
    <div className="space-y-4">
      <div
        className="inline-flex rounded-lg p-1 border"
        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
      >
        {(
          [
            { id: 'shadow', label: 'Box Shadow' },
            { id: 'glass', label: 'Glassmorphism' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className="h-8 px-3.5 rounded-md text-[13px] font-medium cursor-pointer transition-colors"
            style={
              mode === tab.id
                ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <PanelCard padding="p-4" className="space-y-3.5">
          {mode === 'shadow' ? (
            <>
              {(
                [
                  { key: 'x', label: 'Offset X', min: -60, max: 60, unit: 'px' },
                  { key: 'y', label: 'Offset Y', min: -60, max: 60, unit: 'px' },
                  { key: 'blur', label: 'Blur Radius', min: 0, max: 120, unit: 'px' },
                  { key: 'spread', label: 'Spread', min: -40, max: 40, unit: 'px' },
                ] as const
              ).map(({ key, label, min, max, unit }) => (
                <div key={key}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                    <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
                      {shadow[key]}
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={shadow[key]}
                    onChange={(e) => setShadow((s) => ({ ...s, [key]: Number(e.target.value) }))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
              ))}

              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>Opacity</span>
                  <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {Math.round(shadow.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={shadow.opacity}
                  onChange={(e) => setShadow((s) => ({ ...s, opacity: Number(e.target.value) }))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={shadow.color}
                    onChange={(e) => setShadow((s) => ({ ...s, color: e.target.value.toUpperCase() }))}
                    className="w-8 h-8 rounded border cursor-pointer bg-transparent p-0.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                  <span className="font-mono-code text-[12px]" style={{ color: 'var(--text-primary)' }}>
                    {shadow.color}
                  </span>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={shadow.inset}
                    onChange={(e) => setShadow((s) => ({ ...s, inset: e.target.checked }))}
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>Inset</span>
                </label>
              </div>

              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                <FieldLabel>Presets</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  {shadowPresets.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setShadow(p.state)}
                      className="h-7 px-2.5 rounded-md border text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>Backdrop Blur</span>
                  <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {glass.blur}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={glass.blur}
                  onChange={(e) => setGlass((g) => ({ ...g, blur: Number(e.target.value) }))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>Background Opacity</span>
                  <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {Math.round(glass.bgOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.85}
                  step={0.01}
                  value={glass.bgOpacity}
                  onChange={(e) => setGlass((g) => ({ ...g, bgOpacity: Number(e.target.value) }))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>Border Opacity</span>
                  <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {Math.round(glass.borderOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={glass.borderOpacity}
                  onChange={(e) => setGlass((g) => ({ ...g, borderOpacity: Number(e.target.value) }))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>Border Radius</span>
                  <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {glass.radius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={36}
                  value={glass.radius}
                  onChange={(e) => setGlass((g) => ({ ...g, radius: Number(e.target.value) }))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={glass.tint}
                  onChange={(e) => setGlass((g) => ({ ...g, tint: e.target.value.toUpperCase() }))}
                  className="w-8 h-8 rounded border cursor-pointer bg-transparent p-0.5"
                  style={{ borderColor: 'var(--border-hairline)' }}
                />
                <span className="font-mono-code text-[12px]" style={{ color: 'var(--text-primary)' }}>
                  Tint {glass.tint}
                </span>
              </div>

              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                <FieldLabel>Presets</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  {glassPresets.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setGlass(p.state)}
                      className="h-7 px-2.5 rounded-md border text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </PanelCard>

        <div className="lg:col-span-2 space-y-4">
          <PanelCard padding="p-0" className="overflow-hidden">
            {mode === 'shadow' ? (
              <div
                className="min-h-[320px] flex items-center justify-center p-10"
                style={{ backgroundColor: 'var(--bg-raised)' }}
              >
                <div
                  className="w-56 h-36 rounded-2xl border flex flex-col items-center justify-center p-4 text-center"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    boxShadow: boxShadowCss,
                  }}
                >
                  <div className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Shadow Preview
                  </div>
                  <div className="text-[12px] mt-1" style={{ color: 'var(--text-muted)' }}>
                    {shadow.inset ? 'Inset shadow' : 'Drop shadow'}
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="min-h-[320px] flex items-center justify-center p-10 relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 50%, #EC4899 100%)',
                }}
              >
                <div
                  className="w-72 p-6 text-white shadow-lg"
                  style={glassStyle}
                >
                  <div className="text-[15px] font-semibold">Glassmorphism Card</div>
                  <p className="text-[12px] mt-1.5 opacity-90 leading-relaxed">
                    Frosted translucency using backdrop-filter blur and subtle border highlights.
                  </p>
                </div>
              </div>
            )}
          </PanelCard>

          <PanelCard padding="p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Generated CSS
              </span>
              <CopyButton text={cssOutput} label="Copy CSS" />
            </div>
            <pre
              className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto m-0"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {cssOutput}
            </pre>
          </PanelCard>
        </div>
      </div>
    </div>
  );
  };
  return Tool;
}

export const ShadowGenerator = createShadowTool('shadow');
export const GlassmorphismGenerator = createShadowTool('glass');
