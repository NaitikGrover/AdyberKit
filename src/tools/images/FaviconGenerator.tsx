import { useEffect, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  PanelCard,
} from '../../components/ui/ToolPrimitives';
import { CHECKERBOARD_STYLE, canvasToBlob, downloadBlob } from './helpers';

type Mode = 'favicon' | 'placeholder';

export function FaviconGenerator({ onStatusChange }: ToolProps) {
  const [mode, setMode] = useState<Mode>('favicon');
  const [text, setText] = useState('AT');
  const [bgColor, setBgColor] = useState('#2563eb');
  const [fgColor, setFgColor] = useState('#ffffff');
  const [radius, setRadius] = useState(22);
  const [size, setSize] = useState(256);
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(450);
  const [previewUrl, setPreviewUrl] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  useEffect(() => {
    let cancelled = false;

    const render = async () => {
      const w = mode === 'favicon' ? size : Math.max(16, Math.min(4000, width));
      const h = mode === 'favicon' ? size : Math.max(16, Math.min(4000, height));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const r = mode === 'favicon' ? (w * radius) / 100 : 0;
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, r);
      ctx.fillStyle = bgColor;
      ctx.fill();

      const label =
        mode === 'favicon'
          ? text.slice(0, 4) || 'A'
          : text.trim() || `${w} x ${h}`;

      const fontSize =
        mode === 'favicon'
          ? Math.round(w * (label.length <= 2 ? 0.48 : 0.32))
          : Math.max(14, Math.round(Math.min(w, h) * 0.14));

      ctx.fillStyle = fgColor;
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2);

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      onStatusChange?.(`Generated ${w}x${h} PNG`);
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [mode, text, bgColor, fgColor, radius, size, width, height]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-5 space-y-4">
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'favicon', label: 'Favicon / App Icon' },
              { id: 'placeholder', label: 'Placeholder PNG' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className="h-8 rounded-lg border text-[12px] font-medium cursor-pointer"
              style={{
                backgroundColor: mode === m.id ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: mode === m.id ? 'var(--accent)' : 'var(--border-hairline)',
                color: mode === m.id ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div>
          <FieldLabel>{mode === 'favicon' ? 'Initials / Text' : 'Label (blank = dimensions)'}</FieldLabel>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={mode === 'favicon' ? 'AT' : '800 x 450'}
            className="w-full h-8 px-2.5 rounded-lg border text-[13px]"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Background</FieldLabel>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-full h-8 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
            />
          </div>
          <div>
            <FieldLabel>Text color</FieldLabel>
            <input
              type="color"
              value={fgColor}
              onChange={(e) => setFgColor(e.target.value)}
              className="w-full h-8 rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
            />
          </div>
        </div>

        {mode === 'favicon' ? (
          <>
            <div>
              <FieldLabel>Icon size</FieldLabel>
              <div className="grid grid-cols-4 gap-1.5">
                {[32, 64, 180, 256].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className="h-8 rounded-lg border text-[12px] tabular-nums cursor-pointer"
                    style={{
                      backgroundColor: size === s ? 'var(--accent-soft)' : 'var(--bg-raised)',
                      borderColor: size === s ? 'var(--accent)' : 'var(--border-hairline)',
                      color: size === s ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    {s}px
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex justify-between">
                <FieldLabel>Corner radius</FieldLabel>
                <span className="text-[12px] tabular-nums">{radius}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel>Width (px)</FieldLabel>
              <input
                type="number"
                min={16}
                max={4000}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value) || 16)}
                className="w-full h-8 px-2.5 rounded-lg border text-[13px] tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <div>
              <FieldLabel>Height (px)</FieldLabel>
              <input
                type="number"
                min={16}
                max={4000}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value) || 16)}
                className="w-full h-8 px-2.5 rounded-lg border text-[13px] tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>
        )}

        <DownloadButton
          onClick={() =>
            outputBlob &&
            downloadBlob(
              outputBlob,
              mode === 'favicon' ? `favicon-${size}.png` : `placeholder-${width}x${height}.png`,
            )
          }
          disabled={!outputBlob}
          label="Download PNG"
        />
      </PanelCard>

      <PanelCard className="lg:col-span-7 flex items-center justify-center min-h-[320px]">
        <div
          className="w-full h-full min-h-[300px] rounded-lg border flex items-center justify-center p-6"
          style={{ ...CHECKERBOARD_STYLE, borderColor: 'var(--border-hairline)' }}
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Generated icon preview"
              className="max-w-full max-h-[360px] object-contain"
            />
          )}
        </div>
      </PanelCard>
    </div>
  );
}
