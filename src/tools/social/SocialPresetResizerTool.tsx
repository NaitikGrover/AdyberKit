import { useEffect, useRef, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard } from '../../components/ui/ToolPrimitives';

export interface SocialCanvasPreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const SOCIAL_CANVAS_PRESETS: SocialCanvasPreset[] = [
  { id: 'ig-post', label: 'Instagram Post (1080×1080)', width: 1080, height: 1080 },
  { id: 'ig-story', label: 'Instagram Story (1080×1920)', width: 1080, height: 1920 },
  { id: 'x-post', label: 'X / Twitter Post (1600×900)', width: 1600, height: 900 },
  { id: 'x-header', label: 'X / Twitter Header (1500×500)', width: 1500, height: 500 },
  { id: 'li-post', label: 'LinkedIn Post (1200×627)', width: 1200, height: 627 },
  { id: 'li-banner', label: 'LinkedIn Banner (1584×396)', width: 1584, height: 396 },
  { id: 'yt-thumb', label: 'YouTube Thumbnail (1280×720)', width: 1280, height: 720 },
  { id: 'yt-banner', label: 'YouTube Banner (2560×1440)', width: 2560, height: 1440 },
  { id: 'og-card', label: 'Open Graph Card (1200×630)', width: 1200, height: 630 },
  { id: 'pfp', label: 'Profile Picture (800×800)', width: 800, height: 800 },
];

export function SocialPresetResizerTool({
  initialFile,
  onStatusChange,
  defaultPresetId = 'ig-post',
  circularDefault = false,
}: ToolProps & { defaultPresetId?: string; circularDefault?: boolean }) {
  const initialPreset = SOCIAL_CANVAS_PRESETS.find((p) => p.id === defaultPresetId) || SOCIAL_CANVAS_PRESETS[0];
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('image');
  const [preset, setPreset] = useState<SocialCanvasPreset>(initialPreset);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [bgColor, setBgColor] = useState('#161618');
  const [circular, setCircular] = useState(circularDefault);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const loadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setImgSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setFileName(file.name.replace(/\.[^.]+$/, ''));
  };

  useEffect(() => {
    if (initialFile && initialFile.type.startsWith('image/')) {
      loadFile(initialFile);
    }
  }, [initialFile]);

  useEffect(() => {
    return () => {
      if (imgSrc) URL.revokeObjectURL(imgSrc);
    };
  }, [imgSrc]);

  const drawCanvas = (img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = preset.width;
    canvas.height = preset.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, preset.width, preset.height);
    if (circular) {
      ctx.save();
      const r = Math.min(preset.width, preset.height) / 2;
      ctx.beginPath();
      ctx.arc(preset.width / 2, preset.height / 2, r, 0, Math.PI * 2);
      ctx.clip();
    }

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, preset.width, preset.height);

    const scale =
      fitMode === 'cover'
        ? Math.max(preset.width / img.naturalWidth, preset.height / img.naturalHeight)
        : Math.min(preset.width / img.naturalWidth, preset.height / img.naturalHeight);

    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    ctx.drawImage(img, (preset.width - drawW) / 2, (preset.height - drawH) / 2, drawW, drawH);

    if (circular) ctx.restore();
  };

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      drawCanvas(img);
    };
    img.src = imgSrc;
  }, [imgSrc]);

  useEffect(() => {
    if (imgRef.current) drawCanvas(imgRef.current);
  }, [preset, fitMode, bgColor, circular]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}-${preset.id}.${format === 'image/png' ? 'png' : 'jpg'}`;
        a.click();
        URL.revokeObjectURL(url);
        onStatusChange?.(`Exported ${preset.width}×${preset.height} image`);
      },
      format,
      0.92
    );
  };

  return (
    <div className="space-y-4">
      {!imgSrc ? (
        <FileDropZone
          accept="image/*"
          onFiles={(files) => files[0] && loadFile(files[0])}
          title={`Drop an image for ${preset.label}`}
          subtitle="Crop, fit, and export at exact platform dimensions"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <PanelCard className="space-y-3">
            <div>
              <FieldLabel>Platform Preset</FieldLabel>
              <select
                value={preset.id}
                onChange={(e) => {
                  const found = SOCIAL_CANVAS_PRESETS.find((p) => p.id === e.target.value);
                  if (found) setPreset(found);
                }}
                className="w-full h-9 px-2.5 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                {SOCIAL_CANVAS_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Fit Mode</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {(['cover', 'contain'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFitMode(m)}
                    className="h-8 rounded-lg text-[12px] font-medium border capitalize cursor-pointer"
                    style={
                      fitMode === m
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                        : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
                    }
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <FieldLabel>Background</FieldLabel>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-7 w-12 rounded cursor-pointer" />
            </div>
            <label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
              <input type="checkbox" checked={circular} onChange={(e) => setCircular(e.target.checked)} />
              Circular Mask (PNG transparent corners)
            </label>
            <div>
              <FieldLabel>Format</FieldLabel>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg')}
                className="w-full h-9 px-2.5 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
              </select>
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <DownloadButton onClick={handleDownload} label={`Download ${preset.width}×${preset.height}`} />
              <button
                type="button"
                onClick={() => setImgSrc(null)}
                className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                Change Image
              </button>
            </div>
          </PanelCard>
          <PanelCard className="lg:col-span-2 flex items-center justify-center min-h-[300px]" padding="p-4">
            <canvas ref={canvasRef} className="max-w-full max-h-[420px] rounded-lg border object-contain" style={{ borderColor: 'var(--border-hairline)' }} />
          </PanelCard>
        </div>
      )}
    </div>
  );
}
