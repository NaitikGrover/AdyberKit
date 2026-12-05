import { useEffect, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
} from '../../components/ui/ToolPrimitives';
import {
  canvasToBlob,
  downloadBlob,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

type FrameStyle = 'macos' | 'browser' | 'minimal';

const BACKGROUNDS = [
  { id: 'slate', label: 'Slate', c1: '#1e293b', c2: '#0f172a' },
  { id: 'indigo', label: 'Indigo', c1: '#6366f1', c2: '#2563eb' },
  { id: 'sunset', label: 'Sunset', c1: '#f97316', c2: '#db2777' },
  { id: 'mint', label: 'Mint', c1: '#10b981', c2: '#0284c7' },
  { id: 'paper', label: 'Paper', c1: '#f4f4f5', c2: '#e4e4e7' },
];

export function ScreenshotMockup({ initialFile, onStatusChange }: ToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [frame, setFrame] = useState<FrameStyle>('macos');
  const [padding, setPadding] = useState(64);
  const [radius, setRadius] = useState(14);
  const [shadow, setShadow] = useState(40);
  const [bgId, setBgId] = useState('indigo');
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

    const render = async () => {
      const headerH = frame === 'minimal' ? 0 : 40;
      const imgW = source.width;
      const imgH = source.height;
      const canvasW = imgW + padding * 2;
      const canvasH = imgH + headerH + padding * 2;

      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bg = BACKGROUNDS.find((b) => b.id === bgId) ?? BACKGROUNDS[1];
      const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
      grad.addColorStop(0, bg.c1);
      grad.addColorStop(1, bg.c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasW, canvasH);

      const x = padding;
      const y = padding;
      const w = imgW;
      const h = imgH + headerH;

      ctx.save();
      ctx.shadowColor = `rgba(0, 0, 0, ${(shadow / 100) * 0.65})`;
      ctx.shadowBlur = shadow * 1.4;
      ctx.shadowOffsetY = shadow * 0.45;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = '#18181b';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.clip();

      if (frame !== 'minimal') {
        ctx.fillStyle = '#27272a';
        ctx.fillRect(x, y, w, headerH);
        const dotY = y + headerH / 2;
        const colors = ['#ef4444', '#f59e0b', '#22c55e'];
        colors.forEach((c, idx) => {
          ctx.beginPath();
          ctx.arc(x + 20 + idx * 18, dotY, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = c;
          ctx.fill();
        });
        if (frame === 'browser') {
          ctx.fillStyle = '#3f3f46';
          ctx.beginPath();
          ctx.roundRect(x + 84, y + 8, Math.max(120, w - 168), 24, 6);
          ctx.fill();
        }
      }

      ctx.drawImage(source.element, x, y + headerH, imgW, imgH);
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

    void render();
    return () => {
      cancelled = true;
    };
  }, [source, frame, padding, radius, shadow, bgId]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop a screenshot to frame it"
        subtitle="Add macOS or browser chrome, padding, rounded corners, shadow, and gradient backdrop"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-4 space-y-4">
        <div>
          <FieldLabel>Window frame</FieldLabel>
          <div className="grid grid-cols-3 gap-1.5">
            {(['macos', 'browser', 'minimal'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFrame(f)}
                className="h-8 rounded-lg border text-[12px] font-medium capitalize cursor-pointer"
                style={{
                  backgroundColor: frame === f ? 'var(--accent-soft)' : 'var(--bg-raised)',
                  borderColor: frame === f ? 'var(--accent)' : 'var(--border-hairline)',
                  color: frame === f ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                {f === 'macos' ? 'macOS' : f}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Backdrop</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBgId(b.id)}
                title={b.label}
                className="w-8 h-8 rounded-lg border cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, ${b.c1}, ${b.c2})`,
                  borderColor: bgId === b.id ? 'var(--accent)' : 'var(--border-strong)',
                  outline: bgId === b.id ? '2px solid var(--accent)' : 'none',
                  outlineOffset: '1px',
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between">
            <FieldLabel>Padding</FieldLabel>
            <span className="text-[12px] tabular-nums">{padding}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={160}
            value={padding}
            onChange={(e) => setPadding(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between">
            <FieldLabel>Corner radius</FieldLabel>
            <span className="text-[12px] tabular-nums">{radius}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={36}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between">
            <FieldLabel>Shadow</FieldLabel>
            <span className="text-[12px] tabular-nums">{shadow}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            value={shadow}
            onChange={(e) => setShadow(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <DownloadButton
            onClick={() =>
              outputBlob &&
              downloadBlob(outputBlob, `${stripExtension(source.file.name)}-mockup.png`)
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
            Replace
          </button>
        </div>
      </PanelCard>

      <PanelCard className="lg:col-span-8 flex items-center justify-center min-h-[360px]">
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Mockup preview"
            className="max-w-full max-h-[460px] object-contain rounded"
          />
        )}
      </PanelCard>
    </div>
  );
}
