import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { clamp, hexToRgb, hslToRgb, rgbToHex, rgbToHsl } from './colorUtils';

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between text-[12px] mb-1">
        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-primary)' }}>
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. Border Radius Generator
// ---------------------------------------------------------------------------

export const BorderRadiusTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [linked, setLinked] = useState(false);
  const [tl, setTl] = useState(24);
  const [tr, setTr] = useState(24);
  const [br, setBr] = useState(24);
  const [bl, setBl] = useState(24);
  const [unit, setUnit] = useState<'px' | '%'>('px');

  const setAll = (val: number) => {
    setTl(val);
    setTr(val);
    setBr(val);
    setBl(val);
  };

  const radiusCss = useMemo(() => {
    if (tl === tr && tr === br && br === bl) return `${tl}${unit}`;
    return `${tl}${unit} ${tr}${unit} ${br}${unit} ${bl}${unit}`;
  }, [tl, tr, br, bl, unit]);

  const cssSnippet = `border-radius: ${radiusCss};`;

  useEffect(() => {
    onStatusChange?.(radiusCss);
  }, [radiusCss, onStatusChange]);

  const presets = [
    { name: 'Card', vals: [16, 16, 16, 16], u: 'px' as const },
    { name: 'Pill', vals: [999, 999, 999, 999], u: 'px' as const },
    { name: 'Leaf', vals: [48, 8, 48, 8], u: 'px' as const },
    { name: 'Circle', vals: [50, 50, 50, 50], u: '%' as const },
    { name: 'Arch', vals: [50, 50, 8, 8], u: '%' as const },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={linked}
              onChange={(e) => {
                setLinked(e.target.checked);
                if (e.target.checked) setAll(tl);
              }}
              className="rounded accent-[var(--accent)]"
            />
            <span>Link all corners</span>
          </label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as 'px' | '%')}
            className="h-7 px-2 rounded border text-[12px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <option value="px">px</option>
            <option value="%">%</option>
          </select>
        </div>

        <SliderField
          label={linked ? 'All Corners' : 'Top Left'}
          value={tl}
          min={0}
          max={unit === '%' ? 50 : 120}
          unit={unit}
          onChange={(v) => (linked ? setAll(v) : setTl(v))}
        />
        {!linked && (
          <>
            <SliderField label="Top Right" value={tr} min={0} max={unit === '%' ? 50 : 120} unit={unit} onChange={setTr} />
            <SliderField label="Bottom Right" value={br} min={0} max={unit === '%' ? 50 : 120} unit={unit} onChange={setBr} />
            <SliderField label="Bottom Left" value={bl} min={0} max={unit === '%' ? 50 : 120} unit={unit} onChange={setBl} />
          </>
        )}

        <div>
          <FieldLabel>Presets</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setLinked(false);
                  setUnit(p.u);
                  setTl(p.vals[0]);
                  setTr(p.vals[1]);
                  setBr(p.vals[2]);
                  setBl(p.vals[3]);
                }}
                className="h-7 px-2.5 rounded-md border text-[12px] cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-6" className="min-h-[260px] flex items-center justify-center">
          <div
            className="w-56 h-40 transition-all border-2"
            style={{
              backgroundColor: 'var(--accent)',
              borderColor: 'var(--border-strong)',
              borderRadius: radiusCss,
            }}
          />
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Text Shadow Generator
// ---------------------------------------------------------------------------

