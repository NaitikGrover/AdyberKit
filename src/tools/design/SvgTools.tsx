import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160" fill="none">
  <!-- Sample geometric emblem -->
  <rect x="12" y="12" width="136" height="136" rx="28" fill="#2563EB" />
  <circle cx="80" cy="80" r="42" fill="#FFFFFF" fill-opacity="0.18" />
  <path d="M56 84L72 100L106 62" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

export const SvgOptimizerTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [svgCode, setSvgCode] = useState(initialText ?? SAMPLE_SVG);
  const [stripComments, setStripComments] = useState(true);
  const [stripMetadata, setStripMetadata] = useState(true);
  const [collapseWhitespace, setCollapseWhitespace] = useState(true);

  useEffect(() => {
    if (initialText != null) setSvgCode(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((c) => setSvgCode(c)).catch(() => {});
  }, [initialFile]);

  const optimized = useMemo(() => {
    let out = svgCode;
    if (stripComments) out = out.replace(/<!--[\s\S]*?-->/g, '');
    if (stripMetadata) {
      out = out
        .replace(/<\?xml[\s\S]*?\?>/gi, '')
        .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
        .replace(/\s+(?:xmlns:)?(?:inkscape|sodipodi):[a-zA-Z0-9_-]+="[^"]*"/g, '');
    }
    if (collapseWhitespace) {
      out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    }
    return out;
  }, [svgCode, stripComments, stripMetadata, collapseWhitespace]);

  const rawBytes = useMemo(() => new Blob([svgCode]).size, [svgCode]);
  const optBytes = useMemo(() => new Blob([optimized]).size, [optimized]);
  const savingsPct = rawBytes > 0 ? Math.max(0, Math.round(((rawBytes - optBytes) / rawBytes) * 100)) : 0;

  useEffect(() => {
    onStatusChange?.(`${formatBytes(rawBytes)} → ${formatBytes(optBytes)} (−${savingsPct}%)`);
  }, [rawBytes, optBytes, savingsPct, onStatusChange]);

  const handleDownload = () => {
    const blob = new Blob([optimized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'optimized.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept=".svg,image/svg+xml"
        onFiles={(files) => files[0]?.text().then(setSvgCode)}
        title="Drop an SVG file to optimize"
        compact
      />

      <PanelCard padding="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={stripComments} onChange={(e) => setStripComments(e.target.checked)} className="rounded accent-[var(--accent)]" />
              <span>Strip comments</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.target.checked)} className="rounded accent-[var(--accent)]" />
              <span>Strip metadata & XML decl</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={collapseWhitespace} onChange={(e) => setCollapseWhitespace(e.target.checked)} className="rounded accent-[var(--accent)]" />
              <span>Minify whitespace</span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-mono-code px-2 py-1 rounded" style={{ backgroundColor: 'var(--positive-soft)', color: 'var(--positive)' }}>
              −{savingsPct}% ({formatBytes(optBytes)})
            </span>
            <CopyButton text={optimized} label="Copy SVG" />
            <DownloadButton onClick={handleDownload} disabled={!optimized} label="Download" />
          </div>
        </div>
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-1.5">
            <FieldLabel>Input SVG ({formatBytes(rawBytes)})</FieldLabel>
            <button type="button" onClick={() => setSvgCode('')} className="text-[11px] inline-flex items-center gap-1 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
              <Trash2 size={12} /> Clear
            </button>
          </div>
          <textarea
            value={svgCode}
            onChange={(e) => setSvgCode(e.target.value)}
            className="w-full min-h-[260px] p-3 rounded-lg border font-mono-code text-[12px] outline-none resize-y"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <PanelCard padding="p-4">
          <FieldLabel>Optimized SVG ({formatBytes(optBytes)})</FieldLabel>
          <textarea
            readOnly
            value={optimized}
            className="w-full min-h-[260px] p-3 rounded-lg border font-mono-code text-[12px] outline-none resize-y"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>
    </div>
  );
};

export const SvgInspectorTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [svgCode, setSvgCode] = useState(initialText ?? SAMPLE_SVG);

  useEffect(() => {
    if (initialText != null) setSvgCode(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((c) => setSvgCode(c)).catch(() => {});
  }, [initialFile]);

  const info = useMemo(() => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgCode, 'image/svg+xml');
    const err = doc.querySelector('parsererror');
    const svg = doc.querySelector('svg');
    if (err || !svg) return null;

    const tags = ['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'text', 'g'];
    const breakdown = tags
      .map((t) => ({ tag: t, count: svg.querySelectorAll(t).length }))
      .filter((b) => b.count > 0);

    const colors = new Set<string>();
    svg.querySelectorAll('*').forEach((el) => {
      const fill = el.getAttribute('fill');
      const stroke = el.getAttribute('stroke');
      if (fill && fill !== 'none') colors.add(fill);
      if (stroke && stroke !== 'none') colors.add(stroke);
    });

    return {
      width: svg.getAttribute('width') ?? 'auto',
      height: svg.getAttribute('height') ?? 'auto',
      viewBox: svg.getAttribute('viewBox') ?? 'none',
      totalElements: svg.querySelectorAll('*').length,
      breakdown,
      colors: Array.from(colors),
    };
  }, [svgCode]);

  useEffect(() => {
    if (info) onStatusChange?.(`viewBox ${info.viewBox} · ${info.totalElements} elements`);
    else onStatusChange?.('Invalid SVG');
  }, [info, onStatusChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard padding="p-4" className="space-y-3">
          <FieldLabel>SVG Markup</FieldLabel>
          <textarea
            value={svgCode}
            onChange={(e) => setSvgCode(e.target.value)}
            className="w-full min-h-[260px] p-3 rounded-lg border font-mono-code text-[12px] outline-none resize-y"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <div className="space-y-4">
          <PanelCard padding="p-6" className="min-h-[180px] flex items-center justify-center">
            {info ? (
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgCode)}`}
                alt="SVG preview"
                className="max-w-full max-h-40"
              />
            ) : (
              <span className="text-[13px]" style={{ color: 'var(--negative)' }}>
                Invalid SVG markup
              </span>
            )}
          </PanelCard>

          {info && (
            <PanelCard padding="p-4" className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Width: </span>
                  <strong className="font-mono-code">{info.width}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Height: </span>
                  <strong className="font-mono-code">{info.height}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>viewBox: </span>
                  <strong className="font-mono-code">{info.viewBox}</strong>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {info.breakdown.map((b) => (
                  <span key={b.tag} className="px-2 py-0.5 rounded border font-mono-code text-[11px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                    &lt;{b.tag}&gt; × {b.count}
                  </span>
                ))}
              </div>
              {info.colors.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Colors:</span>
                  {info.colors.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono-code text-[11px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                      <span className="w-3 h-3 rounded-sm border" style={{ backgroundColor: c, borderColor: 'var(--border-hairline)' }} />
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </PanelCard>
          )}
        </div>
      </div>
    </div>
  );
};
