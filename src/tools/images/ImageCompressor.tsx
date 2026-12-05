import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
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

type CompressFormat = 'image/webp' | 'image/jpeg' | 'image/png';

export function ImageCompressor({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [format, setFormat] = useState<CompressFormat>('image/webp');
  const [quality, setQuality] = useState(82);
  const [maxWidth, setMaxWidth] = useState<number>(0);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const loaded = await loadImageFile(file);
      setSource((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return loaded;
      });
      if (file.type === 'image/jpeg') setFormat('image/jpeg');
      else if (file.type === 'image/png') setFormat('image/webp');
      onStatusChange?.(`Loaded ${file.name} (${loaded.width}x${loaded.height})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load image');
    }
  };

  useEffect(() => {
    if (initialFile) {
      void handleFiles([initialFile]);
    }
  }, [initialFile]);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    setProcessing(true);

    const run = async () => {
      try {
        const targetW =
          maxWidth > 0 && maxWidth < source.width ? maxWidth : source.width;
        const scale = targetW / source.width;
        const targetH = Math.max(1, Math.round(source.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');

        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.drawImage(source.element, 0, 0, targetW, targetH);

        const q = format === 'image/png' ? undefined : quality / 100;
        const blob = await canvasToBlob(canvas, format, q);
        if (cancelled) return;

        const nextUrl = URL.createObjectURL(blob);
        setOutputBlob(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });

        const savings =
          source.file.size > 0
            ? Math.round(((source.file.size - blob.size) / source.file.size) * 100)
            : 0;
        onStatusChange?.(
          `Compressed: ${formatBytes(source.file.size)} -> ${formatBytes(blob.size)} (${savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`})`,
        );
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Compression failed');
        }
      } finally {
        if (!cancelled) setProcessing(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [source, format, quality, maxWidth]);

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  const savingsPct =
    source && outputBlob && source.file.size > 0
      ? Math.round(((source.file.size - outputBlob.size) / source.file.size) * 100)
      : 0;

  const handleDownload = () => {
    if (!outputBlob || !source) return;
    const ext = extForMime(format);
    downloadBlob(outputBlob, `${stripExtension(source.file.name)}-compressed.${ext}`);
  };

  if (!source) {
    return (
      <div className="space-y-4">
        <FileDropZone
          accept="image/*"
          onFiles={handleFiles}
          title="Drop an image to compress"
          subtitle="Supports PNG, JPEG, WebP, GIF, AVIF, BMP — processed locally in your browser"
        />
        {error && (
          <p className="text-[13px]" style={{ color: 'var(--negative)' }}>
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PanelCard className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Compression settings
            </span>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(source.url);
                setSource(null);
                setOutputBlob(null);
              }}
              className="inline-flex items-center gap-1 text-[12px] cursor-pointer hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              <RefreshCw size={12} strokeWidth={1.5} />
              Replace
            </button>
          </div>

          <div>
            <FieldLabel>Output format</FieldLabel>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { value: 'image/webp', label: 'WebP' },
                  { value: 'image/jpeg', label: 'JPEG' },
                  { value: 'image/png', label: 'PNG' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormat(opt.value)}
                  className="h-8 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      format === opt.value ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    borderColor:
                      format === opt.value ? 'var(--accent)' : 'var(--border-hairline)',
                    color: format === opt.value ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <FieldLabel>Quality</FieldLabel>
              <span
                className="text-[12px] font-medium tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {format === 'image/png' ? 'Lossless' : `${quality}%`}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={quality}
              disabled={format === 'image/png'}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-[var(--accent)] cursor-pointer disabled:opacity-40"
            />
          </div>

          <div>
            <FieldLabel>Max width (px, 0 = original {source.width}px)</FieldLabel>
            <input
              type="number"
              min={0}
              max={source.width}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-8 px-2.5 rounded-lg border text-[13px] tabular-nums"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div
            className="rounded-lg p-3 space-y-2 border"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center justify-between text-[12px]">
              <span style={{ color: 'var(--text-secondary)' }}>Original</span>
              <span className="tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
                {formatBytes(source.file.size)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[12px]">
              <span style={{ color: 'var(--text-secondary)' }}>Compressed</span>
              <span className="tabular-nums font-medium" style={{ color: 'var(--text-primary)' }}>
                {outputBlob ? formatBytes(outputBlob.size) : '...'}
              </span>
            </div>
            <div
              className="pt-1.5 border-t flex items-center justify-between text-[12px]"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Savings</span>
              <span
                className="tabular-nums font-semibold"
                style={{
                  color: savingsPct >= 0 ? 'var(--positive)' : 'var(--warning)',
                }}
              >
                {savingsPct >= 0 ? `${savingsPct}% smaller` : `${Math.abs(savingsPct)}% larger`}
              </span>
            </div>
          </div>

          <DownloadButton
            onClick={handleDownload}
            disabled={!outputBlob || processing}
            label={processing ? 'Compressing...' : `Download ${extForMime(format).toUpperCase()}`}
          />
        </PanelCard>

        <PanelCard className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              {source.file.name}
            </span>
            <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {source.width} x {source.height} px
            </span>
          </div>
          <div
            className="flex-1 min-h-[320px] rounded-lg border flex items-center justify-center overflow-hidden p-4"
            style={{ ...CHECKERBOARD_STYLE, borderColor: 'var(--border-hairline)' }}
          >
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Compressed preview"
                className="max-w-full max-h-[420px] object-contain rounded"
              />
            )}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
