import { useEffect, useState } from 'react';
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

export type BackgroundMode = 'auto' | 'white' | 'greenscreen' | 'signature';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function BackgroundRemoverTool({
  initialFile,
  onStatusChange,
  mode = 'auto',
}: ToolProps & { mode?: BackgroundMode }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [tolerance, setTolerance] = useState(mode === 'signature' ? 160 : mode === 'white' ? 36 : 45);
  const [feather, setFeather] = useState(14);
  const [keyColor, setKeyColor] = useState(mode === 'greenscreen' ? '#00b140' : '#ffffff');
  const [inkColor, setInkColor] = useState('#111827');
  const [floodOnly, setFloodOnly] = useState(mode === 'auto');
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
    if (mode === 'auto') {
      // Sample top-left pixel as default key color
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      const cx = c.getContext('2d');
      if (cx) {
        cx.drawImage(loaded.element, 0, 0, 1, 1, 0, 0, 1, 1);
        const p = cx.getImageData(0, 0, 1, 1).data;
        const hex = `#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        setKeyColor(hex);
      }
    }
    onStatusChange?.(`Loaded ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;

    const process = async () => {
      const w = source.width;
      const h = source.height;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(source.element, 0, 0);
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;

      if (mode === 'signature') {
        const [ir, ig, ib] = hexToRgb(inkColor);
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum >= tolerance) {
            d[i + 3] = 0;
          } else {
            const alpha = Math.min(255, Math.round(((tolerance - lum) / Math.max(1, tolerance)) * 255 * 1.4));
            d[i] = ir;
            d[i + 1] = ig;
            d[i + 2] = ib;
            d[i + 3] = alpha;
          }
        }
      } else {
        const [kr, kg, kb] = mode === 'white' ? [255, 255, 255] : hexToRgb(keyColor);
        const maxDist = tolerance * 2.2;
        const softDist = maxDist + feather * 2.2;

        const colorDist = (idx: number) => {
          const dr = d[idx] - kr;
          const dg = d[idx + 1] - kg;
          const db = d[idx + 2] - kb;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        if (floodOnly) {
          const visited = new Uint8Array(w * h);
          const queue = new Int32Array(w * h);
          let head = 0;
          let tail = 0;
          const push = (px: number, py: number) => {
            const p = py * w + px;
            if (visited[p]) return;
            visited[p] = 1;
            queue[tail++] = p;
          };

          // Seed borders
          for (let x = 0; x < w; x++) {
            push(x, 0);
            push(x, h - 1);
          }
          for (let y = 0; y < h; y++) {
            push(0, y);
            push(w - 1, y);
          }

          while (head < tail) {
            const p = queue[head++];
            const idx = p * 4;
            const dist = colorDist(idx);
            if (dist <= softDist) {
              if (dist <= maxDist) {
                d[idx + 3] = 0;
              } else {
                const factor = (dist - maxDist) / Math.max(1, softDist - maxDist);
                d[idx + 3] = Math.round(d[idx + 3] * factor);
              }
              const x = p % w;
              const y = (p - x) / w;
              if (x > 0) push(x - 1, y);
              if (x < w - 1) push(x + 1, y);
              if (y > 0) push(x, y - 1);
              if (y < h - 1) push(x, y + 1);
            }
          }
        } else {
          for (let i = 0; i < d.length; i += 4) {
            const dist = colorDist(i);
            if (dist <= maxDist) {
              d[i + 3] = 0;
            } else if (dist <= softDist) {
              const factor = (dist - maxDist) / Math.max(1, softDist - maxDist);
              d[i + 3] = Math.round(d[i + 3] * factor);
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };

    void process();
    return () => {
      cancelled = true;
    };
  }, [source, tolerance, feather, keyColor, inkColor, floodOnly, mode]);

  if (!source) {
    const titles: Record<BackgroundMode, string> = {
      auto: 'Drop an image to remove its background',
      white: 'Drop an image to remove white background',
      greenscreen: 'Drop a green-screen / chroma-key image',
      signature: 'Drop a scanned signature to extract transparent ink',
    };
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title={titles[mode]}
        subtitle="Outputs transparent PNG processed 100% locally"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>
            {mode === 'signature' ? `Ink Threshold (${tolerance})` : `Tolerance (${tolerance})`}
          </FieldLabel>
          <input
            type="range"
            min={5}
            max={mode === 'signature' ? 245 : 150}
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>

        {mode !== 'signature' && (
          <div>
            <FieldLabel>Edge Feather ({feather})</FieldLabel>
            <input
              type="range"
              min={0}
              max={60}
              value={feather}
              onChange={(e) => setFeather(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        )}

        {(mode === 'auto' || mode === 'greenscreen') && (
          <div className="flex items-center justify-between">
            <FieldLabel>Key Color</FieldLabel>
            <div className="flex items-center gap-2">
              {mode === 'greenscreen' && (
                <>
                  <button type="button" onClick={() => setKeyColor('#00b140')} className="px-2 py-1 rounded border text-[11px] cursor-pointer" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>Green</button>
                  <button type="button" onClick={() => setKeyColor('#0047bb')} className="px-2 py-1 rounded border text-[11px] cursor-pointer" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>Blue</button>
                </>
              )}
              <input type="color" value={keyColor} onChange={(e) => setKeyColor(e.target.value)} className="w-9 h-8 rounded cursor-pointer" />
            </div>
          </div>
        )}

        {mode === 'signature' && (
          <div className="flex items-center justify-between">
            <FieldLabel>Signature Ink Color</FieldLabel>
            <input type="color" value={inkColor} onChange={(e) => setInkColor(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
          </div>
        )}

        {mode !== 'signature' && (
          <label className="flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
            <input type="checkbox" checked={floodOnly} onChange={(e) => setFloodOnly(e.target.checked)} className="accent-[var(--accent)]" />
            Edge-connected flood fill only
          </label>
        )}

        <div className="pt-2 flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {outputBlob ? formatBytes(outputBlob.size) : ''}
          </span>
          <DownloadButton
            disabled={!outputBlob}
            label="Download PNG"
            onClick={() => {
              if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-transparent.png`);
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
          {previewUrl && <img src={previewUrl} alt="Transparent result" className="max-h-[460px] max-w-full object-contain" />}
        </div>
      </PanelCard>
    </div>
  );
}
