import { useEffect, useRef, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const MAKER_SIZES = [
  { id: 'og', label: 'Open Graph (1200×630)', width: 1200, height: 630 },
  { id: 'ig', label: 'Instagram Square (1080×1080)', width: 1080, height: 1080 },
  { id: 'x', label: 'X / Twitter Card (1600×900)', width: 1600, height: 900 },
  { id: 'yt', label: 'YouTube Thumbnail (1280×720)', width: 1280, height: 720 },
];

export function SocialImageMakerTool({
  onStatusChange,
  defaultSizeId = 'ig',
}: ToolProps & { defaultSizeId?: 'og' | 'ig' | 'x' | 'yt' }) {
  const [sizeId, setSizeId] = useState(defaultSizeId);
  const [badge, setBadge] = useState('NEW RELEASE');
  const [title, setTitle] = useState('Build Faster With Client-Side Tools');
  const [subtitle, setSubtitle] = useState('Zero uploads. Instant browser processing.');
  const [author, setAuthor] = useState('@adybertools');
  const [bgStart, setBgStart] = useState('#111827');
  const [bgEnd, setBgEnd] = useState('#312e81');
  const [accent, setAccent] = useState('#38bdf8');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const size = MAKER_SIZES.find((s) => s.id === sizeId) || MAKER_SIZES[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, size.width, size.height);
    grad.addColorStop(0, bgStart);
    grad.addColorStop(1, bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size.width, size.height);

    // Subtle decorative glow
    ctx.fillStyle = `${accent}22`;
    ctx.beginPath();
    ctx.arc(size.width * 0.85, size.height * 0.2, size.width * 0.28, 0, Math.PI * 2);
    ctx.fill();

    const pad = Math.round(size.width * 0.075);
    let y = pad + 36;

    if (badge.trim()) {
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(badge.trim()).width;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(pad, y - 28, tw + 32, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.fillText(badge.trim(), pad + 16, y);
      y += 72;
    }

    // Wrap title
    ctx.fillStyle = '#ffffff';
    const titleSize = Math.round(size.width * 0.055);
    ctx.font = `800 ${titleSize}px system-ui, -apple-system, sans-serif`;
    const maxW = size.width - pad * 2;
    const words = title.split(/\s+/);
    let line = '';
    const lines: string[] = [];
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);

    for (const l of lines.slice(0, 4)) {
      ctx.fillText(l, pad, y);
      y += titleSize * 1.18;
    }

    y += 16;
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    const subSize = Math.round(size.width * 0.028);
    ctx.font = `400 ${subSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(subtitle, pad, y);

    if (author.trim()) {
      ctx.fillStyle = accent;
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(author.trim(), pad, size.height - pad);
    }
  }, [size, badge, title, subtitle, author, bgStart, bgEnd, accent]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `social-card-${size.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
      onStatusChange?.(`Downloaded ${size.width}×${size.height} card`);
    }, 'image/png');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard className="space-y-3">
        <div>
          <FieldLabel>Canvas Size</FieldLabel>
          <select
            value={sizeId}
            onChange={(e) => setSizeId(e.target.value as 'og' | 'ig' | 'x' | 'yt')}
            className="w-full h-9 px-2.5 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            {MAKER_SIZES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel>Badge</FieldLabel>
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <FieldLabel>Headline</FieldLabel>
          <textarea
            rows={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-2.5 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <FieldLabel>Subtitle</FieldLabel>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <FieldLabel>Handle / Brand</FieldLabel>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <FieldLabel>Start</FieldLabel>
            <input type="color" value={bgStart} onChange={(e) => setBgStart(e.target.value)} className="w-full h-8 rounded cursor-pointer" />
          </div>
          <div>
            <FieldLabel>End</FieldLabel>
            <input type="color" value={bgEnd} onChange={(e) => setBgEnd(e.target.value)} className="w-full h-8 rounded cursor-pointer" />
          </div>
          <div>
            <FieldLabel>Accent</FieldLabel>
            <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-full h-8 rounded cursor-pointer" />
          </div>
        </div>
        <DownloadButton onClick={download} label="Download PNG" />
      </PanelCard>
      <PanelCard className="lg:col-span-2 flex items-center justify-center">
        <canvas ref={canvasRef} className="max-w-full max-h-[460px] rounded-lg border object-contain" style={{ borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
    </div>
  );
}
