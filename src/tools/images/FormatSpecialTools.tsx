import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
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
  encodeGif,
  encodeIco,
  extractGifFrames,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

/* -------------------------------------------------------------------------- */
/* 1. Parameterized Format Converter (JPG/PNG/WebP/AVIF/BMP/GIF/SVG -> Target)*/
/* -------------------------------------------------------------------------- */
export type ConvertTarget = 'png' | 'jpeg' | 'webp' | 'bmp' | 'ico';

interface ConvertedFile {
  name: string;
  originalSize: number;
  blob: Blob;
  url: string;
}

export function PresetImageConverter({
  initialFile,
  onStatusChange,
  defaultTarget = 'png',
  accept = 'image/*',
  isSvg = false,
}: ToolProps & {
  defaultTarget?: ConvertTarget;
  accept?: string;
  isSvg?: boolean;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<ConvertTarget>(defaultTarget);
  const [quality, setQuality] = useState(92);
  const [svgScale, setSvgScale] = useState(2);
  const [icoSizes, setIcoSizes] = useState<number[]>([16, 32, 48, 256]);
  const [items, setItems] = useState<ConvertedFile[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialFile) setFiles([initialFile]);
  }, [initialFile]);

  useEffect(() => {
    if (files.length === 0) {
      setItems([]);
      return;
    }
    let cancelled = false;
    setBusy(true);

    const run = async () => {
      const out: ConvertedFile[] = [];
      for (const file of files) {
        try {
          const loaded = await loadImageFile(file);
          try {
            if (target === 'ico') {
              const blob = await encodeIco(loaded.element, icoSizes);
              out.push({
                name: `${stripExtension(file.name)}.ico`,
                originalSize: file.size,
                blob,
                url: URL.createObjectURL(blob),
              });
            } else {
              const w = isSvg ? Math.max(1, Math.round(loaded.width * svgScale)) : loaded.width;
              const h = isSvg ? Math.max(1, Math.round(loaded.height * svgScale)) : loaded.height;
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              if (!ctx) continue;

              if (target === 'jpeg' || target === 'bmp') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
              }
              ctx.drawImage(loaded.element, 0, 0, w, h);
              const mime =
                target === 'jpeg'
                  ? 'image/jpeg'
                  : target === 'webp'
                    ? 'image/webp'
                    : target === 'bmp'
                      ? 'image/bmp'
                      : 'image/png';
              const ext = target === 'jpeg' ? 'jpg' : target;
              const blob = await canvasToBlob(canvas, mime, quality / 100);
              out.push({
                name: `${stripExtension(file.name)}.${ext}`,
                originalSize: file.size,
                blob,
                url: URL.createObjectURL(blob),
              });
            }
          } finally {
            URL.revokeObjectURL(loaded.url);
          }
        } catch {
          // skip unreadable file
        }
      }
      if (cancelled) {
        out.forEach((i) => URL.revokeObjectURL(i.url));
        return;
      }
      setItems((prev) => {
        prev.forEach((i) => URL.revokeObjectURL(i.url));
        return out;
      });
      setBusy(false);
      onStatusChange?.(`Converted ${out.length} file(s) to ${target.toUpperCase()}`);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [files, target, quality, svgScale, icoSizes, isSvg]);

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        accept={accept}
        onFiles={(incoming) => setFiles((prev) => [...prev, ...incoming])}
        title={`Drop image(s) to convert to ${target.toUpperCase()}`}
        subtitle="Supports single or batch conversion locally in your browser"
      />

      {files.length > 0 && (
        <PanelCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['png', 'jpeg', 'webp', 'bmp', 'ico'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTarget(t)}
                  className="h-8 px-3 rounded-lg border text-[12px] font-medium uppercase cursor-pointer"
                  style={{
                    backgroundColor: target === t ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    borderColor: target === t ? 'var(--accent)' : 'var(--border-hairline)',
                    color: target === t ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {t === 'jpeg' ? 'JPG' : t}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {isSvg && (
                <div className="flex items-center gap-2">
                  <FieldLabel>Scale ({svgScale}x)</FieldLabel>
                  <input type="range" min={1} max={8} value={svgScale} onChange={(e) => setSvgScale(Number(e.target.value))} className="w-24 accent-[var(--accent)]" />
                </div>
              )}
              {(target === 'jpeg' || target === 'webp') && (
                <div className="flex items-center gap-2">
                  <FieldLabel>Quality ({quality}%)</FieldLabel>
                  <input type="range" min={20} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-24 accent-[var(--accent)]" />
                </div>
              )}
              {target === 'ico' && (
                <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {[16, 32, 48, 64, 128, 256].map((sz) => {
                    const active = icoSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setIcoSizes((prev) =>
                            active && prev.length > 1 ? prev.filter((x) => x !== sz) : active ? prev : [...prev, sz].sort((a, b) => a - b),
                          )
                        }
                        className="px-2 py-1 rounded border cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-raised)',
                          borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                          color: active ? 'var(--accent)' : 'var(--text-primary)',
                        }}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              {busy ? 'Converting…' : `${items.length} converted`}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFiles([])}
                className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                Clear
              </button>
              {items.length > 1 && (
                <DownloadButton
                  label="Download All (ZIP)"
                  onClick={() => void downloadZip(items.map((i) => ({ name: i.name, blob: i.blob })), `converted-${target}.zip`)}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {items.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg border"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img src={item.url} alt={item.name} className="w-10 h-10 object-contain rounded" style={CHECKERBOARD_STYLE} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>{item.name}</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {formatBytes(item.originalSize)} → {formatBytes(item.blob.size)}
                    </p>
                  </div>
                </div>
                <DownloadButton label="Save" onClick={() => downloadBlob(item.blob, item.name)} />
              </div>
            ))}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Image to Base64                                                         */
/* -------------------------------------------------------------------------- */
export function ImageToBase64Tool({ initialFile, onStatusChange }: ToolProps) {
  const [dataUrl, setDataUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);

  const handleFiles = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setDataUrl(result);
      setFileName(file.name);
      setFileSize(file.size);
      onStatusChange?.(`Encoded ${file.name} (${formatBytes(result.length)} Base64)`);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (initialFile) handleFiles([initialFile]);
  }, [initialFile]);

  if (!dataUrl) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to encode as Base64 / Data URI"
        subtitle="Generates Data URI, raw Base64, HTML <img>, and CSS url() snippets"
      />
    );
  }

  const rawBase64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const htmlTag = `<img src="${dataUrl}" alt="${fileName}" />`;
  const cssBg = `background-image: url('${dataUrl}');`;

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src={dataUrl} alt={fileName} className="w-12 h-12 object-contain rounded border" style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }} />
          <div>
            <p className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>{fileName}</p>
            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Original: {formatBytes(fileSize)} • Base64 length: {rawBase64.length.toLocaleString()} chars
            </p>
          </div>
        </div>
        <FileDropZone compact accept="image/*" onFiles={handleFiles} title="Replace image" subtitle="" />
      </PanelCard>

      {[
        { label: 'Data URL (data:image/...;base64,...)', value: dataUrl },
        { label: 'Raw Base64 String', value: rawBase64 },
        { label: 'HTML <img> Tag', value: htmlTag },
        { label: 'CSS Background Property', value: cssBg },
      ].map((block) => (
        <PanelCard key={block.label} className="space-y-2">
          <div className="flex items-center justify-between">
            <FieldLabel>{block.label}</FieldLabel>
            <CopyButton text={block.value} />
          </div>
          <textarea
            readOnly
            rows={3}
            value={block.value}
            className="w-full p-2.5 rounded-lg border font-mono text-[11px] resize-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Image to ASCII                                                          */
/* -------------------------------------------------------------------------- */
const ASCII_RAMPS = {
  standard: '@%#*+=-:. ',
  detailed: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,"^`\'. ',
  blocks: '█▓▒░ ',
  binary: '10 ',
};

export function ImageToAsciiTool({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [cols, setCols] = useState(80);
  const [ramp, setRamp] = useState<keyof typeof ASCII_RAMPS>('standard');
  const [invert, setInvert] = useState(false);
  const [ascii, setAscii] = useState('');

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
    const rows = Math.max(1, Math.round((source.height / source.width) * cols * 0.5));
    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(source.element, 0, 0, cols, rows);
    const data = ctx.getImageData(0, 0, cols, rows).data;
    const chars = ASCII_RAMPS[ramp];
    const lines: string[] = [];

    for (let y = 0; y < rows; y++) {
      let line = '';
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        const norm = invert ? 1 - lum : lum;
        const charIdx = Math.min(chars.length - 1, Math.floor(norm * chars.length));
        line += chars[charIdx];
      }
      lines.push(line);
    }
    setAscii(lines.join('\n'));
  }, [source, cols, ramp, invert]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop an image to convert to ASCII art"
        subtitle="Adjustable character width, density ramps, and .txt export"
      />
    );
  }

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <FieldLabel>Width ({cols} chars)</FieldLabel>
            <input type="range" min={24} max={160} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-36 accent-[var(--accent)]" />
          </div>
          <div>
            <FieldLabel>Character Ramp</FieldLabel>
            <select
              value={ramp}
              onChange={(e) => setRamp(e.target.value as keyof typeof ASCII_RAMPS)}
              className="h-8 px-2.5 rounded-lg border text-[12px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value="standard">Standard</option>
              <option value="detailed">Detailed</option>
              <option value="blocks">Unicode Blocks</option>
              <option value="binary">Binary (1/0)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-[12px] cursor-pointer mt-4" style={{ color: 'var(--text-primary)' }}>
            <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} className="accent-[var(--accent)]" />
            Invert Brightness
          </label>
        </div>
        <div className="flex items-center gap-2">
          <CopyButton text={ascii} />
          <DownloadButton
            label="Download .txt"
            onClick={() => downloadBlob(new Blob([ascii], { type: 'text/plain' }), `${stripExtension(source.file.name)}-ascii.txt`)}
          />
        </div>
      </PanelCard>

      <PanelCard>
        <pre
          className="overflow-x-auto p-3 rounded-lg font-mono text-[9px] leading-[1.05] select-all"
          style={{ backgroundColor: '#09090b', color: '#e4e4e7' }}
        >
          {ascii}
        </pre>
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Animated GIF Maker                                                      */
/* -------------------------------------------------------------------------- */
export function GifMakerTool({ initialFile, onStatusChange }: ToolProps) {
  const [frames, setFrames] = useState<LoadedImage[]>([]);
  const [fps, setFps] = useState(5);
  const [width, setWidth] = useState(480);
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [gifUrl, setGifUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const addFiles = async (files: File[]) => {
    const loaded = await Promise.all(files.map(loadImageFile));
    setFrames((prev) => [...prev, ...loaded]);
    onStatusChange?.(`Added ${loaded.length} frame(s)`);
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= frames.length) return;
    setFrames((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const buildGif = async () => {
    if (frames.length === 0) return;
    setBusy(true);
    try {
      const first = frames[0];
      const targetW = Math.max(32, width);
      const targetH = Math.max(32, Math.round((first.height / first.width) * targetW));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const imageDatas: ImageData[] = [];
      for (const f of frames) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        const scale = Math.min(targetW / f.width, targetH / f.height);
        const dw = f.width * scale;
        const dh = f.height * scale;
        ctx.drawImage(f.element, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
        imageDatas.push(ctx.getImageData(0, 0, targetW, targetH));
      }

      const delayCs = Math.max(2, Math.round(100 / fps));
      const blob = encodeGif(imageDatas, targetW, targetH, delayCs, 0);
      const url = URL.createObjectURL(blob);
      setGifBlob(blob);
      setGifUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      onStatusChange?.(`Generated GIF (${formatBytes(blob.size)})`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        accept="image/*"
        onFiles={addFiles}
        title="Drop multiple images to create an animated GIF"
        subtitle="Encodes real animated GIF89a with LZW compression locally"
      />
      {frames.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <PanelCard className="space-y-3.5">
            <div>
              <FieldLabel>Speed ({fps} FPS)</FieldLabel>
              <input type="range" min={1} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <FieldLabel>Output Width ({width}px)</FieldLabel>
              <input type="range" min={120} max={800} step={20} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {frames.map((f, i) => (
                <div key={`${f.file.name}-${i}`} className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                  <span className="truncate flex-1" style={{ color: 'var(--text-primary)' }}>#{i + 1} {f.file.name}</span>
                  <button type="button" onClick={() => move(i, -1)} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}><ArrowUp size={12} /></button>
                  <button type="button" onClick={() => move(i, 1)} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}><ArrowDown size={12} /></button>
                  <button type="button" onClick={() => setFrames((prev) => prev.filter((_, idx) => idx !== i))} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void buildGif()}
                className="flex-1 h-8 px-3 rounded-lg text-[13px] font-medium cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {busy ? 'Encoding…' : 'Generate GIF'}
              </button>
              {gifBlob && (
                <DownloadButton label="Save GIF" onClick={() => downloadBlob(gifBlob, 'animated.gif')} />
              )}
            </div>
          </PanelCard>
          <PanelCard className="lg:col-span-2 flex items-center justify-center p-4 min-h-[300px]">
            {gifUrl ? (
              <div className="text-center space-y-2">
                <img src={gifUrl} alt="Animated GIF" className="max-h-[420px] max-w-full rounded border" style={{ borderColor: 'var(--border-hairline)' }} />
                {gifBlob && <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Size: {formatBytes(gifBlob.size)}</p>}
              </div>
            ) : (
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                Click "Generate GIF" to encode {frames.length} frame(s)
              </p>
            )}
          </PanelCard>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. GIF Frame Extractor                                                     */
/* -------------------------------------------------------------------------- */
export function GifFramesTool({ initialFile, onStatusChange }: ToolProps) {
  const [frames, setFrames] = useState<{ blob: Blob; url: string; width: number; height: number; durationMs: number }[]>([]);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setBusy(true);
    setFileName(file.name);
    try {
      const extracted = await extractGifFrames(file);
      setFrames((prev) => {
        prev.forEach((f) => URL.revokeObjectURL(f.url));
        return extracted;
      });
      onStatusChange?.(`Extracted ${extracted.length} frame(s) from ${file.name}`);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  if (frames.length === 0 && !busy) {
    return (
      <FileDropZone
        accept="image/gif,image/*"
        onFiles={handleFiles}
        title="Drop an animated GIF to extract all frames"
        subtitle="Inspect every frame as PNG and download individually or as a ZIP"
      />
    );
  }

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
          {busy ? 'Decoding GIF frames…' : `${fileName} — ${frames.length} frame(s)`}
        </span>
        {frames.length > 0 && (
          <DownloadButton
            label="Download All (ZIP)"
            onClick={() =>
              void downloadZip(
                frames.map((f, i) => ({ name: `${stripExtension(fileName)}-frame-${String(i + 1).padStart(3, '0')}.png`, blob: f.blob })),
                `${stripExtension(fileName)}-frames.zip`,
              )
            }
          />
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {frames.map((f, i) => (
          <div
            key={i}
            onClick={() => downloadBlob(f.blob, `frame-${i + 1}.png`)}
            className="rounded-lg border p-2 cursor-pointer hover:opacity-85 space-y-1"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
          >
            <img src={f.url} alt={`Frame ${i + 1}`} className="w-full h-24 object-contain rounded" style={CHECKERBOARD_STYLE} />
            <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
              #{i + 1} ({f.durationMs}ms)
            </p>
          </div>
        ))}
      </div>
    </PanelCard>
  );
}
