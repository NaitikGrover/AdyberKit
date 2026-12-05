import { useState } from 'react';
import { Dices, RefreshCw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

// 1. Random Number Generator
export function RandomNumberTool(_props: ToolProps) {
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(100);
  const [count, setCount] = useState(5);
  const [unique, setUnique] = useState(true);
  const [results, setResults] = useState<number[]>([14, 42, 67, 83, 91]);

  const generate = () => {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    const span = hi - lo + 1;
    const n = Math.max(1, Math.min(200, count));
    if (unique && span >= n && span <= 10000) {
      const pool = Array.from({ length: span }, (_, i) => lo + i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      setResults(pool.slice(0, n));
    } else {
      setResults(Array.from({ length: n }, () => Math.floor(Math.random() * span) + lo));
    }
  };

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
        <div><FieldLabel>Min</FieldLabel><input type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Max</FieldLabel><input type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Count</FieldLabel><input type="number" min={1} max={200} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <button type="button" onClick={generate} className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <RefreshCw size={14} />
          <span>Generate</span>
        </button>
      </div>
      <label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
        <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} />
        <span>Unique values only (no duplicates)</span>
      </label>
      <div className="flex flex-wrap gap-2">
        {results.map((r, i) => (
          <span key={i} className="px-3 py-1.5 rounded-lg border text-[15px] font-mono-code font-semibold tabular-nums" style={inputStyle}>
            {r}
          </span>
        ))}
      </div>
      <CopyButton text={results.join(', ')} label="Copy Numbers" />
    </PanelCard>
  );
}

// 2. Random Color Palette
function randomHex(): string {
  return `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
}

export function RandomColorTool(_props: ToolProps) {
  const [colors, setColors] = useState<string[]>(() => Array.from({ length: 6 }, randomHex));

  return (
    <PanelCard className="space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setColors(Array.from({ length: 6 }, randomHex))} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <RefreshCw size={14} />
          <span>Generate Palette</span>
        </button>
        <CopyButton text={colors.join(', ')} label="Copy All" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {colors.map((hex, idx) => (
          <div key={idx} className="rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="h-24 w-full" style={{ backgroundColor: hex }} />
            <div className="p-2 flex items-center justify-between gap-1" style={{ backgroundColor: 'var(--bg-raised)' }}>
              <span className="text-[12px] font-mono-code font-semibold">{hex}</span>
              <CopyButton text={hex} label="" />
            </div>
          </div>
        ))}
      </div>
    </PanelCard>
  );
}

// 3. Random Name Generator
const FIRST_NAMES = ['Alex', 'Maya', 'Liam', 'Sophia', 'Noah', 'Elena', 'Ethan', 'Aria', 'Lucas', 'Chloe', 'Mateo', 'Zoe', 'Julian', 'Nora', 'Kai', 'Sienna'];
const LAST_NAMES = ['Rivera', 'Chen', 'Patel', 'Kowalski', 'Vance', 'Lindqvist', 'Sato', 'Brooks', 'Moreau', 'Kim', 'Mercer', 'Alvarez', 'Bennett', 'Hayes'];

export function RandomNameTool(_props: ToolProps) {
  const [count, setCount] = useState(8);
  const [names, setNames] = useState<string[]>(() =>
    Array.from({ length: 8 }, () => `${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]}`)
  );

  const generate = () => {
    const n = Math.max(1, Math.min(50, count));
    setNames(
      Array.from({ length: n }, () => `${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]}`)
    );
  };

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap gap-3 items-end">
        <div><FieldLabel>Count</FieldLabel><input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-28 h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <button type="button" onClick={generate} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <RefreshCw size={14} />
          <span>Generate Names</span>
        </button>
        <CopyButton text={names.join('\n')} label="Copy All" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {names.map((n, i) => (
          <div key={i} className="rounded-lg px-3 py-2 border text-[13px] font-medium" style={inputStyle}>{n}</div>
        ))}
      </div>
    </PanelCard>
  );
}

// 4. Random Picker
export function RandomPickerTool(_props: ToolProps) {
  const [raw, setRaw] = useState('Pizza\nTacos\nSushi\nRamen\nBurgers');
  const [picked, setPicked] = useState<string | null>(null);

  const pick = () => {
    const items = raw.split('\n').map((s) => s.trim()).filter(Boolean);
    if (items.length === 0) return;
    setPicked(items[Math.floor(Math.random() * items.length)]);
  };

  return (
    <PanelCard className="space-y-4">
      <div>
        <FieldLabel>Options (one per line)</FieldLabel>
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={5} className="w-full p-3 rounded-lg border text-[13px]" style={inputStyle} />
      </div>
      <button type="button" onClick={pick} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
        <RefreshCw size={14} />
        <span>Pick Randomly</span>
      </button>
      {picked && (
        <div className="rounded-lg p-4 border" style={inputStyle}>
          <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Selected</div>
          <div className="text-[20px] font-semibold mt-0.5" style={{ color: 'var(--accent)' }}>{picked}</div>
        </div>
      )}
    </PanelCard>
  );
}

// 5. Dice Roller
export function DiceRollerTool(_props: ToolProps) {
  const [sides, setSides] = useState(6);
  const [count, setCount] = useState(2);
  const [rolls, setRolls] = useState<number[]>([4, 6]);

  const roll = () => {
    const n = Math.max(1, Math.min(50, count));
    setRolls(Array.from({ length: n }, () => Math.floor(Math.random() * sides) + 1));
  };

  const sum = rolls.reduce((a, b) => a + b, 0);

  return (
    <PanelCard className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[4, 6, 8, 10, 12, 20, 100].map((d) => (
          <button key={d} type="button" onClick={() => setSides(d)} className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer" style={sides === d ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : inputStyle}>
            d{d}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 items-end">
        <div><FieldLabel>Number of Dice</FieldLabel><input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-28 h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <button type="button" onClick={roll} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <Dices size={14} />
          <span>Roll {count}d{sides}</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        {rolls.map((r, i) => (
          <span key={i} className="w-10 h-10 rounded-lg border flex items-center justify-center text-[15px] font-mono-code font-bold" style={inputStyle}>{r}</span>
        ))}
        <span className="ml-2 text-[14px] font-semibold" style={{ color: 'var(--accent)' }}>Total: {sum}</span>
      </div>
    </PanelCard>
  );
}
