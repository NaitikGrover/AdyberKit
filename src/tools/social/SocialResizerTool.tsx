import { useEffect, useRef, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard } from '../../components/ui/ToolPrimitives';

interface SocialPreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

const PRESETS: SocialPreset[] = [
  { id: 'ig-post', label: 'Instagram Post (1080×1080)', width: 1080, height: 1080 },
  { id: 'ig-story', label: 'Instagram Story (1080×1920)', width: 1080, height: 1920 },
  { id: 'x-post', label: 'X / Twitter Post (1600×900)', width: 1600, height: 900 },
  { id: 'li-post', label: 'LinkedIn Share (1200×627)', width: 1200, height: 627 },
  { id: 'yt-thumb', label: 'YouTube Thumbnail (1280×720)', width: 1280, height: 720 },
  { id: 'og-card', label: 'Open Graph Card (1200×630)', width: 1200, height: 630 },
];

export function SocialResizerTool({ initialFile, onStatusChange }: ToolProps) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('image');
  const [preset, setPreset] = useState<SocialPreset>(PRESETS[0]);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [bgColor, setBgColor] = useState('#161618');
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

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, preset.width, preset.height);

    const scale =
      fitMode === 'cover'
        ? Math.max(preset.width / img.naturalWidth, preset.height / img.naturalHeight)
        : Math.min(preset.width / img.naturalWidth, preset.height / img.naturalHeight);

    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const x = (preset.width - drawW) / 2;
    const y = (preset.height - drawH) / 2;
    ctx.drawImage(img, x, y, drawW, drawH);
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
  }, [preset, fitMode, bgColor]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = format === 'image/png' ? 'png' : 'jpg';
    const dataUrl = canvas.toDataURL(format, 0.92);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${fileName}-${preset.id}.${ext}`;
    a.click();
    onStatusChange?.(`Exported ${preset.width}×${preset.height} ${ext.toUpperCase()}`);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*"
        onFiles={(files) => {
          if (files[0]) loadFile(files[0]);
        }}
        title="Drop an image to resize for social media"
        subtitle="Instant crop/fit to Instagram, X, LinkedIn, YouTube & Open Graph dimensions"
        compact={Boolean(imgSrc)}
      />

      {imgSrc && (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4">
          <PanelCard className="space-y-4">
            <div>
              <FieldLabel>Platform Preset</FieldLabel>
              <div className="space-y-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreset(p)}
                    className="w-full text-left px-3 py-2 rounded-lg text-[12px] font-medium border cursor-pointer"
                    style={
                      preset.id === p.id
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                        : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
                    }
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <FieldLabel>Fit Mode</FieldLabel>
                <select
                  value={fitMode}
                  onChange={(e) => setFitMode(e.target.value as 'cover' | 'contain')}
                  className="w-full h-9 px-2.5 rounded-lg border text-[12px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="cover">Fill (Crop)</option>
                  <option value="contain">Fit (Letterbox)</option>
                </select>
              </div>
              <div>
                <FieldLabel>Format</FieldLabel>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg')}
                  className="w-full h-9 px-2.5 rounded-lg border text-[12px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPEG</option>
                </select>
              </div>
            </div>

            {fitMode === 'contain' && (
              <div>
                <FieldLabel>Letterbox Background</FieldLabel>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-full h-9 rounded border cursor-pointer"
                  style={{ borderColor: 'var(--border-hairline)' }}
                />
              </div>
            )}

            <DownloadButton onClick={handleDownload} label={`Download ${preset.width}×${preset.height}`} />
          </PanelCard>

          <PanelCard className="flex items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[520px] rounded-lg border"
              style={{ borderColor: 'var(--border-hairline)', objectFit: 'contain' }}
            />
          </PanelCard>
        </div>
      )}
    </div>
  );
}
