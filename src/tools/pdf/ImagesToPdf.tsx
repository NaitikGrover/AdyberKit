import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { PDFDocument, PageSizes } from 'pdf-lib';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import { downloadPdfBytes } from './helpers';

type PageSizeOption = 'a4' | 'letter' | 'fit';

interface ImageEntry {
  id: string;
  file: File;
  previewUrl: string;
}

export function ImagesToPdf({ initialFile, onStatusChange }: ToolProps) {
  const [items, setItems] = useState<ImageEntry[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [margin, setMargin] = useState(24);
  const [building, setBuilding] = useState(false);

  const addFiles = (files: File[]) => {
    const entries = files.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setItems((prev) => {
      const next = [...prev, ...entries];
      onStatusChange?.(`${next.length} image${next.length === 1 ? '' : 's'} queued`);
      return next;
    });
  };

  useEffect(() => {
    if (initialFile) addFiles([initialFile]);
  }, [initialFile]);

  const move = (index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const remove = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const toPngBytes = async (file: File): Promise<ArrayBuffer> => {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode image'));
        el.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png'),
      );
      return await blob.arrayBuffer();
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleBuild = async () => {
    if (items.length === 0) return;
    setBuilding(true);
    try {
      const pdf = await PDFDocument.create();
      for (const entry of items) {
        const isJpeg = entry.file.type === 'image/jpeg';
        const isPng = entry.file.type === 'image/png';
        const embedded = isJpeg
          ? await pdf.embedJpg(await entry.file.arrayBuffer())
          : isPng
            ? await pdf.embedPng(await entry.file.arrayBuffer())
            : await pdf.embedPng(await toPngBytes(entry.file));

        if (pageSize === 'fit') {
          const page = pdf.addPage([embedded.width + margin * 2, embedded.height + margin * 2]);
          page.drawImage(embedded, {
            x: margin,
            y: margin,
            width: embedded.width,
            height: embedded.height,
          });
        } else {
          const [pw, ph] = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
          const page = pdf.addPage([pw, ph]);
          const availW = Math.max(10, pw - margin * 2);
          const availH = Math.max(10, ph - margin * 2);
          const scale = Math.min(availW / embedded.width, availH / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          page.drawImage(embedded, {
            x: (pw - drawW) / 2,
            y: (ph - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }

      const bytes = await pdf.save();
      downloadPdfBytes(bytes, 'images.pdf');
      onStatusChange?.(`Created PDF with ${items.length} page(s)`);
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*"
        multiple
        compact={items.length > 0}
        onFiles={addFiles}
        title={items.length > 0 ? 'Add more images' : 'Drop PNG, JPEG, or WebP images'}
        subtitle="Combine multiple images into a single PDF document locally"
      />

      {items.length > 0 && (
        <PanelCard className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <FieldLabel>Page size</FieldLabel>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'a4', label: 'A4' },
                    { id: 'letter', label: 'Letter' },
                    { id: 'fit', label: 'Fit to image' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPageSize(opt.id)}
                    className="h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer"
                    style={{
                      backgroundColor:
                        pageSize === opt.id ? 'var(--accent-soft)' : 'var(--bg-raised)',
                      borderColor:
                        pageSize === opt.id ? 'var(--accent)' : 'var(--border-hairline)',
                      color: pageSize === opt.id ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-40">
              <div className="flex justify-between">
                <FieldLabel>Margin</FieldLabel>
                <span className="text-[12px] tabular-nums">{margin}pt</span>
              </div>
              <input
                type="range"
                min={0}
                max={72}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>

            <DownloadButton
              onClick={handleBuild}
              disabled={building}
              label={building ? 'Building PDF...' : `Export PDF (${items.length})`}
            />
          </div>

          <div className="divide-y border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="py-2 flex items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-10 h-10 rounded object-cover border shrink-0"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {item.file.name}
                    </p>
                    <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      Page {idx + 1} · {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-30"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ArrowUp size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-30"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ArrowDown size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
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
