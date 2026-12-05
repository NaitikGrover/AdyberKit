import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
} from '../../components/ui/ToolPrimitives';
import { loadImageFile, type LoadedImage } from './helpers';

interface Swatch {
  hex: string;
  rgb: string;
  percent: number;
}

function toHex(n: number): string {
  return n.toString(16).padStart(2, '0');
}

function extractPalette(img: HTMLImageElement, count: number): Swatch[] {
  const sampleSize = 72;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  let total = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = Math.round(data[i] / 24) * 24;
    const g = Math.round(data[i + 1] / 24) * 24;
    const b = Math.round(data[i + 2] / 24) * 24;
    const key = `${r},${g},${b}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += data[i];
      existing.g += data[i + 1];
      existing.b += data[i + 2];
      existing.count += 1;
    } else {
      buckets.set(key, { r: data[i], g: data[i + 1], b: data[i + 2], count: 1 });
    }
    total += 1;
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const picked: { r: number; g: number; b: number; count: number }[] = [];

  for (const item of sorted) {
    const r = Math.round(item.r / item.count);
    const g = Math.round(item.g / item.count);
    const b = Math.round(item.b / item.count);
    const tooClose = picked.some(
      (p) => Math.hypot(p.r - r, p.g - g, p.b - b) < 42,
    );
    if (!tooClose) {
      picked.push({ r, g, b, count: item.count });
      if (picked.length >= count) break;
    }
  }

  return picked.map((p) => ({
    hex: `#${toHex(p.r)}${toHex(p.g)}${toHex(p.b)}`.toUpperCase(),
    rgb: `rgb(${p.r}, ${p.g}, ${p.b})`,
    percent: total > 0 ? Math.max(1, Math.round((p.count / total) * 100)) : 0,
  }));
}

export function ColorExtractor({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [swatchCount, setSwatchCount] = useState(8);
  const [swatches, setSwatches] = useState<Swatch[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const loaded = await loadImageFile(file);
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return loaded;
    });
    onStatusChange?.(`Extracted palette from ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  useEffect(() => {
    if (!source) return;
    setSwatches(extractPalette(source.element, swatchCount));
  }, [source, swatchCount]);

  const copySwatch = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedHex(value);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to extract its dominant color palette"
        subtitle="Click any swatch to copy HEX or RGB values"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <img
            src={source.url}
            alt={source.file.name}
            className="w-full max-h-[280px] object-contain rounded-lg border"
            style={{ borderColor: 'var(--border-hairline)' }}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <FieldLabel>Palette size ({swatchCount})</FieldLabel>
            <input
              type="range"
              min={4}
              max={12}
              value={swatchCount}
              onChange={(e) => setSwatchCount(Number(e.target.value))}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={() => setSource(null)}
            className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer mt-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            New image
          </button>
        </div>
      </PanelCard>

      <PanelCard className="lg:col-span-7 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Dominant colors
          </span>
          <CopyButton
            text={swatches.map((s) => s.hex).join(', ')}
            label="Copy all HEX"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {swatches.map((s) => (
            <div
              key={s.hex}
              className="flex items-center justify-between p-2.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-md border shrink-0"
                  style={{
                    backgroundColor: s.hex,
                    borderColor: 'var(--border-strong)',
                  }}
                />
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => void copySwatch(s.hex)}
                    className="font-mono-code text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer hover:underline"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>{s.hex}</span>
                    {copiedHex === s.hex ? (
                      <Check size={12} style={{ color: 'var(--positive)' }} />
                    ) : (
                      <Copy size={12} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copySwatch(s.rgb)}
                    className="font-mono-code text-[11px] block cursor-pointer hover:underline"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {copiedHex === s.rgb ? 'Copied RGB' : s.rgb}
                  </button>
                </div>
              </div>
              <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                ~{s.percent}%
              </span>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
