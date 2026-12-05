import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

const EXIF_TAGS: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'DateTime',
  0x829a: 'Exposure Time',
  0x829d: 'F-Number',
  0x8827: 'ISO Speed',
  0x9003: 'DateTime Original',
  0x920a: 'Focal Length',
  0xa405: 'Focal Length (35mm)',
  0x8825: 'GPS IFD Pointer',
};

function parseJpegExif(buf: ArrayBuffer): Record<string, string> {
  const view = new DataView(buf);
  const tags: Record<string, string> = {};
  if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) return tags;

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffda || marker === 0xffd9) break;
    const len = view.getUint16(offset, false);
    if (marker === 0xffe1 && len > 8) {
      const exifHdr = String.fromCharCode(
        view.getUint8(offset + 2),
        view.getUint8(offset + 3),
        view.getUint8(offset + 4),
        view.getUint8(offset + 5)
      );
      if (exifHdr === 'Exif') {
        const tiffStart = offset + 8;
        const little = view.getUint16(tiffStart, false) === 0x4949;
        const ifdOffset = view.getUint32(tiffStart + 4, little);
        const readIfd = (dirStart: number) => {
          if (dirStart + 2 > view.byteLength) return;
          const entries = view.getUint16(dirStart, little);
          for (let i = 0; i < entries; i++) {
            const entryOff = dirStart + 2 + i * 12;
            if (entryOff + 12 > view.byteLength) break;
            const tag = view.getUint16(entryOff, little);
            const type = view.getUint16(entryOff + 2, little);
            const count = view.getUint32(entryOff + 4, little);
            const valOff = count * (type === 5 ? 8 : type === 3 ? 2 : type === 4 ? 4 : 1) > 4
              ? tiffStart + view.getUint32(entryOff + 8, little)
              : entryOff + 8;
            if (tag === 0x8769) {
              readIfd(tiffStart + view.getUint32(entryOff + 8, little));
              continue;
            }
            const label = EXIF_TAGS[tag];
            if (!label) continue;
            if (type === 2 && valOff + count <= view.byteLength) {
              let str = '';
              for (let c = 0; c < count - 1; c++) {
                const ch = view.getUint8(valOff + c);
                if (ch === 0) break;
                str += String.fromCharCode(ch);
              }
              if (str.trim()) tags[label] = str.trim();
            } else if (type === 3 && valOff + 2 <= view.byteLength) {
              tags[label] = String(view.getUint16(valOff, little));
            } else if (type === 4 && valOff + 4 <= view.byteLength) {
              tags[label] = String(view.getUint32(valOff, little));
            } else if (type === 5 && valOff + 8 <= view.byteLength) {
              const num = view.getUint32(valOff, little);
              const den = view.getUint32(valOff + 4, little) || 1;
              tags[label] = den === 1 ? String(num) : `${num}/${den} (${(num / den).toFixed(2)})`;
            }
          }
        };
        readIfd(tiffStart + ifdOffset);
      }
      break;
    }
    offset += len;
  }
  return tags;
}

function stripJpegMetadata(buf: ArrayBuffer): Blob | null {
  const view = new DataView(buf);
  if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) return null;
  const chunks: Uint8Array[] = [new Uint8Array([0xff, 0xd8])];
  const bytes = new Uint8Array(buf);
  let offset = 2;
  while (offset + 2 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    if (marker === 0xffda) {
      chunks.push(bytes.slice(offset));
      break;
    }
    if (marker === 0xffd9) {
      chunks.push(bytes.slice(offset, offset + 2));
      break;
    }
    const len = view.getUint16(offset + 2, false);
    // Strip APP1..APP15 and COM segments (keep APP0 JFIF)
    const isMetadata = (marker >= 0xffe1 && marker <= 0xffef) || marker === 0xfffe;
    if (!isMetadata) {
      chunks.push(bytes.slice(offset, offset + 2 + len));
    }
    offset += 2 + len;
  }
  return new Blob(chunks as unknown as BlobPart[], { type: 'image/jpeg' });
}

export function ExifViewerTool({ initialFile, onStatusChange }: ToolProps) {
  const [meta, setMeta] = useState<{ name: string; size: number; dims: string; tags: Record<string, string> } | null>(null);

  const inspect = async (file: File) => {
    const buf = await file.arrayBuffer();
    const tags = parseJpegExif(buf);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setMeta({
        name: file.name,
        size: file.size,
        dims: `${img.naturalWidth} × ${img.naturalHeight}`,
        tags,
      });
      onStatusChange?.(`Read ${Object.keys(tags).length} EXIF tag(s) from ${file.name}`);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setMeta({ name: file.name, size: file.size, dims: 'Unknown', tags });
    };
    img.src = url;
  };

  useEffect(() => {
    if (initialFile && initialFile.type.startsWith('image/')) void inspect(initialFile);
  }, [initialFile]);

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*"
        onFiles={(files) => files[0] && void inspect(files[0])}
        title="Drop a JPEG or photo to inspect EXIF metadata"
        subtitle="Reads camera model, exposure, ISO, timestamps, and GPS presence locally"
      />
      {meta && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{meta.name}</span>
            <span className="font-mono" style={{ color: 'var(--text-muted)' }}>
              {meta.dims} · {formatBytes(meta.size)}
            </span>
          </div>
          {Object.keys(meta.tags).length === 0 ? (
            <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              No EXIF metadata tags found in this image.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(meta.tags).map(([k, v]) => (
                <div key={k} className="p-2.5 rounded-lg border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>{k}</div>
                  <div className="font-mono" style={{ color: 'var(--text-primary)' }}>{v}</div>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      )}
    </div>
  );
}

export function ExifRemoverTool({ initialFile, onStatusChange }: ToolProps) {
  const [result, setResult] = useState<{ name: string; origSize: number; cleanBlob: Blob } | null>(null);

  const clean = async (file: File) => {
    const buf = await file.arrayBuffer();
    const strippedJpeg = stripJpegMetadata(buf);
    if (strippedJpeg) {
      setResult({ name: `clean-${file.name}`, origSize: file.size, cleanBlob: strippedJpeg });
      onStatusChange?.(`Stripped EXIF from ${file.name}`);
      return;
    }
    // Fallback for PNG/WebP via clean Canvas re-encode
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d')?.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return;
        setResult({ name: `clean-${file.name}`, origSize: file.size, cleanBlob: blob });
        onStatusChange?.(`Stripped metadata from ${file.name}`);
      }, file.type || 'image/png');
    };
    img.src = url;
  };

  useEffect(() => {
    if (initialFile && initialFile.type.startsWith('image/')) void clean(initialFile);
  }, [initialFile]);

  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(result.cleanBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*"
        onFiles={(files) => files[0] && void clean(files[0])}
        title="Drop an image to strip EXIF & GPS metadata"
        subtitle="Losslessly removes JPEG APP1–APP15 segments or re-encodes PNG/WebP cleanly"
      />
      {result && (
        <PanelCard className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[var(--positive)]" />
            <div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Metadata removed: {result.name}
              </div>
              <div className="text-[12px] font-mono" style={{ color: 'var(--text-muted)' }}>
                {formatBytes(result.origSize)} → {formatBytes(result.cleanBlob.size)}
              </div>
            </div>
          </div>
          <DownloadButton onClick={download} label="Download Clean Image" />
        </PanelCard>
      )}
    </div>
  );
}