export const TextShadowTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [sampleText, setSampleText] = useState('Typography');
  const [x, setX] = useState(2);
  const [y, setY] = useState(4);
  const [blur, setBlur] = useState(12);
  const [opacity, setOpacity] = useState(0.35);
  const [color, setColor] = useState('#2563EB');

  const shadowValue = useMemo(() => {
    const rgb = hexToRgb(color) ?? { r: 37, g: 99, b: 235 };
    return `${x}px ${y}px ${blur}px rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity.toFixed(2)})`;
  }, [x, y, blur, opacity, color]);

  const cssSnippet = `text-shadow: ${shadowValue};`;

  useEffect(() => {
    onStatusChange?.(`${x}px ${y}px ${blur}px`);
  }, [x, y, blur, onStatusChange]);

  const presets = [
    { name: 'Soft Lift', x: 0, y: 4, blur: 14, opacity: 0.28, color: '#0F172A' },
    { name: 'Neon Glow', x: 0, y: 0, blur: 18, opacity: 0.85, color: '#2563EB' },
    { name: 'Hard Retro', x: 4, y: 4, blur: 0, opacity: 0.9, color: '#EC4899' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-3.5">
        <div>
          <FieldLabel>Preview Text</FieldLabel>
          <input
            type="text"
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border text-[13px] outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
        <SliderField label="Offset X" value={x} min={-30} max={30} onChange={setX} />
        <SliderField label="Offset Y" value={y} min={-30} max={30} onChange={setY} />
        <SliderField label="Blur Radius" value={blur} min={0} max={48} onChange={setBlur} />
        <SliderField label="Opacity" value={opacity} min={0} max={1} step={0.05} unit="" onChange={setOpacity} />
        <div className="flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>Shadow Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-9 h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {presets.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setX(p.x);
                setY(p.y);
                setBlur(p.blur);
                setOpacity(p.opacity);
                setColor(p.color);
              }}
              className="h-7 px-2.5 rounded-md border text-[12px] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {p.name}
            </button>
          ))}
        </div>
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-6" className="min-h-[240px] flex items-center justify-center">
          <div className="text-4xl sm:text-5xl font-bold tracking-tight text-center break-words" style={{ color: 'var(--text-primary)', textShadow: shadowValue }}>
            {sampleText || 'Typography'}
          </div>
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Neumorphism Generator
// ---------------------------------------------------------------------------

function shiftHexLightness(hex: string, delta: number): string {
  const rgb = hexToRgb(hex) ?? { r: 224, g: 229, b: 236 };
  const hsl = rgbToHsl(rgb);
  return rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: clamp(hsl.l + delta, 0, 100) }));
}

