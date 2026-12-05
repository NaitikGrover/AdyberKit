import React, { useEffect, useMemo, useState } from 'react';
import { Minimize2, Moon, Sun, Grid } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
  DownloadButton,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160" fill="none">
  <!-- Sample geometric emblem -->
  <rect x="12" y="12" width="136" height="136" rx="28" fill="#2563EB" />
  <circle cx="80" cy="80" r="42" fill="#FFFFFF" fill-opacity="0.18" />
  <path d="M56 84L72 100L106 62" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

function minifySvgCode(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/\s+(?:xmlns:)?(?:inkscape|sodipodi):[a-zA-Z0-9_-]+="[^"]*"/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function parseSvgMeta(raw: string): {
  valid: boolean;
  width: number;
  height: number;
  viewBox: string;
  shapeCount: number;
} {
  if (!raw.trim()) {
    return { valid: false, width: 0, height: 0, viewBox: '—', shapeCount: 0 };
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  const svgEl = doc.querySelector('svg');
  if (parserError || !svgEl) {
    return { valid: false, width: 0, height: 0, viewBox: '—', shapeCount: 0 };
  }

  const viewBox = svgEl.getAttribute('viewBox') ?? '—';
  let width = parseFloat(svgEl.getAttribute('width') ?? '');
  let height = parseFloat(svgEl.getAttribute('height') ?? '');

  if ((Number.isNaN(width) || Number.isNaN(height)) && viewBox !== '—') {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && !parts.some(Number.isNaN)) {
      if (Number.isNaN(width)) width = parts[2];
      if (Number.isNaN(height)) height = parts[3];
    }
  }

  const shapeCount = svgEl.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse').length;

  return {
    valid: true,
    width: Number.isNaN(width) || width <= 0 ? 256 : width,
    height: Number.isNaN(height) || height <= 0 ? 256 : height,
    viewBox,
    shapeCount,
  };
}

