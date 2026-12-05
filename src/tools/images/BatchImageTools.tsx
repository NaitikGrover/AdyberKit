import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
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
  downloadZip,
  extForMime,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

/* -------------------------------------------------------------------------- */
/* 1. Parameterized Batch Image Processor (Resize/Convert/Compress/Rotate/Crop)*/
/* -------------------------------------------------------------------------- */
export type BatchMode = 'all' | 'resize' | 'convert' | 'compress' | 'rotate' | 'crop';

interface BatchResult {
  name: string;
  originalSize: number;
  blob: Blob;
  url: string;
}

export function BatchImageProcessor({
  initialFile,
  onStatusChange,
  mode = 'all',
}: ToolProps & { mode?: BatchMode }) {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(
    mode === 'compress' ? 'image/webp' : 'image/png',
  );
  const [quality, setQuality] = useState(mode === 'compress' ? 78 : 92);
  const [maxWidth, setMaxWidth] = useState(mode === 'resize' ? 1200 : 0);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(mode === 'rotate' ? 90 : 0);
  const [cropRatio, setCropRatio] = useState<'none' | '1:1' | '16:9' | '4:3'>(mode === 'crop' ? '1:1' : 'none');
  const [results, setResults] = useState<BatchResult[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialFile) setFiles([initialFile]);
  }, [initialFile]);

  const runBatch = async () => {
    if (files.length === 0) return;
    setBusy(true);
    const out: BatchResult[] = [];
    try {
      for (const file of files) {
        const loaded = await loadImageFile(file);
        try {
          let sx = 0;
          let sy = 0;
          let sw = loaded.width;
          let sh = loaded.height;

          if (cropRatio !== 'none') {
            const [rw, rh] = cropRatio.split(':').map(Number);
            const targetRatio = rw / rh;
            const srcRatio = sw / sh;
            if (srcRatio > targetRatio) {
              sw = Math.round(sh * targetRatio);
              sx = Math.floor((loaded.width - sw) / 2);
            } else {
              sh = Math.round(sw / targetRatio);
              sy = Math.floor((loaded.height - sh) / 2);
            }
          }

          let dw = maxWidth > 0 && maxWidth < sw ? maxWidth : sw;
          let dh = Math.max(1, Math.round((sh * dw) / sw));

          const swap = rotation === 90 || rotation === 270;
          const canvas = document.createElement('canvas');
          canvas.width = swap ? dh : dw;
          canvas.height = swap ? dw : dh;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          if (format === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          ctx.save();
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((rotation * Math.PI) / 180);
          ctx.drawImage(loaded.element, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();

          const blob = await canvasToBlob(canvas, format, quality / 100);
          const ext = extForMime(format);
          out.push({
            name: `${stripExtension(file.name)}.${ext}`,
            originalSize: file.size,
            blob,
            url: URL.createObjectURL(blob),
          });
        } finally {
          URL.revokeObjectURL(loaded.url);
        }
      }
      setResults((prev) => {
        prev.forEach((r) => URL.revokeObjectURL(r.url));
        return out;
      });
      onStatusChange?.(`Processed ${out.length} image(s)`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        accept="image/*"
        onFiles={(incoming) => setFiles((prev) => [...prev, ...incoming])}
        title="Drop multiple images for batch processing"
        subtitle="Runs 100% locally in your browser and exports a single ZIP archive"
      />

      {files.length > 0 && (
        <PanelCard className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <FieldLabel>Output Format</FieldLabel>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full h-9 px-2.5 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
            <div>
              <FieldLabel>Quality ({quality}%)</FieldLabel>
              <input type="range" min={20} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-[var(--accent)] mt-2" />
            </div>
            <div>
              <FieldLabel>Max Width (0 = keep)</FieldLabel>
              <input
                type="number"
                min={0}
                value={maxWidth}
                onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-9 px-2.5 rounded-lg border text-[13px] font-mono"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <FieldLabel>Rotate / Aspect Crop</FieldLabel>
              <div className="flex gap-1.5">
                <select
                  value={rotation}
                  onChange={(e) => setRotation(Number(e.target.value) as 0 | 90 | 180 | 270)}
                  className="flex-1 h-9 px-2 rounded-lg border text-[12px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value={0}>0°</option>
                  <option value={90}>90°</option>
                  <option value={180}>180°</option>
                  <option value={270}>270°</option>
                </select>
                <select
                  value={cropRatio}
                  onChange={(e) => setCropRatio(e.target.value as typeof cropRatio)}
                  className="flex-1 h-9 px-2 rounded-lg border text-[12px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="none">No Crop</option>
                  <option value="1:1">1:1</option>
                  <option value="16:9">16:9</option>
                  <option value="4:3">4:3</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              {files.length} file(s) queued
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setResults([]);
                }}
                className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                Clear
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runBatch()}
                className="h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {busy ? 'Processing…' : `Process ${files.length} Image(s)`}
              </button>
              {results.length > 0 && (
                <DownloadButton
                  label="Download ZIP"
                  onClick={() => void downloadZip(results.map((r) => ({ name: r.name, blob: r.blob })), 'batch-images.zip')}
                />
              )}
            </div>
          </div>

          {results.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
              {results.map((r, i) => (
                <div
                  key={`${r.name}-${i}`}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={r.url} alt={r.name} className="w-10 h-10 object-cover rounded" />
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>{r.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatBytes(r.originalSize)} → {formatBytes(r.blob.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(r.blob, r.name)}
                    className="text-[11px] font-medium px-2 py-1 rounded border cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  >
                    Save
                  </button>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Contact Sheet Generator                                                 */
/* -------------------------------------------------------------------------- */
export function ContactSheetTool({ initialFile, onStatusChange }: ToolProps) {
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [cols, setCols] = useState(4);
  const [thumbSize, setThumbSize] = useState(260);
  const [gap, setGap] = useState(16);
  const [bgColor, setBgColor] = useState('#18181b');
  const [showNames, setShowNames] = useState(true);
  const [previewUrl, setPreviewUrl] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  const addFiles = async (files: File[]) => {
    const loaded = await Promise.all(files.map(loadImageFile));
    setImages((prev) => [...prev, ...loaded]);
    onStatusChange?.(`Added ${loaded.length} image(s)`);
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  useEffect(() => {
    if (images.length === 0) return;
    let cancelled = false;
    const render = async () => {
      const rows = Math.ceil(images.length / cols);
      const labelH = showNames ? 24 : 0;
      const w = cols * thumbSize + (cols + 1) * gap;
      const h = rows * (thumbSize + labelH) + (rows + 1) * gap;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);

      images.forEach((img, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const x = gap + c * (thumbSize + gap);
        const y = gap + r * (thumbSize + labelH + gap);

        const scale = Math.min(thumbSize / img.width, thumbSize / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img.element, x + (thumbSize - dw) / 2, y + (thumbSize - dh) / 2, dw, dh);

        if (showNames) {
          ctx.fillStyle = '#d4d4d8';
          ctx.font = '12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(img.file.name.slice(0, 26), x + thumbSize / 2, y + thumbSize + 16);
        }
      });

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
  }, [images, cols, thumbSize, gap, bgColor, showNames]);

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        accept="image/*"
        onFiles={addFiles}
        title="Drop images to build a Contact Sheet"
        subtitle="Generates a labeled grid sheet locally"
      />
      {images.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <PanelCard className="space-y-3.5">
            <div>
              <FieldLabel>Columns ({cols})</FieldLabel>
              <input type="range" min={1} max={8} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <FieldLabel>Thumbnail Size ({thumbSize}px)</FieldLabel>
              <input type="range" min={120} max={500} step={20} value={thumbSize} onChange={(e) => setThumbSize(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <FieldLabel>Gap ({gap}px)</FieldLabel>
              <input type="range" min={0} max={48} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div className="flex items-center justify-between">
              <FieldLabel>Background</FieldLabel>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
            </div>
            <label className="flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
              <input type="checkbox" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} className="accent-[var(--accent)]" />
              Show Filenames
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setImages([])}
                className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                Clear
              </button>
              <DownloadButton
                disabled={!outputBlob}
                label="Download PNG"
                onClick={() => {
                  if (outputBlob) downloadBlob(outputBlob, 'contact-sheet.png');
                }}
              />
            </div>
          </PanelCard>
          <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
            {previewUrl && <img src={previewUrl} alt="Contact sheet" className="max-h-[500px] max-w-full object-contain rounded" />}
          </PanelCard>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Image Splitter (Grid Tiles -> ZIP)                                      */
/* -------------------------------------------------------------------------- */
export function ImageSplitTool({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [tiles, setTiles] = useState<{ name: string; blob: Blob; url: string }[]>([]);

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
    const split = async () => {
      const tileW = Math.floor(source.width / cols);
      const tileH = Math.floor(source.height / rows);
      const out: { name: string; blob: Blob; url: string }[] = [];
      const base = stripExtension(source.file.name);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = tileW;
          canvas.height = tileH;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.drawImage(source.element, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
          const blob = await canvasToBlob(canvas, 'image/png');
          out.push({
            name: `${base}-r${r + 1}-c${c + 1}.png`,
            blob,
            url: URL.createObjectURL(blob),
          });
        }
      }
      if (cancelled) {
        out.forEach((t) => URL.revokeObjectURL(t.url));
        return;
      }
      setTiles((prev) => {
        prev.forEach((t) => URL.revokeObjectURL(t.url));
        return out;
      });
    };
    void split();
    return () => {
      cancelled = true;
    };
  }, [source, rows, cols]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to split into grid tiles"
        subtitle="Slice into rows × columns and download all tiles as a ZIP"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Rows ({rows})</FieldLabel>
          <input type="range" min={1} max={8} value={rows} onChange={(e) => setRows(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <FieldLabel>Columns ({cols})</FieldLabel>
          <input type="range" min={1} max={8} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
          Produces {rows * cols} tiles ({Math.floor(source.width / cols)}×{Math.floor(source.height / rows)}px each)
        </p>
        <DownloadButton
          disabled={tiles.length === 0}
          label="Download All (ZIP)"
          onClick={() => void downloadZip(tiles.map((t) => ({ name: t.name, blob: t.blob })), `${stripExtension(source.file.name)}-tiles.zip`)}
        />
      </PanelCard>
      <PanelCard className="lg:col-span-2">
        <div
          className="grid gap-1.5 p-2 rounded-lg"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, ...CHECKERBOARD_STYLE }}
        >
          {tiles.map((t) => (
            <img
              key={t.name}
              src={t.url}
              alt={t.name}
              onClick={() => downloadBlob(t.blob, t.name)}
              title={`Click to download ${t.name}`}
              className="w-full h-auto rounded border cursor-pointer hover:opacity-85"
              style={{ borderColor: 'var(--border-hairline)' }}
            />
          ))}
        </div>
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Image Combine & Screenshot Stitch (Vertical / Horizontal)               */
/* -------------------------------------------------------------------------- */
export function ImageCombineStitch({
  initialFile,
  onStatusChange,
  defaultDirection = 'vertical',
}: ToolProps & { defaultDirection?: 'vertical' | 'horizontal' }) {
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [direction, setDirection] = useState<'vertical' | 'horizontal'>(defaultDirection);
  const [gap, setGap] = useState(0);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [previewUrl, setPreviewUrl] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  const addFiles = async (files: File[]) => {
    const loaded = await Promise.all(files.map(loadImageFile));
    setImages((prev) => [...prev, ...loaded]);
    onStatusChange?.(`Added ${loaded.length} image(s)`);
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  useEffect(() => {
    if (images.length === 0) {
      setPreviewUrl('');
      setOutputBlob(null);
      return;
    }
    let cancelled = false;
    const stitch = async () => {
      const totalGap = gap * Math.max(0, images.length - 1);
      const w =
        direction === 'vertical'
          ? Math.max(...images.map((i) => i.width))
          : images.reduce((s, i) => s + i.width, 0) + totalGap;
      const h =
        direction === 'vertical'
          ? images.reduce((s, i) => s + i.height, 0) + totalGap
          : Math.max(...images.map((i) => i.height));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);

      let cursor = 0;
      for (const img of images) {
        if (direction === 'vertical') {
          ctx.drawImage(img.element, Math.floor((w - img.width) / 2), cursor);
          cursor += img.height + gap;
        } else {
          ctx.drawImage(img.element, cursor, Math.floor((h - img.height) / 2));
          cursor += img.width + gap;
        }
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
    void stitch();
    return () => {
      cancelled = true;
    };
  }, [images, direction, gap, bgColor]);

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        accept="image/*"
        onFiles={addFiles}
        title="Drop multiple images or screenshots to stitch"
        subtitle="Combine vertically or horizontally with custom spacing"
      />
      {images.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <PanelCard className="space-y-3.5">
            <div className="grid grid-cols-2 gap-1.5">
              {(['vertical', 'horizontal'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirection(d)}
                  className="h-8 rounded-lg border text-[12px] capitalize cursor-pointer"
                  style={{
                    backgroundColor: direction === d ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    borderColor: direction === d ? 'var(--accent)' : 'var(--border-hairline)',
                    color: direction === d ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
            <div>
              <FieldLabel>Gap ({gap}px)</FieldLabel>
              <input type="range" min={0} max={80} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div className="flex items-center justify-between">
              <FieldLabel>Background</FieldLabel>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {images.map((img, i) => (
                <div key={`${img.file.name}-${i}`} className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                  <span className="truncate flex-1" style={{ color: 'var(--text-primary)' }}>{img.file.name}</span>
                  <button type="button" onClick={() => move(i, -1)} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}><ArrowUp size={12} /></button>
                  <button type="button" onClick={() => move(i, 1)} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}><ArrowDown size={12} /></button>
                  <button type="button" onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
            <DownloadButton
              disabled={!outputBlob}
              label="Download Stitched PNG"
              onClick={() => {
                if (outputBlob) downloadBlob(outputBlob, `stitched-${direction}.png`);
              }}
            />
          </PanelCard>
          <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
            {previewUrl && <img src={previewUrl} alt="Stitched" className="max-h-[500px] max-w-full object-contain rounded" />}
          </PanelCard>
        </div>
      )}
    </div>
  );
}