export const NeumorphismTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [baseColor, setBaseColor] = useState('#E0E5EC');
  const [distance, setDistance] = useState(10);
  const [blur, setBlur] = useState(20);
  const [intensity, setIntensity] = useState(15);
  const [radius, setRadius] = useState(24);
  const [shape, setShape] = useState<'flat' | 'concave' | 'convex' | 'pressed'>('flat');

  const lightColor = useMemo(() => shiftHexLightness(baseColor, intensity), [baseColor, intensity]);
  const darkColor = useMemo(() => shiftHexLightness(baseColor, -intensity), [baseColor, intensity]);

  const boxShadow = useMemo(() => {
    const inset = shape === 'pressed' ? 'inset ' : '';
    return `${inset}${distance}px ${distance}px ${blur}px ${darkColor}, ${inset}-${distance}px -${distance}px ${blur}px ${lightColor}`;
  }, [distance, blur, darkColor, lightColor, shape]);

  const background = useMemo(() => {
    if (shape === 'concave') return `linear-gradient(145deg, ${darkColor}, ${lightColor})`;
    if (shape === 'convex') return `linear-gradient(145deg, ${lightColor}, ${darkColor})`;
    return baseColor;
  }, [shape, baseColor, lightColor, darkColor]);

  const cssSnippet = `border-radius: ${radius}px;\nbackground: ${background};\nbox-shadow: ${boxShadow};`;

  useEffect(() => {
    onStatusChange?.(`${shape} · ${baseColor}`);
  }, [shape, baseColor, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>Surface Color</span>
          <input type="color" value={baseColor} onChange={(e) => setBaseColor(e.target.value.toUpperCase())} className="w-9 h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
        </div>
        <SliderField label="Distance" value={distance} min={2} max={30} onChange={setDistance} />
        <SliderField label="Blur" value={blur} min={4} max={60} onChange={setBlur} />
        <SliderField label="Intensity" value={intensity} min={5} max={30} unit="%" onChange={setIntensity} />
        <SliderField label="Border Radius" value={radius} min={0} max={64} onChange={setRadius} />
        <div>
          <FieldLabel>Shape</FieldLabel>
          <div className="grid grid-cols-2 gap-1.5">
            {(['flat', 'concave', 'convex', 'pressed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShape(s)}
                className="h-8 rounded-lg border text-[12px] font-medium capitalize cursor-pointer"
                style={
                  shape === s
                    ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--accent-text)' }
                    : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }
                }
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-0" className="overflow-hidden">
          <div className="min-h-[260px] flex items-center justify-center p-8" style={{ backgroundColor: baseColor }}>
            <div className="w-44 h-44 transition-all" style={{ borderRadius: `${radius}px`, background, boxShadow }} />
          </div>
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Neo-Brutalism Generator
// ---------------------------------------------------------------------------

export const NeoBrutalismTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [bg, setBg] = useState('#FACC15');
  const [borderColor, setBorderColor] = useState('#18181B');
  const [borderWidth, setBorderWidth] = useState(3);
  const [offsetX, setOffsetX] = useState(6);
  const [offsetY, setOffsetY] = useState(6);
  const [radius, setRadius] = useState(8);

  const cssSnippet = `background-color: ${bg};\nborder: ${borderWidth}px solid ${borderColor};\nborder-radius: ${radius}px;\nbox-shadow: ${offsetX}px ${offsetY}px 0px ${borderColor};`;

  useEffect(() => {
    onStatusChange?.(`${borderWidth}px border · ${offsetX}×${offsetY} shadow`);
  }, [borderWidth, offsetX, offsetY, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Fill Color</FieldLabel>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value.toUpperCase())} className="w-full h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Stroke / Shadow</FieldLabel>
            <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value.toUpperCase())} className="w-full h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
        </div>
        <SliderField label="Border Width" value={borderWidth} min={1} max={8} onChange={setBorderWidth} />
        <SliderField label="Shadow Offset X" value={offsetX} min={0} max={20} onChange={setOffsetX} />
        <SliderField label="Shadow Offset Y" value={offsetY} min={0} max={20} onChange={setOffsetY} />
        <SliderField label="Border Radius" value={radius} min={0} max={24} onChange={setRadius} />
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-6" className="min-h-[240px] flex items-center justify-center">
          <div
            className="px-7 py-5 max-w-xs transition-all"
            style={{
              backgroundColor: bg,
              color: '#18181B',
              border: `${borderWidth}px solid ${borderColor}`,
              borderRadius: `${radius}px`,
              boxShadow: `${offsetX}px ${offsetY}px 0px ${borderColor}`,
            }}
          >
            <div className="text-[18px] font-extrabold tracking-tight">Neo-Brutal Card</div>
            <p className="text-[13px] font-medium mt-1 opacity-90">
              High-contrast borders with zero-blur hard offset shadows.
            </p>
          </div>
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. CSS Button Generator
// ---------------------------------------------------------------------------

export const CssButtonTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [label, setLabel] = useState('Get Started');
  const [bg, setBg] = useState('#2563EB');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [padX, setPadX] = useState(20);
  const [padY, setPadY] = useState(10);
  const [fontSize, setFontSize] = useState(14);
  const [radius, setRadius] = useState(10);
  const [shadowBlur, setShadowBlur] = useState(14);

  const cssSnippet = `.btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: ${padY}px ${padX}px;\n  font-size: ${fontSize}px;\n  font-weight: 600;\n  color: ${textColor};\n  background-color: ${bg};\n  border: none;\n  border-radius: ${radius}px;\n  box-shadow: 0 4px ${shadowBlur}px rgba(0, 0, 0, 0.16);\n  cursor: pointer;\n  transition: transform 0.15s ease, filter 0.15s ease;\n}\n.btn:hover {\n  transform: translateY(-1px);\n  filter: brightness(1.06);\n}`;

  useEffect(() => {
    onStatusChange?.(`${padY}×${padX}px · ${radius}px radius`);
  }, [padX, padY, radius, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-3">
        <div>
          <FieldLabel>Button Label</FieldLabel>
          <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px] outline-none" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Background</FieldLabel>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-full h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Text Color</FieldLabel>
            <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
        </div>
        <SliderField label="Padding X" value={padX} min={8} max={48} onChange={setPadX} />
        <SliderField label="Padding Y" value={padY} min={4} max={24} onChange={setPadY} />
        <SliderField label="Font Size" value={fontSize} min={11} max={24} onChange={setFontSize} />
        <SliderField label="Border Radius" value={radius} min={0} max={999} onChange={setRadius} />
        <SliderField label="Shadow Blur" value={shadowBlur} min={0} max={32} onChange={setShadowBlur} />
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-6" className="min-h-[220px] flex items-center justify-center">
          <button
            type="button"
            className="font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer"
            style={{
              padding: `${padY}px ${padX}px`,
              fontSize: `${fontSize}px`,
              color: textColor,
              backgroundColor: bg,
              borderRadius: `${radius}px`,
              boxShadow: `0 4px ${shadowBlur}px rgba(0,0,0,0.16)`,
            }}
          >
            {label || 'Button'}
          </button>
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. CSS Blob Generator
// ---------------------------------------------------------------------------

function makeBlobRadius(seed: number, variance: number): string {
  const vals: number[] = [];
  let s = seed * 16807 % 2147483647;
  for (let i = 0; i < 8; i++) {
    s = (s * 16807) % 2147483647;
    const pct = 50 + Math.round(((s / 2147483647) - 0.5) * 2 * variance);
    vals.push(clamp(pct, 15, 85));
  }
  return `${vals[0]}% ${100 - vals[0]}% ${vals[1]}% ${100 - vals[1]}% / ${vals[2]}% ${vals[3]}% ${100 - vals[3]}% ${100 - vals[2]}%`;
}

export const CssBlobTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [seed, setSeed] = useState(42);
  const [variance, setVariance] = useState(25);
  const [color1, setColor1] = useState('#2563EB');
  const [color2, setColor2] = useState('#8B5CF6');

  const borderRadius = useMemo(() => makeBlobRadius(seed, variance), [seed, variance]);
  const cssSnippet = `border-radius: ${borderRadius};\nbackground: linear-gradient(135deg, ${color1}, ${color2});`;

  useEffect(() => {
    onStatusChange?.(`Seed #${seed}`);
  }, [seed, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-4">
        <button
          type="button"
          onClick={() => setSeed((s) => s + 17)}
          className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-[13px] font-medium cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <RefreshCw size={14} />
          <span>New Blob Shape</span>
        </button>
        <SliderField label="Organic Variance" value={variance} min={5} max={35} unit="%" onChange={setVariance} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Color 1</FieldLabel>
            <input type="color" value={color1} onChange={(e) => setColor1(e.target.value)} className="w-full h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Color 2</FieldLabel>
            <input type="color" value={color2} onChange={(e) => setColor2(e.target.value)} className="w-full h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
        </div>
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-6" className="min-h-[260px] flex items-center justify-center">
          <div
            className="w-56 h-56 transition-all duration-300"
            style={{
              borderRadius,
              background: `linear-gradient(135deg, ${color1}, ${color2})`,
            }}
          />
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. CSS Noise Generator
// ---------------------------------------------------------------------------

export const CssNoiseTool: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [frequency, setFrequency] = useState(0.75);
  const [octaves, setOctaves] = useState(3);
  const [opacity, setOpacity] = useState(0.18);
  const [bgColor, setBgColor] = useState('#1E293B');

  const svgDataUri = useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity="${opacity}"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, [frequency, octaves, opacity]);

  const cssSnippet = `background-color: ${bgColor};\nbackground-image: ${svgDataUri};`;

  useEffect(() => {
    onStatusChange?.(`freq ${frequency} · ${octaves} octaves`);
  }, [frequency, octaves, onStatusChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <PanelCard padding="p-4" className="space-y-3.5">
        <SliderField label="Base Frequency" value={frequency} min={0.1} max={2} step={0.05} unit="" onChange={setFrequency} />
        <SliderField label="Octaves" value={octaves} min={1} max={6} step={1} unit="" onChange={setOctaves} />
        <SliderField label="Noise Opacity" value={opacity} min={0.02} max={0.6} step={0.02} unit="" onChange={setOpacity} />
        <div className="flex items-center justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>Base Surface</span>
          <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value.toUpperCase())} className="w-9 h-9 rounded-lg border cursor-pointer bg-transparent p-0.5" style={{ borderColor: 'var(--border-hairline)' }} />
        </div>
      </PanelCard>

      <div className="lg:col-span-2 space-y-4">
        <PanelCard padding="p-0" className="overflow-hidden">
          <div
            className="min-h-[240px] flex items-center justify-center p-6"
            style={{ backgroundColor: bgColor, backgroundImage: svgDataUri }}
          >
            <span className="text-white/90 text-[15px] font-medium px-4 py-2 rounded-lg bg-black/25">
              SVG Fractal Noise Texture
            </span>
          </div>
        </PanelCard>
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>CSS Output</FieldLabel>
            <CopyButton text={cssSnippet} label="Copy CSS" />
          </div>
          <pre className="p-3 rounded-lg border font-mono-code text-[11px] overflow-x-auto whitespace-pre-wrap break-all" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {cssSnippet}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
};
