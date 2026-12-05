import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
} from '../../components/ui/ToolPrimitives';
import {
  CHECKERBOARD_STYLE,
  canvasToBlob,
  downloadBlob,
  downloadZip,
  encodeIco,
  loadImageFile,
  stripExtension,
  type LoadedImage,
} from './helpers';

/* -------------------------------------------------------------------------- */
/* 1. Device & Window Mockup Tool (Browser / macOS / Windows / Phone / Laptop)*/
/* -------------------------------------------------------------------------- */
export type MockupFrameType = 'browser' | 'macos' | 'windows' | 'phone' | 'laptop';

const BACKDROPS = [
  ['#6366f1', '#ec4899'],
  ['#0ea5e9', '#10b981'],
  ['#f59e0b', '#ef4444'],
  ['#18181b', '#3f3f46'],
  ['#f4f4f5', '#e4e4e7'],
];

export function WindowMockupTool({
  initialFile,
  onStatusChange,
  defaultFrame = 'browser',
}: ToolProps & { defaultFrame?: MockupFrameType }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [frame, setFrame] = useState<MockupFrameType>(defaultFrame);
  const [titleText, setTitleText] = useState('https://adyber.tools');
  const [darkChrome, setDarkChrome] = useState(true);
  const [padding, setPadding] = useState(48);
  const [bgIdx, setBgIdx] = useState(0);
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
      const imgW = source.width;
      const imgH = source.height;
      const chromeH = frame === 'phone' ? 32 : 40;
      const bezel = frame === 'phone' ? 18 : frame === 'laptop' ? 16 : 0;
      const laptopBase = frame === 'laptop' ? 28 : 0;
      const innerW = imgW + bezel * 2;
      const innerH = imgH + chromeH + bezel * 2 + (frame === 'phone' ? 24 : 0);
      const w = innerW + padding * 2;
      const h = innerH + padding * 2 + laptopBase;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const [c1, c2] = BACKDROPS[bgIdx];
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const fx = padding;
      const fy = padding;
      const radius = frame === 'phone' ? 36 : frame === 'windows' ? 8 : 14;

      // Shadow + Window body
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = frame === 'phone' || frame === 'laptop' ? '#18181b' : darkChrome ? '#18181b' : '#ffffff';
      ctx.beginPath();
      ctx.roundRect(fx, fy, innerW, innerH, radius);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(fx, fy, innerW, innerH, radius);
      ctx.clip();

      if (frame === 'macos' || frame === 'browser') {
        ctx.fillStyle = darkChrome ? '#27272a' : '#f4f4f5';
        ctx.fillRect(fx, fy, innerW, chromeH);
        const dots = ['#ef4444', '#f59e0b', '#22c55e'];
        dots.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(fx + 20 + i * 18, fy + chromeH / 2, 5.5, 0, Math.PI * 2);
          ctx.fill();
        });
        if (frame === 'browser') {
          ctx.fillStyle = darkChrome ? '#18181b' : '#ffffff';
          ctx.beginPath();
          ctx.roundRect(fx + 84, fy + 8, Math.max(120, innerW - 168), chromeH - 16, 6);
          ctx.fill();
          ctx.fillStyle = darkChrome ? '#a1a1aa' : '#52525b';
          ctx.font = '12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(titleText, fx + innerW / 2, fy + chromeH / 2);
        } else {
          ctx.fillStyle = darkChrome ? '#d4d4d8' : '#3f3f46';
          ctx.font = '600 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(titleText, fx + innerW / 2, fy + chromeH / 2);
        }
      } else if (frame === 'windows') {
        ctx.fillStyle = darkChrome ? '#202020' : '#f3f3f3';
        ctx.fillRect(fx, fy, innerW, chromeH);
        ctx.fillStyle = darkChrome ? '#e4e4e7' : '#18181b';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(titleText, fx + 14, fy + chromeH / 2);
        // Win11 controls on right
        ctx.strokeStyle = darkChrome ? '#d4d4d8' : '#3f3f46';
        ctx.lineWidth = 1.4;
        const rx = fx + innerW;
        const cy = fy + chromeH / 2;
        ctx.beginPath();
        ctx.moveTo(rx - 78, cy);
        ctx.lineTo(rx - 68, cy);
        ctx.strokeRect(rx - 50, cy - 5, 10, 10);
        ctx.moveTo(rx - 24, cy - 5);
        ctx.lineTo(rx - 14, cy + 5);
        ctx.moveTo(rx - 14, cy - 5);
        ctx.lineTo(rx - 24, cy + 5);
        ctx.stroke();
      } else if (frame === 'phone') {
        // Dynamic island notch
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.roundRect(fx + innerW / 2 - 42, fy + 10, 84, 16, 8);
        ctx.fill();
      } else if (frame === 'laptop') {
        // Webcam dot
        ctx.fillStyle = '#3f3f46';
        ctx.beginPath();
        ctx.arc(fx + innerW / 2, fy + chromeH / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.drawImage(source.element, fx + bezel, fy + chromeH);
      ctx.restore();

      if (frame === 'laptop') {
        ctx.fillStyle = '#52525b';
        ctx.beginPath();
        ctx.roundRect(fx - 24, fy + innerH, innerW + 48, 18, [2, 2, 10, 10]);
        ctx.fill();
      }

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
  }, [source, frame, titleText, darkChrome, padding, bgIdx]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title="Drop a screenshot to place inside a device/window mockup"
        subtitle="Browser, macOS, Windows, Phone, and Laptop frames with gradient backdrops"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Frame Style</FieldLabel>
          <div className="grid grid-cols-3 gap-1.5">
            {(['browser', 'macos', 'windows', 'phone', 'laptop'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFrame(f)}
                className="h-8 rounded-lg border text-[12px] capitalize cursor-pointer"
                style={{
                  backgroundColor: frame === f ? 'var(--accent-soft)' : 'var(--bg-raised)',
                  borderColor: frame === f ? 'var(--accent)' : 'var(--border-hairline)',
                  color: frame === f ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {(frame === 'browser' || frame === 'macos' || frame === 'windows') && (
          <div>
            <FieldLabel>{frame === 'browser' ? 'Address Bar URL' : 'Window Title'}</FieldLabel>
            <input
              type="text"
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        )}

        <div>
          <FieldLabel>Backdrop</FieldLabel>
          <div className="flex gap-2">
            {BACKDROPS.map(([c1, c2], i) => (
              <button
                key={i}
                type="button"
                onClick={() => setBgIdx(i)}
                className="w-8 h-8 rounded-lg border cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, ${c1}, ${c2})`,
                  borderColor: bgIdx === i ? 'var(--accent)' : 'var(--border-hairline)',
                  boxShadow: bgIdx === i ? '0 0 0 2px var(--accent)' : undefined,
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Padding ({padding}px)</FieldLabel>
          <input type="range" min={0} max={120} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>

        <label className="flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
          <input type="checkbox" checked={darkChrome} onChange={(e) => setDarkChrome(e.target.checked)} className="accent-[var(--accent)]" />
          Dark Window Chrome
        </label>

        <DownloadButton
          disabled={!outputBlob}
          label="Download Mockup PNG"
          onClick={() => {
            if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-${frame}.png`);
          }}
        />
      </PanelCard>
      <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
        {previewUrl && <img src={previewUrl} alt="Mockup" className="max-h-[480px] max-w-full object-contain rounded" />}
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Meme Generator / Add Caption / Add Text to Image                        */
/* -------------------------------------------------------------------------- */
export function MemeCaptionTextTool({
  initialFile,
  onStatusChange,
  mode = 'meme',
}: ToolProps & { mode?: 'meme' | 'caption' | 'text' }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [topText, setTopText] = useState(mode === 'meme' ? 'TOP TEXT' : '');
  const [bottomText, setBottomText] = useState(mode === 'meme' ? 'BOTTOM TEXT' : 'Caption goes here');
  const [fontSize, setFontSize] = useState(42);
  const [textColor, setTextColor] = useState(mode === 'caption' ? '#18181b' : '#ffffff');
  const [barBg, setBarBg] = useState('#ffffff');
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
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
      const barH = mode === 'caption' ? Math.max(56, fontSize + 28) : 0;
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height + barH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (mode === 'caption') {
        ctx.fillStyle = barBg;
        ctx.fillRect(0, 0, canvas.width, barH);
        ctx.fillStyle = textColor;
        ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bottomText, canvas.width / 2, barH / 2);
        ctx.drawImage(source.element, 0, barH);
      } else if (mode === 'meme') {
        ctx.drawImage(source.element, 0, 0);
        ctx.font = `900 ${fontSize}px Impact, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = textColor;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(3, fontSize / 10);
        ctx.lineJoin = 'round';
        if (topText) {
          ctx.textBaseline = 'top';
          ctx.strokeText(topText.toUpperCase(), canvas.width / 2, 16);
          ctx.fillText(topText.toUpperCase(), canvas.width / 2, 16);
        }
        if (bottomText) {
          ctx.textBaseline = 'bottom';
          ctx.strokeText(bottomText.toUpperCase(), canvas.width / 2, canvas.height - 16);
          ctx.fillText(bottomText.toUpperCase(), canvas.width / 2, canvas.height - 16);
        }
      } else {
        ctx.drawImage(source.element, 0, 0);
        ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = textColor;
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        ctx.fillText(bottomText, (canvas.width * posX) / 100, (canvas.height * posY) / 100);
      }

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
  }, [source, topText, bottomText, fontSize, textColor, barBg, posX, posY, mode]);

  if (!source) {
    return (
      <FileDropZone
        accept="image/*"
        onFiles={handleFiles}
        title={mode === 'meme' ? 'Drop an image to make a Meme' : mode === 'caption' ? 'Drop an image to add a Caption Bar' : 'Drop an image to add Text'}
        subtitle="Renders crisp typography directly onto the image locally"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-3.5">
        {mode === 'meme' && (
          <div>
            <FieldLabel>Top Text</FieldLabel>
            <input
              type="text"
              value={topText}
              onChange={(e) => setTopText(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        )}
        <div>
          <FieldLabel>{mode === 'meme' ? 'Bottom Text' : 'Text'}</FieldLabel>
          <input
            type="text"
            value={bottomText}
            onChange={(e) => setBottomText(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <FieldLabel>Font Size ({fontSize}px)</FieldLabel>
          <input type="range" min={14} max={120} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        {mode === 'text' && (
          <>
            <div>
              <FieldLabel>X Position ({posX}%)</FieldLabel>
              <input type="range" min={0} max={100} value={posX} onChange={(e) => setPosX(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <FieldLabel>Y Position ({posY}%)</FieldLabel>
              <input type="range" min={0} max={100} value={posY} onChange={(e) => setPosY(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
          </>
        )}
        <div className="flex items-center justify-between">
          <FieldLabel>Text Color</FieldLabel>
          <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
        </div>
        {mode === 'caption' && (
          <div className="flex items-center justify-between">
            <FieldLabel>Caption Bar Color</FieldLabel>
            <input type="color" value={barBg} onChange={(e) => setBarBg(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
          </div>
        )}
        <DownloadButton
          disabled={!outputBlob}
          label="Download PNG"
          onClick={() => {
            if (outputBlob) downloadBlob(outputBlob, `${stripExtension(source.file.name)}-${mode}.png`);
          }}
        />
      </PanelCard>
      <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
        {previewUrl && <img src={previewUrl} alt="Output" className="max-h-[460px] max-w-full object-contain rounded" />}
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Sprite Sheet Generator                                                  */
/* -------------------------------------------------------------------------- */
export function SpriteSheetTool({ initialFile, onStatusChange }: ToolProps) {
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [cols, setCols] = useState(4);
  const [padding, setPadding] = useState(4);
  const [previewUrl, setPreviewUrl] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [cssCode, setCssCode] = useState('');

  const addFiles = async (files: File[]) => {
    const loaded = await Promise.all(files.map(loadImageFile));
    setImages((prev) => [...prev, ...loaded]);
    onStatusChange?.(`Added ${loaded.length} sprite(s)`);
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  useEffect(() => {
    if (images.length === 0) return;
    let cancelled = false;
    const build = async () => {
      const cellW = Math.max(...images.map((i) => i.width));
      const cellH = Math.max(...images.map((i) => i.height));
      const rows = Math.ceil(images.length / cols);
      const w = cols * cellW + (cols + 1) * padding;
      const h = rows * cellH + (rows + 1) * padding;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rules: string[] = [];
      images.forEach((img, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const x = padding + c * (cellW + padding);
        const y = padding + r * (cellH + padding);
        ctx.drawImage(img.element, x, y);
        const cls = stripExtension(img.file.name).replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
        rules.push(`.sprite-${cls} { width: ${img.width}px; height: ${img.height}px; background-position: -${x}px -${y}px; }`);
      });
      setCssCode(rules.join('\n'));

      const blob = await canvasToBlob(canvas, 'image/png');
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };
    void build();
    return () => {
      cancelled = true;
    };
  }, [images, cols, padding]);

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        accept="image/*"
        onFiles={addFiles}
        title="Drop sprite icons/frames to pack into a Sprite Sheet"
        subtitle="Generates transparent PNG sprite sheet + CSS background-position classes"
      />
      {images.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <PanelCard className="space-y-3.5">
            <div>
              <FieldLabel>Columns ({cols})</FieldLabel>
              <input type="range" min={1} max={12} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <FieldLabel>Padding ({padding}px)</FieldLabel>
              <input type="range" min={0} max={32} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div className="flex gap-2">
              <DownloadButton
                disabled={!outputBlob}
                label="Download PNG"
                onClick={() => {
                  if (outputBlob) downloadBlob(outputBlob, 'spritesheet.png');
                }}
              />
              <CopyButton text={cssCode} label="Copy CSS" />
            </div>
            <textarea
              readOnly
              rows={6}
              value={cssCode}
              className="w-full p-2 rounded-lg border font-mono text-[11px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </PanelCard>
          <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
            <div className="rounded-lg p-4 w-full flex justify-center" style={CHECKERBOARD_STYLE}>
              {previewUrl && <img src={previewUrl} alt="Sprite sheet" className="max-h-[440px] max-w-full object-contain" />}
            </div>
          </PanelCard>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. App Icon & Text Favicon Generator                                       */
/* -------------------------------------------------------------------------- */
const APP_ICON_SIZES = [16, 32, 48, 64, 128, 180, 192, 512, 1024];

export function AppIconGeneratorTool({
  initialFile,
  onStatusChange,
  textOnly = false,
}: ToolProps & { textOnly?: boolean }) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [text, setText] = useState('A');
  const [bgColor, setBgColor] = useState('#6366f1');
  const [fgColor, setFgColor] = useState('#ffffff');
  const [radiusPct, setRadiusPct] = useState(22);
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);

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

  const drawIcon = (size: number): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const r = (size * radiusPct) / 100;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, r);
    ctx.clip();

    if (source && !textOnly) {
      ctx.drawImage(source.element, 0, 0, size, size);
    } else {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = fgColor;
      ctx.font = `700 ${Math.round(size * 0.54)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.slice(0, 3), size / 2, size / 2 + size * 0.03);
    }
    return c;
  };

  useEffect(() => {
    const c = drawIcon(256);
    setPreviewUrl(c.toDataURL('image/png'));
  }, [source, text, bgColor, fgColor, radiusPct, textOnly]);

  const exportPack = async () => {
    setBusy(true);
    try {
      const entries: { name: string; blob: Blob }[] = [];
      for (const sz of APP_ICON_SIZES) {
        const c = drawIcon(sz);
        entries.push({ name: `icon-${sz}x${sz}.png`, blob: await canvasToBlob(c, 'image/png') });
      }
      const icoBlob = await encodeIco(drawIcon(256), [16, 32, 48, 256]);
      entries.push({ name: 'favicon.ico', blob: icoBlob });
      await downloadZip(entries, 'app-icons.zip');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        {!textOnly && (
          <FileDropZone
            compact
            accept="image/*"
            onFiles={handleFiles}
            title={source ? source.file.name : 'Upload source icon (optional)'}
            subtitle="Or customize text icon below"
          />
        )}
        {(textOnly || !source) && (
          <>
            <div>
              <FieldLabel>Text / Emoji</FieldLabel>
              <input
                type="text"
                maxLength={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border text-[14px] font-bold"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Background</FieldLabel>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
              </div>
              <div>
                <FieldLabel>Foreground</FieldLabel>
                <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
              </div>
            </div>
          </>
        )}
        <div>
          <FieldLabel>Corner Radius ({radiusPct}%)</FieldLabel>
          <input type="range" min={0} max={50} value={radiusPct} onChange={(e) => setRadiusPct(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div className="flex flex-wrap gap-2">
          <DownloadButton
            disabled={busy}
            label={busy ? 'Packing…' : 'Download Icon Pack (ZIP)'}
            onClick={() => void exportPack()}
          />
          <DownloadButton
            primary={false}
            label="Save .ICO"
            onClick={async () => {
              const ico = await encodeIco(drawIcon(256), [16, 32, 48, 256]);
              downloadBlob(ico, 'favicon.ico');
            }}
          />
        </div>
      </PanelCard>
      <PanelCard className="lg:col-span-2 flex flex-col items-center justify-center gap-4 p-6" >
        <div className="p-8 rounded-xl" style={CHECKERBOARD_STYLE}>
          {previewUrl && <img src={previewUrl} alt="Icon preview" className="w-40 h-40 object-contain" />}
        </div>
        <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
          Includes {APP_ICON_SIZES.join(', ')}px PNGs + multi-size favicon.ico
        </p>
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Background / Mesh Gradient / Pattern / Noise / CSS Pattern Generators   */
/* -------------------------------------------------------------------------- */
export type GeneratorMode = 'background' | 'mesh' | 'pattern' | 'noise' | 'css-pattern';

export function BackgroundPatternGenerator({
  mode = 'background',
}: ToolProps & { mode?: GeneratorMode }) {
  const [color1, setColor1] = useState('#6366f1');
  const [color2, setColor2] = useState('#ec4899');
  const [color3, setColor3] = useState('#06b6d4');
  const [scale, setScale] = useState(32);
  const [intensity, setIntensity] = useState(40);
  const [patternType, setPatternType] = useState<'dots' | 'grid' | 'stripes' | 'checker'>('dots');
  const [previewUrl, setPreviewUrl] = useState('');
  const [cssCode, setCssCode] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 1200;
    const h = 800;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (mode === 'background') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, color1);
      grad.addColorStop(0.5, color2);
      grad.addColorStop(1, color3);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      setCssCode(`background: linear-gradient(135deg, ${color1} 0%, ${color2} 50%, ${color3} 100%);`);
    } else if (mode === 'mesh') {
      ctx.fillStyle = color1;
      ctx.fillRect(0, 0, w, h);
      const blobs = [
        { x: w * 0.2, y: h * 0.25, r: w * 0.5, c: color2 },
        { x: w * 0.8, y: h * 0.75, r: w * 0.55, c: color3 },
        { x: w * 0.75, y: h * 0.2, r: w * 0.4, c: color2 },
      ];
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      setCssCode(
        `background-color: ${color1};\nbackground-image:\n  radial-gradient(at 20% 25%, ${color2} 0px, transparent 50%),\n  radial-gradient(at 80% 75%, ${color3} 0px, transparent 55%);`,
      );
    } else if (mode === 'noise') {
      ctx.fillStyle = color1;
      ctx.fillRect(0, 0, w, h);
      const id = ctx.getImageData(0, 0, w, h);
      const d = id.data;
      const amt = intensity * 1.8;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * amt;
        d[i] = Math.min(255, Math.max(0, d[i] + n));
        d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
        d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
      }
      ctx.putImageData(id, 0, 0);
      setCssCode(`background-color: ${color1}; /* Export PNG for tileable grain texture */`);
    } else {
      ctx.fillStyle = color1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color2;
      ctx.strokeStyle = color2;
      const s = Math.max(8, scale);
      if (patternType === 'dots') {
        for (let y = s / 2; y < h; y += s) {
          for (let x = s / 2; x < w; x += s) {
            ctx.beginPath();
            ctx.arc(x, y, Math.max(2, s * 0.14), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        setCssCode(`background-color: ${color1};\nbackground-image: radial-gradient(${color2} ${Math.max(1, Math.round(s * 0.12))}px, transparent 0);\nbackground-size: ${s}px ${s}px;`);
      } else if (patternType === 'grid') {
        ctx.lineWidth = 1.5;
        for (let x = 0; x < w; x += s) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += s) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        setCssCode(`background-color: ${color1};\nbackground-image: linear-gradient(${color2} 1px, transparent 1px), linear-gradient(90deg, ${color2} 1px, transparent 1px);\nbackground-size: ${s}px ${s}px;`);
      } else if (patternType === 'stripes') {
        ctx.lineWidth = s * 0.4;
        for (let x = -h; x < w + h; x += s) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + h, h);
          ctx.stroke();
        }
        setCssCode(`background: repeating-linear-gradient(45deg, ${color1}, ${color1} ${s / 2}px, ${color2} ${s / 2}px, ${color2} ${s}px);`);
      } else {
        for (let y = 0; y < h; y += s) {
          for (let x = 0; x < w; x += s) {
            if (((x / s + y / s) | 0) % 2 === 0) ctx.fillRect(x, y, s, s);
          }
        }
        setCssCode(`background-color: ${color1};\nbackground-image: conic-gradient(${color2} 90deg, ${color1} 90deg 180deg, ${color2} 180deg 270deg, ${color1} 270deg);\nbackground-size: ${s * 2}px ${s * 2}px;`);
      }
    }

    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [mode, color1, color2, color3, scale, intensity, patternType]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <PanelCard className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <div>
            <FieldLabel>Color 1</FieldLabel>
            <input type="color" value={color1} onChange={(e) => setColor1(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
          </div>
          {mode !== 'noise' && (
            <div>
              <FieldLabel>Color 2</FieldLabel>
              <input type="color" value={color2} onChange={(e) => setColor2(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
            </div>
          )}
          {(mode === 'background' || mode === 'mesh') && (
            <div>
              <FieldLabel>Color 3</FieldLabel>
              <input type="color" value={color3} onChange={(e) => setColor3(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
            </div>
          )}
        </div>

        {(mode === 'pattern' || mode === 'css-pattern') && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {(['dots', 'grid', 'stripes', 'checker'] as const).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setPatternType(pt)}
                  className="h-8 rounded-lg border text-[12px] capitalize cursor-pointer"
                  style={{
                    backgroundColor: patternType === pt ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    borderColor: patternType === pt ? 'var(--accent)' : 'var(--border-hairline)',
                    color: patternType === pt ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {pt}
                </button>
              ))}
            </div>
            <div>
              <FieldLabel>Pattern Scale ({scale}px)</FieldLabel>
              <input type="range" min={8} max={96} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
          </>
        )}

        {mode === 'noise' && (
          <div>
            <FieldLabel>Grain Intensity ({intensity}%)</FieldLabel>
            <input type="range" min={5} max={100} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <FieldLabel>CSS Snippet</FieldLabel>
            <CopyButton text={cssCode} />
          </div>
          <textarea
            readOnly
            rows={4}
            value={cssCode}
            className="w-full p-2 rounded-lg border font-mono text-[11px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>

        <DownloadButton
          label="Download PNG (1200×800)"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `${mode}.png`);
          }}
        />
      </PanelCard>

      <PanelCard className="lg:col-span-2 flex items-center justify-center p-4">
        <canvas ref={canvasRef} className="hidden" />
        {previewUrl && <img src={previewUrl} alt="Generated" className="max-h-[440px] w-full object-contain rounded border" style={{ borderColor: 'var(--border-hairline)' }} />}
      </PanelCard>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Webcam Photo Capture                                                    */
/* -------------------------------------------------------------------------- */
export function WebcamPhotoTool({ onStatusChange }: ToolProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [mirror, setMirror] = useState(true);
  const [capturedUrl, setCapturedUrl] = useState('');
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCamera = async () => {
    setError(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
      onStatusChange?.('Camera active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Camera permission denied or unavailable');
    }
  };

  useEffect(() => {
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [stream]);

  const takePhoto = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    const blob = await canvasToBlob(canvas, 'image/png');
    const url = URL.createObjectURL(blob);
    setCapturedBlob(blob);
    setCapturedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    onStatusChange?.(`Captured ${canvas.width}x${canvas.height} photo`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Live Camera
          </span>
          <label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
            <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="accent-[var(--accent)]" />
            Mirror
          </label>
        </div>

        <div className="rounded-lg overflow-hidden bg-black aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
            style={{ transform: mirror ? 'scaleX(-1)' : undefined }}
          />
        </div>

        {error && <p className="text-[12px] text-red-500">{error}</p>}

        <div className="flex gap-2">
          {!stream ? (
            <button
              type="button"
              onClick={() => void startCamera()}
              className="h-9 px-4 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Camera size={15} /> Start Camera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void takePhoto()}
                className="h-9 px-4 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                <Camera size={15} /> Capture Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  stream.getTracks().forEach((t) => t.stop());
                  setStream(null);
                }}
                className="h-9 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                Stop
              </button>
            </>
          )}
        </div>
      </PanelCard>

      <PanelCard className="space-y-3 flex flex-col justify-between">
        <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
          Captured Snapshot
        </span>
        <div className="rounded-lg border flex-1 min-h-[240px] flex items-center justify-center p-2" style={{ borderColor: 'var(--border-hairline)', ...CHECKERBOARD_STYLE }}>
          {capturedUrl ? (
            <img src={capturedUrl} alt="Snapshot" className="max-h-[340px] max-w-full rounded" />
          ) : (
            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              No photo captured yet
            </p>
          )}
        </div>
        <DownloadButton
          disabled={!capturedBlob}
          label="Download PNG"
          onClick={() => {
            if (capturedBlob) downloadBlob(capturedBlob, `webcam-${Date.now()}.png`);
          }}
        />
      </PanelCard>
    </div>
  );
}
