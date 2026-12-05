import { useEffect, useState } from 'react';
import { FlipHorizontal, FlipVertical, Lock, RotateCw, Unlock } from 'lucide-react';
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

const PRESETS = [
  { label: '1080p', w: 1920, h: 1080 },
  { label: 'Square 1080', w: 1080, h: 1080 },
  { label: 'OG 1200x630', w: 1200, h: 630 },
  { label: 'Avatar 512', w: 512, h: 512 },
];

export function ImageResizer({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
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
    setWidth(loaded.width);
    setHeight(loaded.height);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    onStatusChange?.(`Loaded ${file.name} (${loaded.width}x${loaded.height})`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const handleWidthChange = (nextW: number) => {
    const w = Math.max(1, nextW);
    setWidth(w);
    if (lockAspect && source) {
      setHeight(Math.max(1, Math.round((w * source.height) / source.width)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const h = Math.max(1, nextH);
    setHeight(h);
    if (lockAspect && source) {
      setWidth(Math.max(1, Math.round((h * source.width) / source.height)));
    }
  };

  useEffect(() => {
    if (!source || width <= 0 || height <= 0) return;
    let cancelled = false;

    const render = async () => {
      const swap = rotation === 90 || rotation === 270;
      const canvas = document.createElement('canvas');
      canvas.width = swap ? height : width;
      canvas.height = swap ? width : height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(source.element, -width / 2, -height / 2, width, height);
      ctx.restore();

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      onStatusChange?.(`Output ${canvas.width} x ${canvas.height} px`);
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [source, width, height, rotation, flipH, flipV]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to resize, rotate, or flip"
        subtitle="Exact pixel dimensions, aspect ratio lock, presets, and 90-degree rotation"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-4 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel>Width (px)</FieldLabel>
            <input
              type="number"
              min={1}
              max={8000}
              value={width}
              onChange={(e) => handleWidthChange(Number(e.target.value) || 1)}
              className="w-full h-8 px-2.5 rounded-lg border text-[13px] tabular-nums"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div>
            <FieldLabel>Height (px)</FieldLabel>
            <input
              type="number"
              min={1}
              max={8000}
              value={height}
              onChange={(e) => handleHeightChange(Number(e.target.value) || 1)}
              className="w-full h-8 px-2.5 rounded-lg border text-[13px] tabular-nums"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setLockAspect((v) => !v)}
          className="w-full h-8 px-3 rounded-lg border flex items-center justify-center gap-1.5 text-[12px] font-medium cursor-pointer"
          style={{
            backgroundColor: lockAspect ? 'var(--accent-soft)' : 'var(--bg-raised)',
            borderColor: lockAspect ? 'var(--accent)' : 'var(--border-hairline)',
            color: lockAspect ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          {lockAspect ? <Lock size={13} strokeWidth={1.5} /> : <Unlock size={13} strokeWidth={1.5} />}
          <span>{lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}</span>
        </button>

        <div>
          <FieldLabel>Presets</FieldLabel>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setLockAspect(false);
                  setWidth(p.w);
                  setHeight(p.h);
                }}
                className="h-8 px-2.5 rounded-lg border text-[12px] font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Transform</FieldLabel>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
              className="h-8 rounded-lg border flex items-center justify-center gap-1 text-[12px] cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCw size={13} strokeWidth={1.5} />
              <span>{rotation}°</span>
            </button>
            <button
              type="button"
              onClick={() => setFlipH((v) => !v)}
              className="h-8 rounded-lg border flex items-center justify-center gap-1 text-[12px] cursor-pointer"
              style={{
                backgroundColor: flipH ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: flipH ? 'var(--accent)' : 'var(--border-hairline)',
                color: flipH ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <FlipHorizontal size={13} strokeWidth={1.5} />
              <span>Flip H</span>
            </button>
            <button
              type="button"
              onClick={() => setFlipV((v) => !v)}
              className="h-8 rounded-lg border flex items-center justify-center gap-1 text-[12px] cursor-pointer"
              style={{
                backgroundColor: flipV ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: flipV ? 'var(--accent)' : 'var(--border-hairline)',
                color: flipV ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <FlipVertical size={13} strokeWidth={1.5} />
              <span>Flip V</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <DownloadButton
            onClick={() =>
              outputBlob &&
              downloadBlob(outputBlob, `${stripExtension(source.file.name)}-${width}x${height}.png`)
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
            New image
          </button>
        </div>
      </PanelCard>

      <PanelCard className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--text-muted)' }}>
          <span>Original: {source.width} x {source.height} px</span>
          <span className="tabular-nums">
            Output: {rotation === 90 || rotation === 270 ? height : width} x{' '}
            {rotation === 90 || rotation === 270 ? width : height} px
          </span>
        </div>
        <div
          className="flex-1 min-h-[320px] rounded-lg border flex items-center justify-center p-4 overflow-hidden"
          style={{ ...CHECKERBOARD_STYLE, borderColor: 'var(--border-hairline)' }}
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Resized preview"
              className="max-w-full max-h-[420px] object-contain rounded"
            />
          )}
        </div>
      </PanelCard>
    </div>
  );
}
