import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import {
  CHECKERBOARD_STYLE,
  canvasToBlob,
  downloadBlob,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

export type FilterPreset =
  | 'all'
  | 'effects'
  | 'grayscale'
  | 'sepia'
  | 'invert'
  | 'duotone'
  | 'posterize'
  | 'threshold'
  | 'emboss'
  | 'edge'
  | 'sketch'
  | 'halftone'
  | 'pixel-art'
  | 'colorize'
  | 'vignette'
  | 'grain'
  | 'blur'
  | 'sharpen'
  | 'gamma'
  | 'hue'
  | 'solarize'
  | 'colorblind';

type ColorBlindType = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

const CB_MATRICES: Record<ColorBlindType, number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
};

function clamp(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function applyConvolution(src: ImageData, kernel: number[], divisor = 1, bias = 0): ImageData {
  const { width: w, height: h, data } = src;
  const out = new ImageData(w, h);
  const dst = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = -1; ky <= 1; ky++) {
        const py = Math.min(h - 1, Math.max(0, y + ky));
        for (let kx = -1; kx <= 1; kx++) {
          const px = Math.min(w - 1, Math.max(0, x + kx));
          const k = kernel[(ky + 1) * 3 + (kx + 1)];
          const idx = (py * w + px) * 4;
          r += data[idx] * k;
          g += data[idx + 1] * k;
          b += data[idx + 2] * k;
        }
      }
      const di = (y * w + x) * 4;
      dst[di] = clamp(r / divisor + bias);
      dst[di + 1] = clamp(g / divisor + bias);
      dst[di + 2] = clamp(b / divisor + bias);
      dst[di + 3] = data[di + 3];
    }
  }
  return out;
}

const FILTER_LABELS: { id: FilterPreset; label: string }[] = [
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'invert', label: 'Invert' },
  { id: 'duotone', label: 'Duotone' },
  { id: 'posterize', label: 'Posterize' },
  { id: 'threshold', label: 'Threshold' },
  { id: 'emboss', label: 'Emboss' },
  { id: 'edge', label: 'Edge Detect' },
  { id: 'sketch', label: 'Sketch' },
  { id: 'halftone', label: 'Halftone' },
  { id: 'pixel-art', label: 'Pixel Art' },
  { id: 'colorize', label: 'Colorize' },
  { id: 'vignette', label: 'Vignette' },
  { id: 'grain', label: 'Film Grain' },
  { id: 'blur', label: 'Blur' },
  { id: 'sharpen', label: 'Sharpen' },
  { id: 'gamma', label: 'Gamma' },
  { id: 'hue', label: 'Hue Shift' },
  { id: 'solarize', label: 'Solarize' },
  { id: 'colorblind', label: 'Color Blindness' },
];

