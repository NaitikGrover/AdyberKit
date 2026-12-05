import React, { useEffect, useMemo, useState } from 'react';
import { Palette } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import {
  clamp,
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  mixRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  type RGB,
} from './colorUtils';

const PRESET_SWATCHES = [
  '#2563EB', '#7C3AED', '#DB2777', '#DC2626', '#EA580C',
  '#D97706', '#16A34A', '#0D9488', '#0284C7', '#18181B',
];

export const ColorPicker: React.FC<ToolProps> = ({ initialText, onStatusChange }) => {
  const [rgb, setRgb] = useState<RGB>(() => {
    const parsed = initialText ? hexToRgb(initialText) : null;
    return parsed ?? { r: 37, g: 99, b: 235 };
  });
  const [hexDraft, setHexDraft] = useState<string>(() => rgbToHex(rgb));

  const hex = useMemo(() => rgbToHex(rgb), [rgb]);
  const hsl = useMemo(() => rgbToHsl(rgb), [rgb]);
  const hsv = useMemo(() => rgbToHsv(rgb), [rgb]);

  useEffect(() => {
    setHexDraft(hex);
  }, [hex]);

  useEffect(() => {
    if (!initialText) return;
    const parsed = hexToRgb(initialText);
    if (parsed) setRgb(parsed);
  }, [initialText]);

  useEffect(() => {
    onStatusChange?.(`${hex} · rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`);
  }, [hex, rgb, onStatusChange]);

  const handleHexChange = (value: string) => {
    setHexDraft(value);
    const parsed = hexToRgb(value);
    if (parsed) setRgb(parsed);
  };

  const formattedStrings = useMemo(
    () => [
      { label: 'HEX', value: hex },
      { label: 'RGB', value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
      { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
      { label: 'HSV', value: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)` },
    ],
    [hex, rgb, hsl, hsv],
  );

  const ramp = useMemo(() => {
    const white: RGB = { r: 255, g: 255, b: 255 };
    const black: RGB = { r: 0, g: 0, b: 0 };
    const tints = [0.85, 0.7, 0.5, 0.3, 0.15].map((w, i) => ({
      label: `${(i + 1) * 100}`,
      hex: rgbToHex(mixRgb(rgb, white, w)),
    }));
    const base = { label: 'Base', hex };
    const shades = [0.15, 0.3, 0.5, 0.7, 0.85].map((w, i) => ({
      label: `${(i + 6) * 100}`,
      hex: rgbToHex(mixRgb(rgb, black, w)),
    }));
    return [...tints, base, ...shades];
  }, [rgb, hex]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <PanelCard padding="p-4" className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <Palette size={15} />
              <span>Color Swatch</span>
            </span>
            <input
              type="color"
              value={hex}
              onChange={(e) => {
                const parsed = hexToRgb(e.target.value);
                if (parsed) setRgb(parsed);
              }}
              className="w-9 h-9 rounded-lg border cursor-pointer bg-transparent p-0.5"
              style={{ borderColor: 'var(--border-hairline)' }}
              aria-label="Pick color"
            />
          </div>

          <div
            className="w-full h-36 rounded-xl border transition-colors flex items-end justify-between p-3"
            style={{ backgroundColor: hex, borderColor: 'var(--border-hairline)' }}
          >
            <span
              className="font-mono-code text-[13px] font-semibold px-2.5 py-1 rounded-md"
              style={{
                backgroundColor: 'rgba(0,0,0,0.45)',
                color: '#ffffff',
                backdropFilter: 'blur(4px)',
              }}
            >
              {hex}
            </span>
          </div>

          <div>
            <FieldLabel>Presets</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {PRESET_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    const parsed = hexToRgb(swatch);
                    if (parsed) setRgb(parsed);
                  }}
                  className="w-7 h-7 rounded-lg border cursor-pointer transition-transform hover:scale-110"
                  style={{
                    backgroundColor: swatch,
                    borderColor: normalizeHex(swatch) === hex ? 'var(--text-primary)' : 'var(--border-hairline)',
                  }}
                  title={swatch}
                />
              ))}
            </div>
          </div>
        </PanelCard>

        <PanelCard padding="p-4" className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>HEX</FieldLabel>
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => handleHexChange(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <FieldLabel>RGB (0–255)</FieldLabel>
              <div className="grid grid-cols-3 gap-2">
                {(['r', 'g', 'b'] as const).map((ch) => (
                  <input
                    key={ch}
                    type="number"
                    min={0}
                    max={255}
                    value={rgb[ch]}
                    onChange={(e) =>
                      setRgb((prev) => ({ ...prev, [ch]: clamp(Number(e.target.value) || 0, 0, 255) }))
                    }
                    className="h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                    aria-label={`RGB ${ch.toUpperCase()}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <FieldLabel>HSL (H 0–360, S/L 0–100%)</FieldLabel>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'h', max: 360 },
                    { key: 's', max: 100 },
                    { key: 'l', max: 100 },
                  ] as const
                ).map(({ key, max }) => (
                  <input
                    key={key}
                    type="number"
                    min={0}
                    max={max}
                    value={hsl[key]}
                    onChange={(e) => {
                      const next = { ...hsl, [key]: clamp(Number(e.target.value) || 0, 0, max) };
                      setRgb(hslToRgb(next));
                    }}
                    className="h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                    aria-label={`HSL ${key.toUpperCase()}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <FieldLabel>HSV (H 0–360, S/V 0–100%)</FieldLabel>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'h', max: 360 },
                    { key: 's', max: 100 },
                    { key: 'v', max: 100 },
                  ] as const
                ).map(({ key, max }) => (
                  <input
                    key={key}
                    type="number"
                    min={0}
                    max={max}
                    value={hsv[key]}
                    onChange={(e) => {
                      const next = { ...hsv, [key]: clamp(Number(e.target.value) || 0, 0, max) };
                      setRgb(hsvToRgb(next));
                    }}
                    className="h-9 px-2.5 rounded-lg border font-mono-code text-[13px] tabular-nums outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                    aria-label={`HSV ${key.toUpperCase()}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
            <FieldLabel>Copy Formatted Values</FieldLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {formattedStrings.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      {item.label}
                    </div>
                    <div className="font-mono-code text-[13px] truncate" style={{ color: 'var(--text-primary)' }}>
                      {item.value}
                    </div>
                  </div>
                  <CopyButton text={item.value} />
                </div>
              ))}
            </div>
          </div>
        </PanelCard>
      </div>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Tint & Shade Ramp
          </span>
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            Click any swatch to select
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 gap-2">
          {ramp.map((stop) => (
            <button
              key={stop.label}
              type="button"
              onClick={() => {
                const parsed = hexToRgb(stop.hex);
                if (parsed) setRgb(parsed);
              }}
              className="group text-left rounded-lg overflow-hidden border cursor-pointer transition-transform hover:-translate-y-0.5"
              style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}
            >
              <div className="h-12 w-full" style={{ backgroundColor: stop.hex }} />
              <div className="p-1.5">
                <div className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  {stop.label}
                </div>
                <div className="font-mono-code text-[11px] truncate" style={{ color: 'var(--text-primary)' }}>
                  {stop.hex}
                </div>
              </div>
            </button>
          ))}
        </div>
      </PanelCard>
    </div>
  );
};
