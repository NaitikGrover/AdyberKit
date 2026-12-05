import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
  DownloadButton,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import {
  canvasToBlob,
  downloadBlob,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function ImageMetadata({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [cleanedBlob, setCleanedBlob] = useState<Blob | null>(null);
  const [stripping, setStripping] = useState(false);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const loaded = await loadImageFile(file);
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return loaded;
    });
    setCleanedBlob(null);
    onStatusChange?.(`Inspected ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const stripMetadata = async () => {
    if (!source) return;
    setStripping(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(source.element, 0, 0);
      const targetMime =
        source.file.type === 'image/jpeg'
          ? 'image/jpeg'
          : source.file.type === 'image/webp'
            ? 'image/webp'
            : 'image/png';
      const blob = await canvasToBlob(canvas, targetMime, 0.95);
      setCleanedBlob(blob);
      onStatusChange?.(`Stripped metadata (${formatBytes(blob.size)})`);
    } finally {
      setStripping(false);
    }
  };

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to inspect properties and strip EXIF metadata"
        subtitle="Re-encodes via Canvas to remove all EXIF, GPS, and camera tags locally"
      />
    );
  }

  const divisor = gcd(source.width, source.height);
  const ratio = `${source.width / divisor}:${source.height / divisor}`;
  const megapixels = ((source.width * source.height) / 1_000_000).toFixed(2);
  const summaryText = [
    `File: ${source.file.name}`,
    `MIME: ${source.file.type || 'unknown'}`,
    `Size: ${formatBytes(source.file.size)} (${source.file.size} bytes)`,
    `Dimensions: ${source.width} x ${source.height} px (${megapixels} MP)`,
    `Aspect Ratio: ${ratio}`,
    `Last Modified: ${new Date(source.file.lastModified).toISOString()}`,
  ].join('\n');

  const rows = [
    { label: 'File name', value: source.file.name },
    { label: 'MIME type', value: source.file.type || 'Unknown' },
    { label: 'File size', value: `${formatBytes(source.file.size)} (${source.file.size.toLocaleString()} B)` },
    { label: 'Dimensions', value: `${source.width} x ${source.height} px` },
    { label: 'Megapixels', value: `${megapixels} MP` },
    { label: 'Aspect ratio', value: ratio },
    { label: 'Last modified', value: new Date(source.file.lastModified).toLocaleString() },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Image properties
          </span>
          <CopyButton text={summaryText} label="Copy info" />
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {rows.map((r) => (
            <div
              key={r.label}
              className="py-2 flex items-center justify-between gap-4 text-[12px]"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>{r.label}</span>
              <span
                className="font-medium tabular-nums text-right truncate max-w-[220px]"
                style={{ color: 'var(--text-primary)' }}
              >
                {r.value}
              </span>
            </div>
          ))}
        </div>

        <div
          className="rounded-lg p-3 border space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-raised)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2 text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
            <ShieldCheck size={15} strokeWidth={1.5} style={{ color: 'var(--positive)' }} />
            <span>Strip EXIF, GPS & camera metadata</span>
          </div>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            Drawing the image onto a clean canvas produces a fresh file with zero embedded EXIF or location tags.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={stripMetadata}
              disabled={stripping}
              className="h-8 px-3 rounded-lg text-[12px] font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {stripping ? 'Stripping...' : 'Strip metadata now'}
            </button>
            {cleanedBlob && (
              <DownloadButton
                primary={false}
                onClick={() =>
                  downloadBlob(
                    cleanedBlob,
                    `${stripExtension(source.file.name)}-clean.${
                      source.file.type === 'image/jpeg'
                        ? 'jpg'
                        : source.file.type === 'image/webp'
                          ? 'webp'
                          : 'png'
                    }`,
                  )
                }
                label={`Download clean (${formatBytes(cleanedBlob.size)})`}
              />
            )}
          </div>
        </div>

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
          Inspect another image
        </button>
      </PanelCard>

      <PanelCard className="lg:col-span-7 flex items-center justify-center min-h-[300px]">
        <img
          src={source.url}
          alt={source.file.name}
          className="max-w-full max-h-[420px] object-contain rounded"
        />
      </PanelCard>
    </div>
  );
}
