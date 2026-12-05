import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Shuffle, Unlock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { hexToRgb, hslToRgb, rgbToHex, rgbToHsl } from './colorUtils';

type HarmonyMode =
  | 'analogous'
  | 'complementary'
  | 'split-complementary'
  | 'triadic'
  | 'tetradic'
  | 'monochromatic';

const HARMONY_OPTIONS: { id: HarmonyMode; label: string }[] = [
  { id: 'analogous', label: 'Analogous' },
  { id: 'complementary', label: 'Complementary' },
  { id: 'split-complementary', label: 'Split-Complementary' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'tetradic', label: 'Tetradic' },
  { id: 'monochromatic', label: 'Monochromatic' },
];

function wrapHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

function generateHarmonyColors(baseHex: string, mode: HarmonyMode): string[] {
  const rgb = hexToRgb(baseHex) ?? { r: 37, g: 99, b: 235 };
  const { h, s, l } = rgbToHsl(rgb);

  const make = (nh: number, ns = s, nl = l) =>
    rgbToHex(
      hslToRgb({
        h: wrapHue(nh),
        s: Math.min(100, Math.max(8, ns)),
        l: Math.min(92, Math.max(12, nl)),
      }),
    );

  switch (mode) {
    case 'complementary':
      return [make(h, s, Math.max(18, l - 14)), baseHex.toUpperCase(), make(h, s, Math.min(88, l + 16)), make(h + 180), make(h + 180, s, Math.min(88, l + 16))];
    case 'analogous':
      return [make(h - 40), make(h - 20), baseHex.toUpperCase(), make(h + 20), make(h + 40)];
    case 'split-complementary':
      return [make(h, s, Math.min(88, l + 14)), baseHex.toUpperCase(), make(h + 150), make(h + 210), make(h + 180, Math.max(10, s - 25), l)];
    case 'triadic':
      return [baseHex.toUpperCase(), make(h + 120), make(h + 240), make(h + 120, s, Math.min(88, l + 18)), make(h + 240, s, Math.max(18, l - 15))];
    case 'tetradic':
      return [baseHex.toUpperCase(), make(h + 90), make(h + 180), make(h + 270), make(h, Math.max(10, s - 30), Math.min(90, l + 24))];
    case 'monochromatic':
      return [make(h, s, 18), make(h, s, 34), baseHex.toUpperCase(), make(h, Math.max(15, s - 10), 68), make(h, Math.max(12, s - 15), 86)];
  }
}

export const PaletteGenerator: React.FC<ToolProps> = ({ initialText, onStatusChange }) => {
  const [baseColor, setBaseColor] = useState('#2563EB');
  const [mode, setMode] = useState<HarmonyMode>('analogous');
  const [locked, setLocked] = useState<boolean[]>([false, false, false, false, false]);
  const [swatches, setSwatches] = useState<string[]>(() => generateHarmonyColors('#2563EB', 'analogous'));
  const [exportFormat, setExportFormat] = useState<'css' | 'json' | 'tailwind'>('css');

  useEffect(() => {
    if (initialText && hexToRgb(initialText)) {
      const next = initialText.trim().toUpperCase();
      setBaseColor(next.startsWith('#') ? next : `#${next}`);
    }
  }, [initialText]);

  const regenerate = (nextBase: string, nextMode: HarmonyMode) => {
    const generated = generateHarmonyColors(nextBase, nextMode);
    setSwatches((prev) => prev.map((old, idx) => (locked[idx] ? old : generated[idx])));
  };

  const handleRandomize = () => {
    const rand = `#${Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')
      .toUpperCase()}`;
    setBaseColor(rand);
    regenerate(rand, mode);
  };

  useEffect(() => {
    onStatusChange?.(`${mode} · ${swatches.join(' ')}`);
  }, [mode, swatches, onStatusChange]);

  const exportCode = useMemo(() => {
    if (exportFormat === 'json') {
      return JSON.stringify(swatches, null, 2);
    }
    if (exportFormat === 'tailwind') {
      const entries = swatches.map((c, i) => `        ${(i + 1) * 100}: '${c}',`).join('\n');
      return `colors: {\n  brand: {\n${entries}\n  },\n}`;
    }
    return `:root {\n${swatches.map((c, i) => `  --color-${i + 1}: ${c};`).join('\n')}\n}`;
  }, [swatches, exportFormat]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={baseColor}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase();
                  setBaseColor(next);
                  regenerate(next, mode);
                }}
                className="w-9 h-9 rounded-lg border cursor-pointer bg-transparent p-0.5"
                style={{ borderColor: 'var(--border-hairline)' }}
              />
              <span className="font-mono-code text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                {baseColor}
              </span>
            </div>

            <select
              value={mode}
              onChange={(e) => {
                const nextMode = e.target.value as HarmonyMode;
                setMode(nextMode);
                regenerate(baseColor, nextMode);
              }}
              className="h-9 px-3 rounded-lg border text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {HARMONY_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Shuffle size={14} />
            <span>Randomize</span>
          </button>
        </div>
      </PanelCard>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {swatches.map((hex, idx) => (
          <PanelCard key={idx} padding="p-0" className="overflow-hidden flex flex-col">
            <div className="h-36 w-full relative flex items-start justify-end p-2" style={{ backgroundColor: hex }}>
              <button
                type="button"
                onClick={() => setLocked((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                className="w-7 h-7 rounded-md flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'rgba(0,0,0,0.4)', color: '#ffffff' }}
                title={locked[idx] ? 'Unlock swatch' : 'Lock swatch'}
              >
                {locked[idx] ? <Lock size={13} /> : <Unlock size={13} />}
              </button>
            </div>
            <div className="p-2.5 flex items-center justify-between gap-1">
              <span className="font-mono-code text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {hex}
              </span>
              <CopyButton text={hex} label="Copy" className="!h-7 !px-2 !text-[11px]" />
            </div>
          </PanelCard>
        ))}
      </div>

      <PanelCard padding="p-4" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FieldLabel>Export Palette</FieldLabel>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'css' | 'json' | 'tailwind')}
              className="h-7 px-2 rounded-md border text-[12px] outline-none mb-1.5"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="css">CSS Variables</option>
              <option value="tailwind">Tailwind Config</option>
              <option value="json">JSON Array</option>
            </select>
          </div>
          <CopyButton text={exportCode} label="Copy Code" />
        </div>
        <pre
          className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto"
          style={{
            backgroundColor: 'var(--bg-raised)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          {exportCode}
        </pre>
      </PanelCard>
    </div>
  );
};