export function FilterEngineTool({
  initialFile,
  onStatusChange,
  preset = 'all',
}: ToolProps & { preset?: FilterPreset }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterPreset>(
    preset === 'all' || preset === 'effects' ? 'grayscale' : preset,
  );
  const [intensity, setIntensity] = useState(100);
  const [param1, setParam1] = useState(
    preset === 'posterize'
      ? 5
      : preset === 'threshold' || preset === 'solarize'
        ? 128
        : preset === 'gamma'
          ? 14
          : preset === 'hue'
            ? 90
            : preset === 'halftone' || preset === 'pixel-art'
              ? 10
              : preset === 'blur'
                ? 6
                : 50,
  );
  const [colorA, setColorA] = useState('#1e1b4b');
  const [colorB, setColorB] = useState('#fbbf24');
  const [cbType, setCbType] = useState<ColorBlindType>('deuteranopia');
  const [showOriginal, setShowOriginal] = useState(false);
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

      if (showOriginal) {
        ctx.drawImage(source.element, 0, 0);
      } else if (activeFilter === 'blur') {
        ctx.filter = `blur(${Math.max(1, param1)}px)`;
        ctx.drawImage(source.element, 0, 0);
        ctx.filter = 'none';
      } else if (activeFilter === 'hue') {
        ctx.filter = `hue-rotate(${param1 * 3.6}deg) saturate(${intensity + 30}%)`;
        ctx.drawImage(source.element, 0, 0);
        ctx.filter = 'none';
      } else if (activeFilter === 'pixel-art') {
        const cell = Math.max(2, param1);
        const sw = Math.max(1, Math.floor(w / cell));
        const sh = Math.max(1, Math.floor(h / cell));
        const tmp = document.createElement('canvas');
        tmp.width = sw;
        tmp.height = sh;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.drawImage(source.element, 0, 0, sw, sh);
          const id = tctx.getImageData(0, 0, sw, sh);
          const d = id.data;
          const step = 255 / 5;
          for (let i = 0; i < d.length; i += 4) {
            d[i] = Math.round(d[i] / step) * step;
            d[i + 1] = Math.round(d[i + 1] / step) * step;
            d[i + 2] = Math.round(d[i + 2] / step) * step;
          }
          tctx.putImageData(id, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, sw, sh, 0, 0, w, h);
        }
      } else if (activeFilter === 'halftone') {
        ctx.drawImage(source.element, 0, 0);
        const srcData = ctx.getImageData(0, 0, w, h).data;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#18181b';
        const cell = Math.max(4, param1);
        for (let y = 0; y < h; y += cell) {
          for (let x = 0; x < w; x += cell) {
            const idx = (y * w + x) * 4;
            const lum = (0.299 * srcData[idx] + 0.587 * srcData[idx + 1] + 0.114 * srcData[idx + 2]) / 255;
            const r = ((1 - lum) * cell) / 1.8;
            if (r > 0.4) {
              ctx.beginPath();
              ctx.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      } else {
        ctx.drawImage(source.element, 0, 0);
        let imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const mix = intensity / 100;

        if (activeFilter === 'emboss') {
          const s = Math.max(1, param1 / 25);
          imgData = applyConvolution(imgData, [-2 * s, -s, 0, -s, 1, s, 0, s, 2 * s], 1, 128);
        } else if (activeFilter === 'edge') {
          imgData = applyConvolution(imgData, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 1, 0);
        } else if (activeFilter === 'sharpen') {
          const s = Math.max(0.5, param1 / 25);
          imgData = applyConvolution(imgData, [0, -s, 0, -s, 1 + 4 * s, -s, 0, -s, 0], 1, 0);
        } else if (activeFilter === 'sketch') {
          const edges = applyConvolution(imgData, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 1, 0);
          const ed = edges.data;
          for (let i = 0; i < ed.length; i += 4) {
            const lum = 255 - clamp((ed[i] + ed[i + 1] + ed[i + 2]) / 3 * (1 + param1 / 40));
            ed[i] = ed[i + 1] = ed[i + 2] = lum;
          }
          imgData = edges;
        } else if (activeFilter === 'vignette') {
          ctx.putImageData(imgData, 0, 0);
          const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.hypot(w, h) * 0.55);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${mix})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
          imgData = ctx.getImageData(0, 0, w, h);
        } else {
          const [rA, gA, bA] = hexToRgb(colorA);
          const [rB, gB, bB] = hexToRgb(colorB);
          const levels = Math.max(2, Math.min(16, Math.round(param1)));
          const gamma = Math.max(0.2, param1 / 10);
          const cbMat = CB_MATRICES[cbType];

          for (let i = 0; i < d.length; i += 4) {
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            let nr = r;
            let ng = g;
            let nb = b;

            switch (activeFilter) {
              case 'grayscale': {
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                nr = r + (lum - r) * mix;
                ng = g + (lum - g) * mix;
                nb = b + (lum - b) * mix;
                break;
              }
              case 'sepia': {
                const sr = 0.393 * r + 0.769 * g + 0.189 * b;
                const sg = 0.349 * r + 0.686 * g + 0.168 * b;
                const sb = 0.272 * r + 0.534 * g + 0.131 * b;
                nr = r + (sr - r) * mix;
                ng = g + (sg - g) * mix;
                nb = b + (sb - b) * mix;
                break;
              }
              case 'invert': {
                nr = r + (255 - r - r) * mix;
                ng = g + (255 - g - g) * mix;
                nb = b + (255 - b - b) * mix;
                break;
              }
              case 'duotone': {
                const t = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                nr = rA + (rB - rA) * t;
                ng = gA + (gB - gA) * t;
                nb = bA + (bB - bA) * t;
                break;
              }
              case 'posterize': {
                const step = 255 / (levels - 1);
                nr = Math.round(r / step) * step;
                ng = Math.round(g / step) * step;
                nb = Math.round(b / step) * step;
                break;
              }
              case 'threshold': {
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                const v = lum >= param1 ? 255 : 0;
                nr = ng = nb = v;
                break;
              }
              case 'colorize': {
                const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                nr = r + (rB * lum - r) * mix;
                ng = g + (gB * lum - g) * mix;
                nb = b + (bB * lum - b) * mix;
                break;
              }
              case 'grain': {
                const noise = (Math.random() - 0.5) * param1 * 2.2;
                nr = r + noise;
                ng = g + noise;
                nb = b + noise;
                break;
              }
              case 'gamma': {
                nr = 255 * Math.pow(r / 255, 1 / gamma);
                ng = 255 * Math.pow(g / 255, 1 / gamma);
                nb = 255 * Math.pow(b / 255, 1 / gamma);
                break;
              }
              case 'solarize': {
                nr = r > param1 ? 255 - r : r;
                ng = g > param1 ? 255 - g : g;
                nb = b > param1 ? 255 - b : b;
                break;
              }
              case 'colorblind': {
                nr = cbMat[0] * r + cbMat[1] * g + cbMat[2] * b;
                ng = cbMat[3] * r + cbMat[4] * g + cbMat[5] * b;
                nb = cbMat[6] * r + cbMat[7] * g + cbMat[8] * b;
                break;
              }
            }

            d[i] = clamp(nr);
            d[i + 1] = clamp(ng);
            d[i + 2] = clamp(nb);
          }
        }
        ctx.putImageData(imgData, 0, 0);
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
  }, [source, activeFilter, intensity, param1, colorA, colorB, cbType, showOriginal]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to apply canvas filters"
        subtitle="Real-time pixel & convolution processing locally in your browser"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Filter / Effect</FieldLabel>
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as FilterPreset)}
            className="w-full h-9 px-2.5 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            {FILTER_LABELS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        {(activeFilter === 'grayscale' || activeFilter === 'sepia' || activeFilter === 'invert' || activeFilter === 'vignette' || activeFilter === 'colorize' || activeFilter === 'hue') && (
          <div>
            <FieldLabel>Intensity ({intensity}%)</FieldLabel>
            <input type="range" min={0} max={100} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
        )}

        {(activeFilter === 'posterize' || activeFilter === 'threshold' || activeFilter === 'solarize' || activeFilter === 'halftone' || activeFilter === 'pixel-art' || activeFilter === 'blur' || activeFilter === 'grain' || activeFilter === 'gamma' || activeFilter === 'hue' || activeFilter === 'sharpen' || activeFilter === 'emboss' || activeFilter === 'sketch') && (
          <div>
            <FieldLabel>
              {activeFilter === 'posterize'
                ? `Color Levels (${Math.max(2, Math.min(16, Math.round(param1)))})`
                : activeFilter === 'gamma'
                  ? `Gamma (${(Math.max(2, param1) / 10).toFixed(1)})`
                  : activeFilter === 'hue'
                    ? `Hue Angle (${Math.round(param1 * 3.6)}°)`
                    : `Strength / Size (${param1})`}
            </FieldLabel>
            <input
              type="range"
              min={activeFilter === 'posterize' ? 2 : activeFilter === 'gamma' ? 2 : 1}
              max={activeFilter === 'posterize' ? 16 : activeFilter === 'threshold' || activeFilter === 'solarize' ? 255 : activeFilter === 'gamma' ? 30 : 100}
              value={param1}
              onChange={(e) => setParam1(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        )}

        {activeFilter === 'duotone' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Shadows</FieldLabel>
              <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
            </div>
            <div>
              <FieldLabel>Highlights</FieldLabel>
              <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
            </div>
          </div>
        )}

        {activeFilter === 'colorize' && (
          <div className="flex items-center justify-between">
            <FieldLabel>Tint Color</FieldLabel>
            <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
          </div>
        )}

        {activeFilter === 'colorblind' && (
          <div>
            <FieldLabel>Vision Simulation</FieldLabel>
            <select
              value={cbType}
              onChange={(e) => setCbType(e.target.value as ColorBlindType)}
              className="w-full h-9 px-2.5 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value="deuteranopia">Deuteranopia (Red-Green)</option>
              <option value="protanopia">Protanopia (Red-Blind)</option>
              <option value="tritanopia">Tritanopia (Blue-Yellow)</option>
              <option value="achromatopsia">Achromatopsia (Monochrome)</option>
            </select>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onMouseDown={() => setShowOriginal(true)}
            onMouseUp={() => setShowOriginal(false)}
            onMouseLeave={() => setShowOriginal(false)}
            className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            Hold for Original
          </button>
          <button
            type="button"
            onClick={() => {
              setIntensity(100);
              setParam1(50);
            }}
            className="inline-flex items-center gap-1 text-[12px] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>

        <div className="pt-2 flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {outputBlob ? formatBytes(outputBlob.size) : ''}
          </span>
          <DownloadButton
            disabled={!outputBlob}
            label="Download PNG"
            onClick={() => {
              if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-${activeFilter}.png`);
            }}
          />
        </div>
      </PanelCard>

      <PanelCard className="lg:col-span-2 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {source.file.name} ({source.width}×{source.height})
          </span>
          <FileDropZone compact accept="image/*" onFiles={handleFiles} title="Replace image" subtitle="" />
        </div>
        <div
          className="rounded-lg border p-4 flex items-center justify-center min-h-[340px]"
          style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }}
        >
          {previewUrl && <img src={previewUrl} alt="Filtered" className="max-h-[460px] max-w-full object-contain rounded" />}
        </div>
      </PanelCard>
    </div>
  );
}
