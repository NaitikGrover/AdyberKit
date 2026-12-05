import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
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
  extForMime,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

/* -------------------------------------------------------------------------- */
/* 1. Photo Editor                                                            */
/* -------------------------------------------------------------------------- */
export function PhotoEditor({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [warmth, setWarmth] = useState(0);
  const [blur, setBlur] = useState(0);
  const [vignette, setVignette] = useState(0);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState(92);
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
    onStatusChange?.(`Loaded ${file.name} (${loaded.width}x${loaded.height})`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const resetAll = () => {
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setWarmth(0);
    setBlur(0);
    setVignette(0);
    setRotation(0);
    setFlipH(false);
  };

  useEffect(() => {
    if (!source) return;
    let cancelled = false;

    const render = async () => {
      const swap = rotation === 90 || rotation === 270;
      const w = swap ? source.height : source.width;
      const h = swap ? source.width : source.height;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }

      const filters = [
        `brightness(${brightness}%)`,
        `contrast(${contrast}%)`,
        `saturate(${saturate}%)`,
        warmth > 0 ? `sepia(${warmth}%)` : '',
        blur > 0 ? `blur(${blur}px)` : '',
      ]
        .filter(Boolean)
        .join(' ');
      ctx.filter = filters || 'none';

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, 1);
      ctx.drawImage(source.element, -source.width / 2, -source.height / 2);
      ctx.restore();
      ctx.filter = 'none';

      if (warmth < 0) {
        ctx.fillStyle = `rgba(30, 110, 255, ${Math.abs(warmth) / 220})`;
        ctx.fillRect(0, 0, w, h);
      }

      if (vignette > 0) {
        const grad = ctx.createRadialGradient(
          w / 2,
          h / 2,
          Math.min(w, h) * 0.25,
          w / 2,
          h / 2,
          Math.hypot(w, h) * 0.55,
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${vignette / 100})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const blob = await canvasToBlob(canvas, format, quality / 100);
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
  }, [source, brightness, contrast, saturate, warmth, blur, vignette, rotation, flipH, format, quality]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop a photo to open in Photo Editor"
        subtitle="Adjust exposure, contrast, saturation, warmth, vignette, and export"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Adjustments
          </span>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 text-[12px] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>

        {[
          { label: `Brightness (${brightness}%)`, min: 30, max: 200, val: brightness, set: setBrightness },
          { label: `Contrast (${contrast}%)`, min: 30, max: 200, val: contrast, set: setContrast },
          { label: `Saturation (${saturate}%)`, min: 0, max: 200, val: saturate, set: setSaturate },
          { label: `Warmth / Cool (${warmth})`, min: -60, max: 80, val: warmth, set: setWarmth },
          { label: `Blur (${blur}px)`, min: 0, max: 16, val: blur, set: setBlur },
          { label: `Vignette (${vignette}%)`, min: 0, max: 90, val: vignette, set: setVignette },
        ].map((s) => (
          <div key={s.label}>
            <FieldLabel>{s.label}</FieldLabel>
            <input
              type="range"
              min={s.min}
              max={s.max}
              value={s.val}
              onChange={(e) => s.set(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        ))}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
            className="h-8 rounded-lg border text-[12px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            Rotate 90° ({rotation}°)
          </button>
          <button
            type="button"
            onClick={() => setFlipH((f) => !f)}
            className="h-8 rounded-lg border text-[12px] font-medium cursor-pointer"
            style={{
              backgroundColor: flipH ? 'var(--accent-soft)' : 'var(--bg-raised)',
              borderColor: flipH ? 'var(--accent)' : 'var(--border-hairline)',
              color: flipH ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            Flip Horizontal
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {(['image/png', 'image/jpeg', 'image/webp'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFormat(m)}
              className="h-8 rounded-lg border text-[12px] font-medium cursor-pointer"
              style={{
                backgroundColor: format === m ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: format === m ? 'var(--accent)' : 'var(--border-hairline)',
                color: format === m ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {extForMime(m).toUpperCase()}
            </button>
          ))}
        </div>

        {format !== 'image/png' && (
          <div>
            <FieldLabel>Quality ({quality}%)</FieldLabel>
            <input
              type="range"
              min={20}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        )}

        <div className="pt-2 flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {outputBlob ? formatBytes(outputBlob.size) : ''}
          </span>
          <DownloadButton
            disabled={!outputBlob}
            label="Export"
            onClick={() => {
              if (!outputBlob) return;
              downloadBlob(outputBlob, `${stripExtension(source.file.name)}-edited.${extForMime(format)}`);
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
          className="rounded-lg border overflow-hidden flex items-center justify-center p-4 min-h-[340px]"
          style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }}
        >
          {previewUrl && <img src={previewUrl} alt="Edited" className="max-h-[460px] max-w-full object-contain rounded" />}
        </div>
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Image Cropper & Circle Crop                                             */
/* -------------------------------------------------------------------------- */
export function ImageCropper({
  initialFile,
  onStatusChange,
  circleOnly = false,
}: ToolProps & { circleOnly?: boolean }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [cropW, setCropW] = useState(0);
  const [cropH, setCropH] = useState(0);
  const [circle, setCircle] = useState(circleOnly);
  const [bgColor, setBgColor] = useState('transparent');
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
    if (circleOnly) {
      const side = Math.min(loaded.width, loaded.height);
      setX(Math.floor((loaded.width - side) / 2));
      setY(Math.floor((loaded.height - side) / 2));
      setCropW(side);
      setCropH(side);
    } else {
      setX(0);
      setY(0);
      setCropW(loaded.width);
      setCropH(loaded.height);
    }
    onStatusChange?.(`Loaded ${file.name} (${loaded.width}x${loaded.height})`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const applyAspect = (rw: number, rh: number) => {
    if (!source) return;
    const maxW = source.width;
    const maxH = source.height;
    let w = maxW;
    let h = Math.round((w * rh) / rw);
    if (h > maxH) {
      h = maxH;
      w = Math.round((h * rw) / rh);
    }
    setCropW(w);
    setCropH(h);
    setX(Math.floor((maxW - w) / 2));
    setY(Math.floor((maxH - h) / 2));
  };

  useEffect(() => {
    if (!source || cropW <= 0 || cropH <= 0) return;
    let cancelled = false;
    const run = async () => {
      const safeW = Math.max(1, Math.min(cropW, source.width - x));
      const safeH = Math.max(1, Math.min(cropH, source.height - y));
      const canvas = document.createElement('canvas');
      canvas.width = safeW;
      canvas.height = safeH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (bgColor !== 'transparent') {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, safeW, safeH);
      }

      if (circle) {
        ctx.save();
        ctx.beginPath();
        const r = Math.min(safeW, safeH) / 2;
        ctx.arc(safeW / 2, safeH / 2, r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }

      ctx.drawImage(source.element, x, y, safeW, safeH, 0, 0, safeW, safeH);
      if (circle) ctx.restore();

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [source, x, y, cropW, cropH, circle, bgColor]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title={circleOnly ? 'Drop an image for Circle Crop' : 'Drop an image to Crop'}
        subtitle="Exact pixel coordinates, aspect presets, and transparent PNG output"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Aspect Presets</FieldLabel>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Full', rw: source.width, rh: source.height },
              { label: '1:1', rw: 1, rh: 1 },
              { label: '4:3', rw: 4, rh: 3 },
              { label: '16:9', rw: 16, rh: 9 },
              { label: '3:2', rw: 3, rh: 2 },
              { label: '9:16', rw: 9, rh: 16 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyAspect(p.rw, p.rh)}
                className="h-7 rounded border text-[12px] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <FieldLabel>X Offset</FieldLabel>
            <input
              type="number"
              min={0}
              max={Math.max(0, source.width - 1)}
              value={x}
              onChange={(e) => setX(Math.max(0, Math.min(source.width - 1, Number(e.target.value) || 0)))}
              className="w-full h-9 px-2.5 rounded-lg border text-[13px] font-mono"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Y Offset</FieldLabel>
            <input
              type="number"
              min={0}
              max={Math.max(0, source.height - 1)}
              value={y}
              onChange={(e) => setY(Math.max(0, Math.min(source.height - 1, Number(e.target.value) || 0)))}
              className="w-full h-9 px-2.5 rounded-lg border text-[13px] font-mono"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Width</FieldLabel>
            <input
              type="number"
              min={1}
              max={source.width - x}
              value={cropW}
              onChange={(e) => setCropW(Math.max(1, Math.min(source.width - x, Number(e.target.value) || 1)))}
              className="w-full h-9 px-2.5 rounded-lg border text-[13px] font-mono"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Height</FieldLabel>
            <input
              type="number"
              min={1}
              max={source.height - y}
              value={cropH}
              onChange={(e) => setCropH(Math.max(1, Math.min(source.height - y, Number(e.target.value) || 1)))}
              className="w-full h-9 px-2.5 rounded-lg border text-[13px] font-mono"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
          <input type="checkbox" checked={circle} onChange={(e) => setCircle(e.target.checked)} className="accent-[var(--accent)]" />
          Circle / Oval Mask (transparent PNG)
        </label>

        {circle && (
          <div className="flex items-center gap-2">
            <FieldLabel>Outside Fill</FieldLabel>
            <button
              type="button"
              onClick={() => setBgColor('transparent')}
              className="h-7 px-2.5 rounded border text-[11px] cursor-pointer"
              style={{ backgroundColor: bgColor === 'transparent' ? 'var(--accent-soft)' : 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              Transparent
            </button>
            <input
              type="color"
              value={bgColor === 'transparent' ? '#ffffff' : bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-8 h-7 rounded cursor-pointer"
            />
          </div>
        )}

        <div className="pt-2 flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {cropW}×{cropH}px
          </span>
          <DownloadButton
            disabled={!outputBlob}
            label="Download PNG"
            onClick={() => {
              if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-cropped.png`);
            }}
          />
        </div>
      </PanelCard>

      <PanelCard className="lg:col-span-2 flex flex-col gap-3">
        <div
          className="rounded-lg border p-4 flex items-center justify-center min-h-[340px]"
          style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }}
        >
          {previewUrl && <img src={previewUrl} alt="Cropped" className="max-h-[440px] max-w-full object-contain" />}
        </div>
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Image Viewer & Image Compare                                            */
/* -------------------------------------------------------------------------- */
export function ImageViewerTool({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [zoom, setZoom] = useState(100);
  const [checker, setChecker] = useState(true);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const loaded = await loadImageFile(file);
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return loaded;
    });
    setZoom(100);
    onStatusChange?.(`Viewing ${file.name} (${loaded.width}x${loaded.height})`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to inspect & zoom"
        subtitle="Inspect pixels, zoom up to 400%, and toggle transparency grid"
      />
    );
  }

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{source.file.name}</span>
          <span>• {source.width}×{source.height}</span>
          <span>• {formatBytes(source.file.size)}</span>
        </div>
        <div className="flex items-center gap-2">
          {[25, 50, 100, 200, 300].map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              className="h-7 px-2 rounded border text-[12px] cursor-pointer"
              style={{
                backgroundColor: zoom === z ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: zoom === z ? 'var(--accent)' : 'var(--border-hairline)',
                color: zoom === z ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {z}%
            </button>
          ))}
          <button
            type="button"
            onClick={() => setChecker((c) => !c)}
            className="h-7 px-2.5 rounded border text-[12px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            Grid: {checker ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div
        className="rounded-lg border overflow-auto max-h-[540px] flex items-center justify-center p-4"
        style={{ borderColor: 'var(--border-hairline)', ...(checker ? CHECKERBOARD_STYLE : { backgroundColor: 'var(--bg-raised)' }) }}
      >
        <img
          src={source.url}
          alt={source.file.name}
          style={{
            width: `${(source.width * zoom) / 100}px`,
            maxWidth: 'none',
            imageRendering: zoom >= 200 ? 'pixelated' : 'auto',
          }}
        />
      </div>
    </PanelCard>
  );
}

export function ImageCompareTool({ initialFile }: ToolProps) {
  const [imgA, setImgA] = useState<LoadedImage | null>(null);
  const [imgB, setImgB] = useState<LoadedImage | null>(null);
  const [split, setSplit] = useState(50);

  useEffect(() => {
    if (initialFile) {
      void loadImageFile(initialFile).then(setImgA);
    }
  }, [initialFile]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PanelCard className="space-y-2">
          <FieldLabel>Image A (Left / Before)</FieldLabel>
          <FileDropZone
            compact
            accept="image/*"
            onFiles={async (f) => {
              if (f[0]) setImgA(await loadImageFile(f[0]));
            }}
            title={imgA ? `${imgA.file.name} (${imgA.width}×${imgA.height})` : 'Drop Image A'}
            subtitle=""
          />
        </PanelCard>
        <PanelCard className="space-y-2">
          <FieldLabel>Image B (Right / After)</FieldLabel>
          <FileDropZone
            compact
            accept="image/*"
            onFiles={async (f) => {
              if (f[0]) setImgB(await loadImageFile(f[0]));
            }}
            title={imgB ? `${imgB.file.name} (${imgB.width}×${imgB.height})` : 'Drop Image B'}
            subtitle=""
          />
        </PanelCard>
      </div>

      {imgA && imgB && (
        <PanelCard className="space-y-3">
          <div className="flex items-center gap-3">
            <FieldLabel>Split Slider ({split}%)</FieldLabel>
            <input
              type="range"
              min={0}
              max={100}
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
          </div>
          <div className="relative overflow-hidden rounded-lg border select-none flex justify-center" style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }}>
            <div className="relative inline-block">
              <img src={imgB.url} alt="B" className="max-h-[480px] block" />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              >
                <img src={imgA.url} alt="A" className="max-h-[480px] block" />
              </div>
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
                style={{ left: `${split}%` }}
              />
            </div>
          </div>
        </PanelCard>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Image Redact & Pixelate                                                 */
/* -------------------------------------------------------------------------- */
interface RedactBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function ImageRedactPixelate({
  initialFile,
  onStatusChange,
  defaultMode = 'redact',
}: ToolProps & { defaultMode?: 'redact' | 'pixelate' }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [mode, setMode] = useState<'solid' | 'pixelate' | 'blur'>(defaultMode === 'pixelate' ? 'pixelate' : 'solid');
  const [fullImage, setFullImage] = useState(defaultMode === 'pixelate');
  const [blockSize, setBlockSize] = useState(16);
  const [boxes, setBoxes] = useState<RedactBox[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [currentBox, setCurrentBox] = useState<RedactBox | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const loaded = await loadImageFile(file);
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return loaded;
    });
    setBoxes([]);
    onStatusChange?.(`Loaded ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const drawCanvas = (canvas: HTMLCanvasElement, img: LoadedImage, allBoxes: RedactBox[]) => {
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img.element, 0, 0);

    const applyPixelate = (rx: number, ry: number, rw: number, rh: number) => {
      const sw = Math.max(1, Math.floor(rw / blockSize));
      const sh = Math.max(1, Math.floor(rh / blockSize));
      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      const tctx = tmp.getContext('2d');
      if (!tctx) return;
      tctx.drawImage(canvas, rx, ry, rw, rh, 0, 0, sw, sh);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, sw, sh, rx, ry, rw, rh);
      ctx.restore();
    };

    if (fullImage) {
      if (mode === 'pixelate') applyPixelate(0, 0, img.width, img.height);
      else if (mode === 'blur') {
        ctx.save();
        ctx.filter = `blur(${Math.max(4, blockSize)}px)`;
        ctx.drawImage(img.element, 0, 0);
        ctx.restore();
      }
      return;
    }

    for (const b of allBoxes) {
      const rx = Math.max(0, Math.min(b.x, b.x + b.w));
      const ry = Math.max(0, Math.min(b.y, b.y + b.h));
      const rw = Math.abs(b.w);
      const rh = Math.abs(b.h);
      if (rw < 2 || rh < 2) continue;

      if (mode === 'solid') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(rx, ry, rw, rh);
      } else if (mode === 'pixelate') {
        applyPixelate(rx, ry, rw, rh);
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.filter = `blur(${Math.max(6, blockSize)}px)`;
        ctx.drawImage(img.element, 0, 0);
        ctx.restore();
      }
    }
  };

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const all = currentBox ? [...boxes, currentBox] : boxes;
    drawCanvas(canvasRef.current, source, all);
  }, [source, boxes, currentBox, mode, blockSize, fullImage]);

  const toCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * c.width),
      y: Math.round(((e.clientY - rect.top) / rect.height) * c.height),
    };
  };

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title={defaultMode === 'pixelate' ? 'Drop an image to pixelate' : 'Drop an image to redact sensitive areas'}
        subtitle="Draw boxes to black out, blur, or pixelate regions locally"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Redaction Style</FieldLabel>
          <div className="grid grid-cols-3 gap-1.5">
            {(['solid', 'pixelate', 'blur'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className="h-8 rounded-lg border text-[12px] capitalize cursor-pointer"
                style={{
                  backgroundColor: mode === m ? 'var(--accent-soft)' : 'var(--bg-raised)',
                  borderColor: mode === m ? 'var(--accent)' : 'var(--border-hairline)',
                  color: mode === m ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
          <input type="checkbox" checked={fullImage} onChange={(e) => setFullImage(e.target.checked)} className="accent-[var(--accent)]" />
          Apply to entire image
        </label>

        {mode !== 'solid' && (
          <div>
            <FieldLabel>Block / Blur Strength ({blockSize}px)</FieldLabel>
            <input
              type="range"
              min={4}
              max={64}
              value={blockSize}
              onChange={(e) => setBlockSize(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        )}

        {!fullImage && (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={boxes.length === 0}
              onClick={() => setBoxes((b) => b.slice(0, -1))}
              className="flex-1 h-8 rounded-lg border text-[12px] inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <Undo2 size={13} /> Undo Box
            </button>
            <button
              type="button"
              disabled={boxes.length === 0}
              onClick={() => setBoxes([])}
              className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              Clear
            </button>
          </div>
        )}

        <DownloadButton
          label="Download PNG"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `${stripExtension(source.file.name)}-${defaultMode}.png`);
          }}
        />
      </PanelCard>

      <PanelCard className="lg:col-span-2 space-y-2">
        <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
          {fullImage ? 'Full image mode active' : 'Click and drag on the image to draw redaction/pixelation boxes'}
        </p>
        <div className="rounded-lg border overflow-hidden flex justify-center p-2" style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }}>
          <canvas
            ref={canvasRef}
            className="max-h-[480px] max-w-full cursor-crosshair"
            onMouseDown={(e) => {
              if (fullImage) return;
              const p = toCanvasCoords(e);
              setDragStart(p);
              setCurrentBox({ x: p.x, y: p.y, w: 0, h: 0 });
            }}
            onMouseMove={(e) => {
              if (!dragStart) return;
              const p = toCanvasCoords(e);
              setCurrentBox({ x: dragStart.x, y: dragStart.y, w: p.x - dragStart.x, h: p.y - dragStart.y });
            }}
            onMouseUp={() => {
              if (currentBox && Math.abs(currentBox.w) > 3 && Math.abs(currentBox.h) > 3) {
                setBoxes((b) => [...b, currentBox]);
              }
              setDragStart(null);
              setCurrentBox(null);
            }}
          />
        </div>
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Image Watermark                                                         */
/* -------------------------------------------------------------------------- */
export function ImageWatermark({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [text, setText] = useState('© Adyber Studio');
  const [fontSize, setFontSize] = useState(36);
  const [opacity, setOpacity] = useState(45);
  const [color, setColor] = useState('#ffffff');
  const [position, setPosition] = useState<'br' | 'bl' | 'tr' | 'tl' | 'center' | 'tile'>('br');
  const [angle, setAngle] = useState(-25);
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
    const run = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(source.element, 0, 0);

      ctx.save();
      ctx.globalAlpha = opacity / 100;
      ctx.fillStyle = color;
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 4;

      const pad = Math.max(20, fontSize);
      if (position === 'tile') {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const stepX = Math.max(180, ctx.measureText(text).width + 80);
        const stepY = Math.max(120, fontSize * 3.5);
        for (let y = 0; y < source.height + stepY; y += stepY) {
          for (let x = 0; x < source.width + stepX; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((angle * Math.PI) / 180);
            ctx.fillText(text, 0, 0);
            ctx.restore();
          }
        }
      } else {
        let tx = source.width / 2;
        let ty = source.height / 2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (position === 'tl') {
          tx = pad;
          ty = pad;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
        } else if (position === 'tr') {
          tx = source.width - pad;
          ty = pad;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
        } else if (position === 'bl') {
          tx = pad;
          ty = source.height - pad;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'bottom';
        } else if (position === 'br') {
          tx = source.width - pad;
          ty = source.height - pad;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
        }
        ctx.fillText(text, tx, ty);
      }
      ctx.restore();

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [source, text, fontSize, opacity, color, position, angle]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to add a watermark"
        subtitle="Positioned or tiled text watermark with custom opacity and color"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-3.5">
        <div>
          <FieldLabel>Watermark Text</FieldLabel>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <FieldLabel>Position</FieldLabel>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              ['tl', 'Top Left'],
              ['tr', 'Top Right'],
              ['center', 'Center'],
              ['bl', 'Bottom Left'],
              ['br', 'Bottom Right'],
              ['tile', 'Tiled'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPosition(id)}
                className="h-7 rounded border text-[11px] cursor-pointer"
                style={{
                  backgroundColor: position === id ? 'var(--accent-soft)' : 'var(--bg-raised)',
                  borderColor: position === id ? 'var(--accent)' : 'var(--border-hairline)',
                  color: position === id ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <FieldLabel>Font Size ({fontSize}px)</FieldLabel>
          <input type="range" min={12} max={140} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <FieldLabel>Opacity ({opacity}%)</FieldLabel>
          <input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        {position === 'tile' && (
          <div>
            <FieldLabel>Tile Angle ({angle}°)</FieldLabel>
            <input type="range" min={-60} max={60} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
        )}
        <div className="flex items-center justify-between">
          <FieldLabel>Color</FieldLabel>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
        </div>
        <DownloadButton
          disabled={!outputBlob}
          label="Download PNG"
          onClick={() => {
            if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-watermarked.png`);
          }}
        />
      </PanelCard>
      <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
        {previewUrl && <img src={previewUrl} alt="Watermarked" className="max-h-[460px] max-w-full object-contain rounded" />}
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Image Border & Rounded Corners                                          */
/* -------------------------------------------------------------------------- */
export function ImageBorderRounded({
  initialFile,
  onStatusChange,
  mode = 'border',
}: ToolProps & { mode?: 'border' | 'rounded' }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [borderWidth, setBorderWidth] = useState(mode === 'border' ? 24 : 0);
  const [borderColor, setBorderColor] = useState('#ffffff');
  const [radius, setRadius] = useState(mode === 'rounded' ? 32 : 0);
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
    const run = async () => {
      const w = source.width + borderWidth * 2;
      const h = source.height + borderWidth * 2;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const r = Math.min(radius, Math.min(w, h) / 2);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, r);
      ctx.clip();

      if (borderWidth > 0) {
        ctx.fillStyle = borderColor;
        ctx.fillRect(0, 0, w, h);
      }

      if (r > 0 && borderWidth === 0) {
        ctx.drawImage(source.element, 0, 0);
      } else {
        ctx.drawImage(source.element, borderWidth, borderWidth);
      }
      ctx.restore();

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [source, borderWidth, borderColor, radius]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title={mode === 'rounded' ? 'Drop an image to round corners' : 'Drop an image to add a border'}
        subtitle="Outputs crisp transparent PNG with custom corner radius and frame"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Border Width ({borderWidth}px)</FieldLabel>
          <input type="range" min={0} max={120} value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <FieldLabel>Corner Radius ({radius}px)</FieldLabel>
          <input type="range" min={0} max={240} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div className="flex items-center justify-between">
          <FieldLabel>Border Color</FieldLabel>
          <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
        </div>
        <DownloadButton
          disabled={!outputBlob}
          label="Download PNG"
          onClick={() => {
            if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-${mode}.png`);
          }}
        />
      </PanelCard>
      <PanelCard className="lg:col-span-2 flex items-center justify-center p-4" >
        <div className="rounded-lg p-4 w-full flex justify-center" style={CHECKERBOARD_STYLE}>
          {previewUrl && <img src={previewUrl} alt="Framed" className="max-h-[440px] max-w-full object-contain" />}
        </div>
      </PanelCard>
    </div>
  );
}
