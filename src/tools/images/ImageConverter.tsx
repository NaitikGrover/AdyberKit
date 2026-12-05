import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import {
  canvasToBlob,
  downloadBlob,
  loadImageFile,
  stripExtension,
} from './helpers';

type TargetFormat = 'png' | 'jpeg' | 'webp' | 'bmp' | 'ico-png';

interface ConvertedItem {
  id: string;
  originalName: string;
  originalSize: number;
  width: number;
  height: number;
  outputBlob: Blob;
  outputName: string;
  previewUrl: string;
}

const FORMAT_OPTIONS: { id: TargetFormat; label: string; mime: string; ext: string; size?: number }[] = [
  { id: 'png', label: 'PNG', mime: 'image/png', ext: 'png' },
  { id: 'jpeg', label: 'JPEG', mime: 'image/jpeg', ext: 'jpg' },
  { id: 'webp', label: 'WebP', mime: 'image/webp', ext: 'webp' },
  { id: 'bmp', label: 'BMP', mime: 'image/bmp', ext: 'bmp' },
  { id: 'ico-png', label: 'ICO-sized PNG (256x256)', mime: 'image/png', ext: 'png', size: 256 },
];

export function ImageConverter({ initialFile, onStatusChange }: ToolProps) {
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<TargetFormat>('png');
  const [quality, setQuality] = useState(92);
  const [items, setItems] = useState<ConvertedItem[]>([]);
  const [converting, setConverting] = useState(false);

  const addFiles = (files: File[]) => {
    setSourceFiles((prev) => [...prev, ...files]);
  };

  useEffect(() => {
    if (initialFile) {
      setSourceFiles([initialFile]);
    }
  }, [initialFile]);

  useEffect(() => {
    if (sourceFiles.length === 0) {
      setItems([]);
      return;
    }

    let cancelled = false;
    setConverting(true);

    const convertAll = async () => {
      const opt = FORMAT_OPTIONS.find((o) => o.id === target) ?? FORMAT_OPTIONS[0];
      const nextItems: ConvertedItem[] = [];

      for (let i = 0; i < sourceFiles.length; i++) {
        const file = sourceFiles[i];
        try {
          const loaded = await loadImageFile(file);
          const w = opt.size ?? loaded.width;
          const h = opt.size ?? loaded.height;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          if (opt.mime === 'image/jpeg' || opt.mime === 'image/bmp') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(loaded.element, 0, 0, w, h);
          URL.revokeObjectURL(loaded.url);

          const q = opt.mime === 'image/jpeg' || opt.mime === 'image/webp' ? quality / 100 : undefined;
          let blob: Blob;
          try {
            blob = await canvasToBlob(canvas, opt.mime, q);
          } catch {
            blob = await canvasToBlob(canvas, 'image/png');
          }

          const previewUrl = URL.createObjectURL(blob);
          nextItems.push({
            id: `${file.name}-${i}-${file.size}`,
            originalName: file.name,
            originalSize: file.size,
            width: w,
            height: h,
            outputBlob: blob,
            outputName: `${stripExtension(file.name)}${opt.size ? '-256' : ''}.${opt.ext}`,
            previewUrl,
          });
        } catch {
          // Skip unreadable files
        }
      }

      if (cancelled) {
        nextItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        return;
      }

      setItems((prev) => {
        prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        return nextItems;
      });
      setConverting(false);
      onStatusChange?.(`Converted ${nextItems.length} image${nextItems.length === 1 ? '' : 's'} to ${opt.label}`);
    };

    void convertAll();
    return () => {
      cancelled = true;
    };
  }, [sourceFiles, target, quality]);

  const removeFile = (index: number) => {
    setSourceFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const downloadAll = () => {
    items.forEach((item) => downloadBlob(item.outputBlob, item.outputName));
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*"
        multiple
        compact={sourceFiles.length > 0}
        onFiles={addFiles}
        title={sourceFiles.length > 0 ? 'Add more images to batch convert' : 'Drop images to convert'}
        subtitle="Supports PNG, JPEG, WebP, GIF, SVG, BMP — single or batch"
      />

      {sourceFiles.length > 0 && (
        <PanelCard className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-[240px]">
              <FieldLabel>Target format</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTarget(opt.id)}
                    className="h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer"
                    style={{
                      backgroundColor:
                        target === opt.id ? 'var(--accent-soft)' : 'var(--bg-raised)',
                      borderColor:
                        target === opt.id ? 'var(--accent)' : 'var(--border-hairline)',
                      color: target === opt.id ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {(target === 'jpeg' || target === 'webp') && (
              <div className="w-44">
                <div className="flex items-center justify-between mb-1">
                  <FieldLabel>Quality</FieldLabel>
                  <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {quality}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSourceFiles([])}
                className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                Clear all
              </button>
              <DownloadButton
                onClick={downloadAll}
                disabled={converting || items.length === 0}
                label={items.length > 1 ? `Download all (${items.length})` : 'Download'}
              />
            </div>
          </div>

          <div className="divide-y border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.previewUrl}
                    alt={item.outputName}
                    className="w-10 h-10 rounded object-cover border shrink-0"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                  <div className="min-w-0">
                    <p
                      className="text-[13px] font-medium truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.outputName}
                    </p>
                    <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {item.width} x {item.height} px · {formatBytes(item.originalSize)} →{' '}
                      {formatBytes(item.outputBlob.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <DownloadButton
                    primary={false}
                    onClick={() => downloadBlob(item.outputBlob, item.outputName)}
                    label="Save"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove ${item.originalName}`}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      )}
    </div>
  );
}
