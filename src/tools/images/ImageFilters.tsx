import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
} from '../../components/ui/ToolPrimitives';
import {
  CHECKERBOARD_STYLE,
  canvasToBlob,
  downloadBlob,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

interface FilterState {
  grayscale: number;
  sepia: number;
  invert: number;
  blur: number;
  brightness: number;
  contrast: number;
  saturate: number;
  vignette: number;
  pixelate: number;
}

const DEFAULT_FILTERS: FilterState = {
  grayscale: 0,
  sepia: 0,
  invert: 0,
  blur: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  vignette: 0,
  pixelate: 1,
};

export function ImageFilters({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [previewUrl, setPreviewUrl] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const loaded = await loadImageFile(file);
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return loaded;
    });
    onStatusChange?.(`Loaded ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;

    const render = async () => {
      const w = source.width;
      const h = source.height;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.filter = [
        `grayscale(${filters.grayscale}%)`,
        `sepia(${filters.sepia}%)`,
        `invert(${filters.invert}%)`,
        `blur(${filters.blur}px)`,
        `brightness(${filters.brightness}%)`,
        `contrast(${filters.contrast}%)`,
        `saturate(${filters.saturate}%)`,
      ].join(' ');

      if (filters.pixelate > 1) {
        const px = filters.pixelate;
        const smallW = Math.max(1, Math.floor(w / px));
        const smallH = Math.max(1, Math.floor(h / px));
        const tmp = document.createElement('canvas');
        tmp.width = smallW;
        tmp.height = smallH;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.filter = ctx.filter;
          tctx.drawImage(source.element, 0, 0, smallW, smallH);
          ctx.filter = 'none';
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, w, h);
        }
      } else {
        ctx.drawImage(source.element, 0, 0, w, h);
      }

      if (filters.vignette > 0) {
        ctx.filter = 'none';
        const grad = ctx.createRadialGradient(
          w / 2,
          h / 2,
          Math.min(w, h) * 0.25,
          w / 2,
          h / 2,
          Math.max(w, h) * 0.72,
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${(filters.vignette / 100) * 0.85})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [source, filters]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to apply filters and effects"
        subtitle="Grayscale, sepia, invert, blur, brightness, contrast, saturate, vignette, pixelate"
      />
    );
  }

  const sliders: {
    key: keyof FilterState;
    label: string;
    min: number;
    max: number;
    unit: string;
  }[] = [
    { key: 'brightness', label: 'Brightness', min: 20, max: 200, unit: '%' },
    { key: 'contrast', label: 'Contrast', min: 20, max: 200, unit: '%' },
    { key: 'saturate', label: 'Saturation', min: 0, max: 200, unit: '%' },
    { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
    { key: 'sepia', label: 'Sepia', min: 0, max: 100, unit: '%' },
    { key: 'invert', label: 'Invert', min: 0, max: 100, unit: '%' },
    { key: 'blur', label: 'Blur', min: 0, max: 24, unit: 'px' },
    { key: 'vignette', label: 'Vignette', min: 0, max: 100, unit: '%' },
    { key: 'pixelate', label: 'Pixelate', min: 1, max: 40, unit: 'px' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Adjustments
          </span>
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="inline-flex items-center gap-1 text-[12px] cursor-pointer hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCcw size={12} strokeWidth={1.5} />
            Reset
          </button>
        </div>

        <div className="space-y-2.5">
          {sliders.map((s) => (
            <div key={s.key}>
              <div className="flex items-center justify-between">
                <FieldLabel>{s.label}</FieldLabel>
                <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {filters[s.key]}
                  {s.unit}
                </span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                value={filters[s.key]}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))
                }
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <DownloadButton
            onClick={() =>
              outputBlob &&
              downloadBlob(outputBlob, `${stripExtension(source.file.name)}-filtered.png`)
            }
            disabled={!outputBlob}
            label="Download PNG"
          />
          <button
            type="button"
            onClick={() => setSource(null)}
            className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            Replace
          </button>
        </div>
      </PanelCard>

      <PanelCard className="lg:col-span-8 flex items-center justify-center min-h-[360px]">
        <div
          className="w-full h-full min-h-[340px] rounded-lg border flex items-center justify-center p-4 overflow-hidden"
          style={{ ...CHECKERBOARD_STYLE, borderColor: 'var(--border-hairline)' }}
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Filtered preview"
              className="max-w-full max-h-[440px] object-contain rounded"
            />
          )}
        </div>
      </PanelCard>
    </div>
  );
}
