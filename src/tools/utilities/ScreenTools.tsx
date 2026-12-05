import { useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
      <div className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div className="text-[18px] font-semibold font-mono-code tabular-nums mt-0.5" style={{ color: accent ? 'var(--accent)' : 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  );
}

// 1. Aspect Ratio Calculator
export function AspectRatioTool(_props: ToolProps) {
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  const [newW, setNewW] = useState(1280);

  const g = w > 0 && h > 0 ? gcd(w, h) : 1;
  const rw = Math.round(w / g);
  const rh = Math.round(h / g);
  const newH = w > 0 ? Math.round((newW * h) / w) : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: '16:9 (1920×1080)', w: 1920, h: 1080 },
          { label: '4:3 (1600×1200)', w: 1600, h: 1200 },
          { label: '21:9 (2560×1080)', w: 2560, h: 1080 },
          { label: '1:1 (1080×1080)', w: 1080, h: 1080 },
          { label: '9:16 (1080×1920)', w: 1080, h: 1920 },
        ].map((p) => (
          <button key={p.label} type="button" onClick={() => { setW(p.w); setH(p.h); }} className="h-7 px-2.5 rounded border text-[12px] cursor-pointer" style={inputStyle}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Width (px)</FieldLabel><input type="number" min={1} value={w} onChange={(e) => setW(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Height (px)</FieldLabel><input type="number" min={1} value={h} onChange={(e) => setH(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Scale to Width (px)</FieldLabel><input type="number" min={1} value={newW} onChange={(e) => setNewW(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Aspect Ratio" value={`${rw}:${rh}`} accent />
        <Stat label="Decimal Ratio" value={h > 0 ? (w / h).toFixed(3) : '—'} />
        <Stat label="Scaled Dimensions" value={`${newW} × ${newH}`} />
      </div>
    </PanelCard>
  );
}

// 2. DPI / PPI Calculator
export function DpiCalculatorTool(_props: ToolProps) {
  const [w, setW] = useState(2560);
  const [h, setH] = useState(1440);
  const [diag, setDiag] = useState(27);

  const diagPx = Math.sqrt(w * w + h * h);
  const ppi = diag > 0 ? diagPx / diag : 0;
  const dotPitch = ppi > 0 ? 25.4 / ppi : 0;
  const mp = (w * h) / 1_000_000;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Horizontal Pixels</FieldLabel><input type="number" min={1} value={w} onChange={(e) => setW(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Vertical Pixels</FieldLabel><input type="number" min={1} value={h} onChange={(e) => setH(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Diagonal (inches)</FieldLabel><input type="number" step="0.1" min={0.1} value={diag} onChange={(e) => setDiag(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Pixel Density (PPI / DPI)" value={`${ppi.toFixed(1)} PPI`} accent />
        <Stat label="Dot Pitch" value={`${dotPitch.toFixed(3)} mm`} />
        <Stat label="Total Megapixels" value={`${mp.toFixed(2)} MP`} />
      </div>
    </PanelCard>
  );
}

// 3. Resolution Calculator
export function ResolutionCalculatorTool(_props: ToolProps) {
  const [w, setW] = useState(3840);
  const [h, setH] = useState(2160);
  const [dpi, setDpi] = useState(300);

  const totalPx = w * h;
  const printWIn = dpi > 0 ? w / dpi : 0;
  const printHIn = dpi > 0 ? h / dpi : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Width (px)</FieldLabel><input type="number" min={1} value={w} onChange={(e) => setW(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Height (px)</FieldLabel><input type="number" min={1} value={h} onChange={(e) => setH(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Print DPI</FieldLabel><input type="number" min={1} value={dpi} onChange={(e) => setDpi(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Total Pixels" value={totalPx.toLocaleString()} accent />
        <Stat label="Megapixels" value={`${(totalPx / 1e6).toFixed(2)} MP`} />
        <Stat label={`Print Size @ ${dpi} DPI`} value={`${printWIn.toFixed(2)}″ × ${printHIn.toFixed(2)}″`} />
      </div>
    </PanelCard>
  );
}