export const SvgViewer: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [svgCode, setSvgCode] = useState<string>(initialText ?? SAMPLE_SVG);
  const [bgMode, setBgMode] = useState<'checker' | 'light' | 'dark'>('checker');
  const [pngScale, setPngScale] = useState<number>(2);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    if (initialText != null) setSvgCode(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((content) => setSvgCode(content)).catch(() => {});
  }, [initialFile]);

  const meta = useMemo(() => parseSvgMeta(svgCode), [svgCode]);
  const rawBytes = useMemo(() => new Blob([svgCode]).size, [svgCode]);
  const minifiedCode = useMemo(() => minifySvgCode(svgCode), [svgCode]);
  const minBytes = useMemo(() => new Blob([minifiedCode]).size, [minifiedCode]);

  const previewUrl = useMemo(() => {
    if (!meta.valid) return null;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgCode)}`;
  }, [svgCode, meta.valid]);

  useEffect(() => {
    if (meta.valid) {
      onStatusChange?.(`${meta.width}×${meta.height} · ${meta.shapeCount} shapes · ${formatBytes(rawBytes)}`);
    } else {
      onStatusChange?.('Invalid SVG');
    }
  }, [meta, rawBytes, onStatusChange]);

  const handleMinify = () => {
    if (!svgCode.trim()) return;
    setSvgCode(minifiedCode);
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'graphic.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    if (!meta.valid || !previewUrl) return;
    setExportError(null);
    const img = new Image();
    img.onload = () => {
      const w = Math.max(1, Math.round(meta.width * pngScale));
      const h = Math.max(1, Math.round(meta.height * pngScale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setExportError('Canvas context unavailable.');
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (!blob) {
          setExportError('Failed to encode PNG.');
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `graphic-${pngScale}x.png`;
        a.click();
        URL.revokeObjectURL(url);
      }, 'image/png');
    };
    img.onerror = () => setExportError('Could not rasterize SVG to PNG.');
    img.src = previewUrl;
  };

  const previewBgStyle: React.CSSProperties =
    bgMode === 'light'
      ? { backgroundColor: '#ffffff' }
      : bgMode === 'dark'
        ? { backgroundColor: '#131316' }
        : {
            backgroundColor: '#f4f4f6',
            backgroundImage:
              'linear-gradient(45deg, #e4e4e7 25%, transparent 25%), linear-gradient(-45deg, #e4e4e7 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e4e4e7 75%), linear-gradient(-45deg, transparent 75%, #e4e4e7 75%)',
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
          };

  const savingsPct = rawBytes > 0 ? Math.max(0, Math.round(((rawBytes - minBytes) / rawBytes) * 100)) : 0;

  return (
    <div className="space-y-4">
      <FileDropZone
        accept=".svg,image/svg+xml"
        compact
        title="Drop an .svg file here or click to load"
        subtitle="Inspect dimensions, minify markup, and export to PNG locally"
        onFiles={(files) => {
          files[0]?.text().then((content) => setSvgCode(content)).catch(() => {});
        }}
      />

      <PanelCard padding="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-[12px]">
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Dimensions: </span>
              <span className="font-mono-code font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {meta.valid ? `${meta.width} × ${meta.height}` : '—'}
              </span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Shapes: </span>
              <span className="font-mono-code font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {meta.shapeCount}
              </span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Size: </span>
              <span className="font-mono-code font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {formatBytes(rawBytes)}
              </span>
              {savingsPct > 0 && (
                <span className="ml-1.5 text-[11px]" style={{ color: 'var(--positive)' }}>
                  (Minifiable -{savingsPct}%)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMinify}
              disabled={!meta.valid}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium border cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Minimize2 size={13} />
              <span>Minify SVG</span>
            </button>
            <CopyButton text={svgCode} label="Copy SVG" />
            <DownloadButton label="Download .svg" primary={false} disabled={!meta.valid} onClick={handleDownloadSvg} />
            <div className="inline-flex items-center gap-1.5">
              <select
                value={pngScale}
                onChange={(e) => setPngScale(Number(e.target.value))}
                className="h-8 px-2 rounded-lg border text-[12px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
                aria-label="PNG export scale"
              >
                <option value={1}>1x</option>
                <option value={2}>2x</option>
                <option value={3}>3x</option>
                <option value={4}>4x</option>
              </select>
              <DownloadButton label="Export PNG" disabled={!meta.valid} onClick={handleExportPng} />
            </div>
          </div>
        </div>
        {exportError && (
          <p className="text-[12px] mt-2" style={{ color: 'var(--negative)' }}>
            {exportError}
          </p>
        )}
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard padding="p-0" className="overflow-hidden flex flex-col">
          <div
            className="px-3.5 py-2 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              SVG Markup
            </span>
            <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
              viewBox: {meta.viewBox}
            </span>
          </div>
          <textarea
            value={svgCode}
            onChange={(e) => setSvgCode(e.target.value)}
            placeholder="Paste <svg>...</svg> markup here..."
            spellCheck={false}
            className="w-full min-h-[340px] p-4 bg-transparent resize-y outline-none font-mono-code text-[12px] leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <PanelCard padding="p-0" className="overflow-hidden flex flex-col">
          <div
            className="px-3.5 py-2 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Preview
            </span>
            <div
              className="inline-flex rounded-md p-0.5 border"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              {(
                [
                  { id: 'checker', label: 'Grid', icon: Grid },
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBgMode(id)}
                  className="inline-flex items-center gap-1 h-6 px-2 rounded text-[11px] font-medium cursor-pointer"
                  style={
                    bgMode === id
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  <Icon size={11} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            className="flex-1 min-h-[340px] flex items-center justify-center p-6 overflow-auto"
            style={previewBgStyle}
          >
            {meta.valid && previewUrl ? (
              <img
                src={previewUrl}
                alt="SVG preview"
                className="max-w-full max-h-[300px] object-contain"
              />
            ) : (
              <div
                className="px-4 py-2 rounded-lg text-[13px] font-medium"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--negative)' }}
              >
                Invalid SVG markup
              </div>
            )}
          </div>
        </PanelCard>
      </div>
    </div>
  );
};
