import React, { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

const SCALE_RATIOS = [
  { label: '1.125 — Major Second', value: 1.125 },
  { label: '1.200 — Minor Third', value: 1.2 },
  { label: '1.250 — Major Third', value: 1.25 },
  { label: '1.333 — Perfect Fourth', value: 1.333 },
  { label: '1.414 — Augmented Fourth', value: 1.414 },
  { label: '1.500 — Perfect Fifth', value: 1.5 },
  { label: '1.618 — Golden Ratio', value: 1.618 },
];

// ---------------------------------------------------------------------------
// 1. Type Scale Generator
// ---------------------------------------------------------------------------

export const TypeScaleTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [basePx, setBasePx] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [sample, setSample] = useState('The quick brown fox jumps over the lazy dog');

  const steps = useMemo(() => {
    const defs = [
      { name: 'xs', exp: -2 },
      { name: 'sm', exp: -1 },
      { name: 'base', exp: 0 },
      { name: 'lg', exp: 1 },
      { name: 'xl', exp: 2 },
      { name: '2xl', exp: 3 },
      { name: '3xl', exp: 4 },
      { name: '4xl', exp: 5 },
    ];
    return defs.map((d) => {
      const px = basePx * Math.pow(ratio, d.exp);
      return {
        name: d.name,
        px: Number(px.toFixed(2)),
        rem: Number((px / basePx).toFixed(3)),
      };
    });
  }, [basePx, ratio]);

  const cssVars = useMemo(
    () => `:root {\n${steps.map((s) => `  --text-${s.name}: ${s.rem}rem; /* ${s.px}px */`).join('\n')}\n}`,
    [steps],
  );

  useEffect(() => {
    onStatusChange?.(`${basePx}px · ratio ${ratio}`);
  }, [basePx, ratio, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <FieldLabel>Base Size (px)</FieldLabel>
            <input
              type="number"
              min={10}
              max={32}
              value={basePx}
              onChange={(e) => setBasePx(Math.max(10, Number(e.target.value) || 16))}
              className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Scale Ratio</FieldLabel>
            <select
              value={ratio}
              onChange={(e) => setRatio(Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg border text-[13px] outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {SCALE_RATIOS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Preview Text</FieldLabel>
            <input
              type="text"
              value={sample}
              onChange={(e) => setSample(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border text-[13px] outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
      </PanelCard>

      <PanelCard padding="p-4" className="space-y-3">
        {[...steps].reverse().map((s) => (
          <div
            key={s.name}
            className="flex items-baseline gap-4 pb-3 border-b last:border-b-0 last:pb-0 overflow-hidden"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="w-28 shrink-0 font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{s.name}</span> · {s.px}px
            </div>
            <div className="truncate font-semibold" style={{ fontSize: `${s.px}px`, lineHeight: 1.25, color: 'var(--text-primary)' }}>
              {sample || 'Sample'}
            </div>
          </div>
        ))}
      </PanelCard>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>CSS Custom Properties</FieldLabel>
          <CopyButton text={cssVars} label="Copy CSS" />
        </div>
        <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {cssVars}
        </pre>
      </PanelCard>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. CSS Clamp Generator
// ---------------------------------------------------------------------------

export const ClampGeneratorTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [minPx, setMinPx] = useState(16);
  const [maxPx, setMaxPx] = useState(36);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1280);
  const [basePx, setBasePx] = useState(16);
  const [testVw, setTestVw] = useState(768);

  const clampValue = useMemo(() => {
    const range = maxVw - minVw;
    if (range <= 0) return `clamp(${minPx}px, 2vw, ${maxPx}px)`;
    const minRem = minPx / basePx;
    const maxRem = maxPx / basePx;
    const slope = ((maxPx - minPx) / range) * 100;
    const intercept = (-minVw * ((maxPx - minPx) / range) + minPx) / basePx;
    const sign = intercept >= 0 ? '+' : '-';
    return `clamp(${minRem.toFixed(3)}rem, ${slope.toFixed(3)}vw ${sign} ${Math.abs(intercept).toFixed(4)}rem, ${maxRem.toFixed(3)}rem)`;
  }, [minPx, maxPx, minVw, maxVw, basePx]);

  const computedAtTest = useMemo(() => {
    if (maxVw <= minVw) return minPx;
    const t = Math.min(1, Math.max(0, (testVw - minVw) / (maxVw - minVw)));
    return Number((minPx + t * (maxPx - minPx)).toFixed(2));
  }, [testVw, minVw, maxVw, minPx, maxPx]);

  const cssSnippet = `font-size: ${clampValue};`;

  useEffect(() => {
    onStatusChange?.(`${minPx}px → ${maxPx}px (${computedAtTest}px @ ${testVw}px)`);
  }, [minPx, maxPx, computedAtTest, testVw, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Min Size (px)', val: minPx, set: setMinPx },
          { label: 'Max Size (px)', val: maxPx, set: setMaxPx },
          { label: 'Min Viewport (px)', val: minVw, set: setMinVw },
          { label: 'Max Viewport (px)', val: maxVw, set: setMaxVw },
          { label: 'Root Base (px)', val: basePx, set: setBasePx },
        ].map((f) => (
          <div key={f.label}>
            <FieldLabel>{f.label}</FieldLabel>
            <input
              type="number"
              value={f.val}
              onChange={(e) => f.set(Number(e.target.value) || 0)}
              className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        ))}
      </PanelCard>

      <PanelCard padding="p-4" className="space-y-3">
        <div className="flex items-center justify-between text-[12px]">
          <span style={{ color: 'var(--text-secondary)' }}>Simulate Viewport Width: <strong>{testVw}px</strong></span>
          <span className="font-mono-code font-semibold" style={{ color: 'var(--accent)' }}>
            Computed: {computedAtTest}px
          </span>
        </div>
        <input
          type="range"
          min={320}
          max={1920}
          value={testVw}
          onChange={(e) => setTestVw(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
        />
        <div className="p-5 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          <div className="font-bold tracking-tight" style={{ fontSize: `${computedAtTest}px`, lineHeight: 1.2, color: 'var(--text-primary)' }}>
            Fluid Typography Preview
          </div>
        </div>
      </PanelCard>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>CSS Clamp Output</FieldLabel>
          <CopyButton text={cssSnippet} label="Copy CSS" />
        </div>
        <pre className="p-3 rounded-lg border font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {cssSnippet}
        </pre>
      </PanelCard>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Responsive Font Calculator
// ---------------------------------------------------------------------------

export const ResponsiveFontTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [mobilePx, setMobilePx] = useState(16);
  const [desktopPx, setDesktopPx] = useState(24);
  const [basePx, setBasePx] = useState(16);

  const breakpoints = useMemo(() => {
    const pts = [
      { name: 'Mobile', width: 375 },
      { name: 'Tablet', width: 768 },
      { name: 'Laptop', width: 1024 },
      { name: 'Desktop', width: 1440 },
    ];
    return pts.map((p) => {
      const t = Math.min(1, Math.max(0, (p.width - 375) / (1440 - 375)));
      const px = Number((mobilePx + t * (desktopPx - mobilePx)).toFixed(2));
      const rem = Number((px / basePx).toFixed(3));
      return { ...p, px, rem };
    });
  }, [mobilePx, desktopPx, basePx]);

  const cssSnippet = useMemo(() => {
    const slope = ((desktopPx - mobilePx) / (1440 - 375)) * 100;
    const intercept = (-375 * ((desktopPx - mobilePx) / (1440 - 375)) + mobilePx) / basePx;
    const sign = intercept >= 0 ? '+' : '-';
    return `font-size: clamp(${(mobilePx / basePx).toFixed(3)}rem, ${slope.toFixed(3)}vw ${sign} ${Math.abs(intercept).toFixed(4)}rem, ${(desktopPx / basePx).toFixed(3)}rem);`;
  }, [mobilePx, desktopPx, basePx]);

  useEffect(() => {
    onStatusChange?.(`${mobilePx}px → ${desktopPx}px`);
  }, [mobilePx, desktopPx, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <FieldLabel>Mobile Size @ 375px (px)</FieldLabel>
          <input type="number" value={mobilePx} onChange={(e) => setMobilePx(Number(e.target.value) || 12)} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div>
          <FieldLabel>Desktop Size @ 1440px (px)</FieldLabel>
          <input type="number" value={desktopPx} onChange={(e) => setDesktopPx(Number(e.target.value) || 16)} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div>
          <FieldLabel>Root Base (px)</FieldLabel>
          <input type="number" value={basePx} onChange={(e) => setBasePx(Math.max(8, Number(e.target.value) || 16))} className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
      </PanelCard>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {breakpoints.map((bp) => (
          <PanelCard key={bp.name} padding="p-4">
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {bp.name} ({bp.width}px)
            </div>
            <div className="text-[20px] font-semibold font-mono-code mt-1" style={{ color: 'var(--text-primary)' }}>
              {bp.px}px
            </div>
            <div className="text-[12px] font-mono-code" style={{ color: 'var(--text-secondary)' }}>
              {bp.rem}rem
            </div>
          </PanelCard>
        ))}
      </div>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Fluid CSS Rule</FieldLabel>
          <CopyButton text={cssSnippet} label="Copy CSS" />
        </div>
        <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {cssSnippet}
        </pre>
      </PanelCard>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Font Pairing Explorer
// ---------------------------------------------------------------------------

const FONT_PAIRINGS = [
  {
    id: 'editorial',
    name: 'Editorial Classic',
    heading: 'Georgia, "Times New Roman", serif',
    headingLabel: 'Georgia Serif',
    body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    bodyLabel: 'System Sans',
    note: 'High contrast between literary serif headings and crisp UI body text.',
  },
  {
    id: 'saas',
    name: 'Modern SaaS',
    heading: '"Inter", system-ui, -apple-system, sans-serif',
    headingLabel: 'Inter / System Sans',
    body: '"Inter", system-ui, -apple-system, sans-serif',
    bodyLabel: 'Inter / System Sans',
    note: 'Tight tracking on bold headings paired with neutral geometric body copy.',
  },
  {
    id: 'technical',
    name: 'Developer Docs',
    heading: 'system-ui, -apple-system, sans-serif',
    headingLabel: 'System Sans',
    body: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    bodyLabel: 'System Monospace',
    note: 'Clean sans-serif hierarchy with monospace accents for technical clarity.',
  },
  {
    id: 'classic-humanist',
    name: 'Humanist Studio',
    heading: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
    headingLabel: 'Palatino Serif',
    body: '"Trebuchet MS", "Segoe UI", sans-serif',
    bodyLabel: 'Humanist Sans',
    note: 'Warm, approachable proportions ideal for portfolios and long-form essays.',
  },
];

export const FontPairingTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [selectedId, setSelectedId] = useState(FONT_PAIRINGS[0].id);
  const [headingText, setHeadingText] = useState('Design with clarity and intention');
  const [bodyText, setBodyText] = useState(
    'Good typography establishes visual hierarchy without shouting. Pair contrasting voices for headings and body text to guide the reader naturally.',
  );

  const pairing = FONT_PAIRINGS.find((p) => p.id === selectedId) ?? FONT_PAIRINGS[0];
  const cssSnippet = `h1, h2, h3 {\n  font-family: ${pairing.heading};\n}\nbody {\n  font-family: ${pairing.body};\n}`;

  useEffect(() => {
    onStatusChange?.(pairing.name);
  }, [pairing.name, onStatusChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {FONT_PAIRINGS.map((p) => {
          const active = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className="p-3 rounded-lg border text-left cursor-pointer transition-colors"
              style={
                active
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--text-primary)' }
                  : { backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }
              }
            >
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>{p.name}</div>
              <div className="text-[11px] mt-0.5 truncate">{p.headingLabel} + {p.bodyLabel}</div>
            </button>
          );
        })}
      </div>

      <PanelCard padding="p-6" className="space-y-4">
        <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
          {pairing.note}
        </div>
        <h2
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => setHeadingText(e.currentTarget.textContent ?? '')}
          className="text-3xl font-bold tracking-tight outline-none"
          style={{ fontFamily: pairing.heading, color: 'var(--text-primary)' }}
        >
          {headingText}
        </h2>
        <p
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => setBodyText(e.currentTarget.textContent ?? '')}
          className="text-[15px] leading-relaxed outline-none max-w-2xl"
          style={{ fontFamily: pairing.body, color: 'var(--text-secondary)' }}
        >
          {bodyText}
        </p>
      </PanelCard>

      <PanelCard padding="p-4">
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>CSS Font Stack</FieldLabel>
          <CopyButton text={cssSnippet} label="Copy CSS" />
        </div>
        <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {cssSnippet}
        </pre>
      </PanelCard>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Font Inspector
// ---------------------------------------------------------------------------

export const FontInspectorTool: React.FC<ToolProps> = ({ initialFile, onStatusChange }) => {
  const [fontName, setFontName] = useState<string>('System UI (Default)');
  const [loadedFamily, setLoadedFamily] = useState<string>('system-ui, sans-serif');
  const [fileSize, setFileSize] = useState<number>(0);
  const [previewText, setPreviewText] = useState('Sphinx of black quartz, judge my vow. 0123456789');
  const [error, setError] = useState<string | null>(null);

  const loadFontFile = async (file: File) => {
    setError(null);
    try {
      const buffer = await file.arrayBuffer();
      const familyId = `inspected-font-${Date.now()}`;
      const face = new FontFace(familyId, buffer);
      await face.load();
      document.fonts.add(face);
      setFontName(file.name);
      setFileSize(file.size);
      setLoadedFamily(`"${familyId}", system-ui, sans-serif`);
      onStatusChange?.(`${file.name} · ${formatBytes(file.size)}`);
    } catch {
      setError('Could not load font file. Please provide a valid .ttf, .otf, .woff, or .woff2 file.');
    }
  };

  useEffect(() => {
    if (initialFile) loadFontFile(initialFile);
  }, [initialFile]);

  const sizes = [12, 16, 20, 28, 40];

  return (
    <div className="space-y-4">
      <FileDropZone
        accept=".ttf,.otf,.woff,.woff2"
        onFiles={(files) => files[0] && loadFontFile(files[0])}
        title="Drop a font file (.ttf, .otf, .woff, .woff2)"
        subtitle="Loaded locally via browser FontFace API — zero upload"
        compact
      />

      {error && (
        <div className="p-3 rounded-lg text-[13px]" style={{ backgroundColor: 'var(--negative-soft)', color: 'var(--negative)' }}>
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <PanelCard padding="p-3.5">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Active Font</div>
          <div className="text-[14px] font-semibold truncate mt-0.5" style={{ color: 'var(--text-primary)' }}>{fontName}</div>
        </PanelCard>
        <PanelCard padding="p-3.5">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>File Size</div>
          <div className="text-[14px] font-semibold font-mono-code mt-0.5" style={{ color: 'var(--text-primary)' }}>
            {fileSize > 0 ? formatBytes(fileSize) : 'Built-in'}
          </div>
        </PanelCard>
        <PanelCard padding="p-3.5">
          <FieldLabel>Specimen Text</FieldLabel>
          <input
            type="text"
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
            className="w-full h-8 px-2.5 rounded border text-[12px] outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>

      <PanelCard padding="p-5" className="space-y-4">
        {sizes.map((sz) => (
          <div key={sz} className="pb-3 border-b last:border-b-0 last:pb-0" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] font-mono-code mb-1" style={{ color: 'var(--text-muted)' }}>
              {sz}px
            </div>
            <div style={{ fontFamily: loadedFamily, fontSize: `${sz}px`, lineHeight: 1.3, color: 'var(--text-primary)' }}>
              {previewText || 'Sample'}
            </div>
          </div>
        ))}
      </PanelCard>
    </div>
  );
};
