import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

function StatCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
      <div className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
        {label}
      </div>
      <div className="text-[18px] font-semibold font-mono-code tabular-nums mt-0.5 break-all" style={{ color: accent ? 'var(--accent)' : 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  );
}

function fmt(n: number, digits = 6): string {
  if (!Number.isFinite(n)) return '—';
  return parseFloat(n.toFixed(digits)).toString();
}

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

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b);
}

// 1. Percentage Calculator
export function PercentageCalculatorTool(_props: ToolProps) {
  const [pct, setPct] = useState(15);
  const [ofVal, setOfVal] = useState(240);
  const [part, setPart] = useState(45);
  const [whole, setWhole] = useState(180);

  const res1 = (pct / 100) * ofVal;
  const res2 = whole !== 0 ? (part / whole) * 100 : 0;

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <h3 className="text-[14px] font-semibold">What is X% of Y?</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <FieldLabel>Percentage (%)</FieldLabel>
            <input type="number" step="any" value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <div>
            <FieldLabel>Of Value</FieldLabel>
            <input type="number" step="any" value={ofVal} onChange={(e) => setOfVal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <StatCard label="Result" value={fmt(res1)} accent />
        </div>
      </PanelCard>

      <PanelCard className="space-y-3">
        <h3 className="text-[14px] font-semibold">X is what % of Y?</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <FieldLabel>Value (X)</FieldLabel>
            <input type="number" step="any" value={part} onChange={(e) => setPart(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <div>
            <FieldLabel>Total (Y)</FieldLabel>
            <input type="number" step="any" value={whole} onChange={(e) => setWhole(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <StatCard label="Percentage" value={`${fmt(res2, 4)}%`} accent />
        </div>
      </PanelCard>
    </div>
  );
}

// 2. Percentage Change
export function PercentageChangeTool(_props: ToolProps) {
  const [fromVal, setFromVal] = useState(120);
  const [toVal, setToVal] = useState(150);

  const diff = toVal - fromVal;
  const pctChange = fromVal !== 0 ? (diff / Math.abs(fromVal)) * 100 : Infinity;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>Initial Value</FieldLabel>
          <input type="number" step="any" value={fromVal} onChange={(e) => setFromVal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>New Value</FieldLabel>
          <input type="number" step="any" value={toVal} onChange={(e) => setToVal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Percentage Change" value={Number.isFinite(pctChange) ? `${pctChange >= 0 ? '+' : ''}${fmt(pctChange, 4)}%` : '∞'} accent />
        <StatCard label="Absolute Difference" value={`${diff >= 0 ? '+' : ''}${fmt(diff)}`} />
        <StatCard label="Direction" value={diff > 0 ? 'Increase' : diff < 0 ? 'Decrease' : 'No Change'} />
      </div>
    </PanelCard>
  );
}

// 3. Ratio Calculator
export function RatioCalculatorTool(_props: ToolProps) {
  const [a, setA] = useState(1920);
  const [b, setB] = useState(1080);
  const [targetA, setTargetA] = useState(1280);

  const g = a && b ? gcd(a, b) : 1;
  const simpA = a / g;
  const simpB = b / g;
  const solvedB = a !== 0 ? (targetA * b) / a : 0;

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <h3 className="text-[14px] font-semibold">Simplify Ratio (A : B)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <FieldLabel>A</FieldLabel>
            <input type="number" step="any" value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <div>
            <FieldLabel>B</FieldLabel>
            <input type="number" step="any" value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <StatCard label="Simplified" value={`${fmt(simpA)} : ${fmt(simpB)}`} accent />
        </div>
      </PanelCard>

      <PanelCard className="space-y-3">
        <h3 className="text-[14px] font-semibold">Scale Ratio (A : B = C : X)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <FieldLabel>Target C</FieldLabel>
            <input type="number" step="any" value={targetA} onChange={(e) => setTargetA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
          </div>
          <StatCard label="Solved X" value={fmt(solvedB, 4)} accent />
        </div>
      </PanelCard>
    </div>
  );
}

// 4. Proportion Calculator
export function ProportionCalculatorTool(_props: ToolProps) {
  const [mode, setMode] = useState<'direct' | 'inverse'>('direct');
  const [a, setA] = useState(4);
  const [b, setB] = useState(12);
  const [c, setC] = useState(10);

  const x = mode === 'direct' ? (a !== 0 ? (b * c) / a : 0) : c !== 0 ? (a * b) / c : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="flex gap-1.5">
        {(['direct', 'inverse'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer capitalize"
            style={
              mode === m
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {m} Proportion
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <FieldLabel>A</FieldLabel>
          <input type="number" step="any" value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>B</FieldLabel>
          <input type="number" step="any" value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>C</FieldLabel>
          <input type="number" step="any" value={c} onChange={(e) => setC(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <StatCard label={mode === 'direct' ? 'X = (B × C) / A' : 'X = (A × B) / C'} value={fmt(x)} accent />
      </div>
    </PanelCard>
  );
}

// 5. Average Calculator
export function AverageCalculatorTool(_props: ToolProps) {
  const [raw, setRaw] = useState('12, 18, 22, 22, 27, 35, 40');

  const stats = useMemo(() => {
    const nums = raw
      .split(/[\s,;]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    if (nums.length === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const mean = sum / nums.length;
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    const counts = new Map<number, number>();
    let maxFreq = 0;
    for (const n of nums) {
      const f = (counts.get(n) || 0) + 1;
      counts.set(n, f);
      if (f > maxFreq) maxFreq = f;
    }
    const modes = maxFreq > 1 ? Array.from(counts.entries()).filter(([, f]) => f === maxFreq).map(([n]) => n) : [];
    const variance = nums.reduce((acc, v) => acc + (v - mean) ** 2, 0) / nums.length;
    return {
      count: nums.length,
      sum,
      mean,
      median,
      mode: modes.length > 0 ? modes.join(', ') : 'None',
      min: sorted[0],
      max: sorted[sorted.length - 1],
      range: sorted[sorted.length - 1] - sorted[0],
      stdDev: Math.sqrt(variance),
    };
  }, [raw]);

  return (
    <PanelCard className="space-y-4">
      <div>
        <FieldLabel>Numbers (comma, space, or newline separated)</FieldLabel>
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={3} className="w-full p-3 rounded-lg border text-[13px] font-mono-code" style={inputStyle} />
      </div>
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard label="Mean (Average)" value={fmt(stats.mean)} accent />
          <StatCard label="Median" value={fmt(stats.median)} />
          <StatCard label="Mode" value={stats.mode} />
          <StatCard label="Sum" value={fmt(stats.sum)} />
          <StatCard label="Count" value={String(stats.count)} />
          <StatCard label="Min" value={fmt(stats.min)} />
          <StatCard label="Max" value={fmt(stats.max)} />
          <StatCard label="Range" value={fmt(stats.range)} />
          <StatCard label="Std Dev (σ)" value={fmt(stats.stdDev)} />
        </div>
      )}
    </PanelCard>
  );
}

// 6. Weighted Average
export function WeightedAverageTool(_props: ToolProps) {
  const [rows, setRows] = useState([
    { id: '1', label: 'Assignments', value: 92, weight: 30 },
    { id: '2', label: 'Midterm', value: 85, weight: 30 },
    { id: '3', label: 'Final Exam', value: 89, weight: 40 },
  ]);

  const { totalWeight, weightedSum, avg } = useMemo(() => {
    const tw = rows.reduce((s, r) => s + r.weight, 0);
    const ws = rows.reduce((s, r) => s + r.value * r.weight, 0);
    return { totalWeight: tw, weightedSum: ws, avg: tw !== 0 ? ws / tw : 0 };
  }, [rows]);

  return (
    <PanelCard className="space-y-4">
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="grid grid-cols-[1.5fr_1fr_1fr_auto] gap-2 items-center">
            <input
              type="text"
              value={r.label}
              onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))}
              placeholder="Label"
              className="h-9 px-3 rounded-lg border text-[13px]"
              style={inputStyle}
            />
            <input
              type="number"
              step="any"
              value={r.value}
              onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, value: Number(e.target.value) } : x)))}
              placeholder="Value"
              className="h-9 px-3 rounded-lg border text-[13px]"
              style={inputStyle}
            />
            <input
              type="number"
              step="any"
              value={r.weight}
              onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, weight: Number(e.target.value) } : x)))}
              placeholder="Weight"
              className="h-9 px-3 rounded-lg border text-[13px]"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setRows((p) => (p.length > 1 ? p.filter((x) => x.id !== r.id) : p))}
              className="h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer"
              style={inputStyle}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setRows((p) => [...p, { id: String(Date.now()), label: 'Item', value: 0, weight: 10 }])}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer"
        style={inputStyle}
      >
        <Plus size={14} />
        <span>Add Row</span>
      </button>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Weighted Average" value={fmt(avg, 4)} accent />
        <StatCard label="Total Weight" value={fmt(totalWeight)} />
        <StatCard label="Weighted Sum" value={fmt(weightedSum)} />
      </div>
    </PanelCard>
  );
}

// 7. Prime Checker
export function PrimeCheckerTool(_props: ToolProps) {
  const [n, setN] = useState(97);

  const info = useMemo(() => {
    const val = Math.trunc(n);
    if (!Number.isFinite(val) || val < 2 || val > 1e12) {
      return { isPrime: false, factors: [] as number[], note: val < 2 ? 'Primes are integers >= 2' : 'Max 10^12' };
    }
    const factors: number[] = [];
    let rem = val;
    for (let d = 2; d * d <= rem; d++) {
      while (rem % d === 0) {
        factors.push(d);
        rem /= d;
      }
    }
    if (rem > 1) factors.push(rem);
    return { isPrime: factors.length === 1 && factors[0] === val, factors, note: '' };
  }, [n]);

  return (
    <PanelCard className="space-y-4">
      <div>
        <FieldLabel>Integer to Check (up to 10¹²)</FieldLabel>
        <input type="number" min={0} max={1e12} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full h-10 px-3 rounded-lg border text-[15px] font-mono-code" style={inputStyle} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard label="Status" value={info.note || (info.isPrime ? 'Prime Number' : 'Composite Number')} accent={info.isPrime} />
        <StatCard label="Prime Factorization" value={info.factors.length ? info.factors.join(' × ') : '—'} />
      </div>
    </PanelCard>
  );
}

// 8. GCD & LCM
export function GcdLcmTool(_props: ToolProps) {
  const [raw, setRaw] = useState('24, 36, 60');

  const res = useMemo(() => {
    const nums = raw
      .split(/[\s,;]+/)
      .map((s) => Math.trunc(Number(s.trim())))
      .filter((x) => Number.isFinite(x) && x !== 0);
    if (nums.length === 0) return null;
    const g = nums.reduce((acc, v) => gcd(acc, v));
    const l = nums.reduce((acc, v) => lcm(acc, v));
    return { g, l, count: nums.length };
  }, [raw]);

  return (
    <PanelCard className="space-y-4">
      <div>
        <FieldLabel>Integers (comma or space separated)</FieldLabel>
        <input type="text" value={raw} onChange={(e) => setRaw(e.target.value)} className="w-full h-10 px-3 rounded-lg border text-[14px] font-mono-code" style={inputStyle} />
      </div>
      {res && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <StatCard label="Greatest Common Divisor (GCD)" value={res.g.toLocaleString()} accent />
          <StatCard label="Least Common Multiple (LCM)" value={res.l.toLocaleString()} />
        </div>
      )}
    </PanelCard>
  );
}

// 9. Factorial Calculator
export function FactorialCalculatorTool(_props: ToolProps) {
  const [n, setN] = useState(20);

  const res = useMemo(() => {
    const k = Math.trunc(n);
    if (k < 0 || k > 2000) return { val: 'Enter an integer from 0 to 2000', digits: 0, zeros: 0 };
    let f = 1n;
    for (let i = 2n; i <= BigInt(k); i++) f *= i;
    const str = f.toString();
    let zeros = 0;
    for (let p = 5; p <= k; p *= 5) zeros += Math.floor(k / p);
    return { val: str, digits: str.length, zeros };
  }, [n]);

  return (
    <PanelCard className="space-y-4">
      <div>
        <FieldLabel>Integer n (0 – 2000)</FieldLabel>
        <input type="number" min={0} max={2000} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full h-10 px-3 rounded-lg border text-[14px] font-mono-code" style={inputStyle} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard label="Total Digits" value={String(res.digits)} accent />
        <StatCard label="Trailing Zeros" value={String(res.zeros)} />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <FieldLabel>Exact Value ({Math.trunc(n)}!)</FieldLabel>
          <CopyButton text={res.val} />
        </div>
        <textarea readOnly value={res.val} rows={4} className="w-full p-3 rounded-lg border text-[12px] font-mono-code" style={inputStyle} />
      </div>
    </PanelCard>
  );
}

// 10. Exponent Calculator
export function ExponentCalculatorTool(_props: ToolProps) {
  const [base, setBase] = useState(2);
  const [exp, setExp] = useState(16);
  const res = Math.pow(base, exp);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>Base (x)</FieldLabel>
          <input type="number" step="any" value={base} onChange={(e) => setBase(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>Exponent (y)</FieldLabel>
          <input type="number" step="any" value={exp} onChange={(e) => setExp(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard label="x^y" value={Number.isFinite(res) ? res.toLocaleString(undefined, { maximumFractionDigits: 8 }) : 'Overflow'} accent />
        <StatCard label="Scientific Notation" value={Number.isFinite(res) ? res.toExponential(6) : '—'} />
      </div>
    </PanelCard>
  );
}

// 11. Logarithm Calculator
export function LogarithmCalculatorTool(_props: ToolProps) {
  const [x, setX] = useState(1024);
  const [base, setBase] = useState(2);
  const valid = x > 0 && base > 0 && base !== 1;
  const logB = valid ? Math.log(x) / Math.log(base) : NaN;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>Value (x &gt; 0)</FieldLabel>
          <input type="number" step="any" value={x} onChange={(e) => setX(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>Base (b &gt; 0, b ≠ 1)</FieldLabel>
          <input type="number" step="any" value={base} onChange={(e) => setBase(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label={`log_${base}(${x})`} value={fmt(logB)} accent />
        <StatCard label="ln(x) (Base e)" value={x > 0 ? fmt(Math.log(x)) : '—'} />
        <StatCard label="log₁₀(x)" value={x > 0 ? fmt(Math.log10(x)) : '—'} />
        <StatCard label="log₂(x)" value={x > 0 ? fmt(Math.log2(x)) : '—'} />
      </div>
    </PanelCard>
  );
}

// 12. Modulo Calculator
export function ModuloCalculatorTool(_props: ToolProps) {
  const [a, setA] = useState(100);
  const [b, setB] = useState(7);

  const valid = b !== 0;
  const truncRem = valid ? a % b : NaN;
  const euclidMod = valid ? ((a % b) + Math.abs(b)) % Math.abs(b) : NaN;
  const quotient = valid ? Math.trunc(a / b) : NaN;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>Dividend (a)</FieldLabel>
          <input type="number" step="any" value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>Divisor (b)</FieldLabel>
          <input type="number" step="any" value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="a mod b (Euclidean)" value={fmt(euclidMod)} accent />
        <StatCard label="Remainder (a % b)" value={fmt(truncRem)} />
        <StatCard label="Integer Quotient" value={fmt(quotient)} />
      </div>
    </PanelCard>
  );
}

// 13. Quadratic Solver
export function QuadraticSolverTool(_props: ToolProps) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(-5);
  const [c, setC] = useState(6);

  const disc = b * b - 4 * a * c;
  let rootsText = 'Not quadratic (a = 0)';
  if (a !== 0) {
    if (disc > 0) {
      const r1 = (-b + Math.sqrt(disc)) / (2 * a);
      const r2 = (-b - Math.sqrt(disc)) / (2 * a);
      rootsText = `x₁ = ${fmt(r1)}, x₂ = ${fmt(r2)}`;
    } else if (disc === 0) {
      rootsText = `x = ${fmt(-b / (2 * a))} (double root)`;
    } else {
      const real = -b / (2 * a);
      const imag = Math.sqrt(-disc) / (2 * a);
      rootsText = `${fmt(real)} ± ${fmt(Math.abs(imag))}i`;
    }
  }
  const vx = a !== 0 ? -b / (2 * a) : 0;
  const vy = a * vx * vx + b * vx + c;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <FieldLabel>a (x² coeff)</FieldLabel>
          <input type="number" step="any" value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>b (x coeff)</FieldLabel>
          <input type="number" step="any" value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>c (constant)</FieldLabel>
          <input type="number" step="any" value={c} onChange={(e) => setC(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Roots" value={rootsText} accent />
        <StatCard label="Discriminant (Δ)" value={fmt(disc)} />
        <StatCard label="Vertex (h, k)" value={a !== 0 ? `(${fmt(vx)}, ${fmt(vy)})` : '—'} />
      </div>
    </PanelCard>
  );
}

// 14. Fraction Calculator
export function FractionCalculatorTool(_props: ToolProps) {
  const [n1, setN1] = useState(1);
  const [d1, setD1] = useState(3);
  const [op, setOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(6);

  const res = useMemo(() => {
    if (d1 === 0 || d2 === 0 || (op === '/' && n2 === 0)) return null;
    let rn = 0;
    let rd = 1;
    if (op === '+') {
      rn = n1 * d2 + n2 * d1;
      rd = d1 * d2;
    } else if (op === '-') {
      rn = n1 * d2 - n2 * d1;
      rd = d1 * d2;
    } else if (op === '*') {
      rn = n1 * n2;
      rd = d1 * d2;
    } else {
      rn = n1 * d2;
      rd = d1 * n2;
    }
    if (rd < 0) {
      rn = -rn;
      rd = -rd;
    }
    const g = gcd(Math.abs(rn), rd);
    const sn = rn / g;
    const sd = rd / g;
    const whole = Math.trunc(sn / sd);
    const rem = Math.abs(sn % sd);
    const mixed = whole !== 0 && rem !== 0 ? `${whole} ${rem}/${sd}` : `${sn}/${sd}`;
    return { simplified: sd === 1 ? String(sn) : `${sn}/${sd}`, mixed, decimal: fmt(sn / sd) };
  }, [n1, d1, op, n2, d2]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center">
        <div className="space-y-2">
          <input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px] text-center" style={inputStyle} />
          <div className="border-t" style={{ borderColor: 'var(--border-strong)' }} />
          <input type="number" value={d1} onChange={(e) => setD1(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px] text-center" style={inputStyle} />
        </div>
        <select value={op} onChange={(e) => setOp(e.target.value as '+' | '-' | '*' | '/')} className="h-10 px-3 rounded-lg border text-[15px] font-semibold" style={inputStyle}>
          <option value="+">+</option>
          <option value="-">−</option>
          <option value="*">×</option>
          <option value="/">÷</option>
        </select>
        <div className="space-y-2">
          <input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px] text-center" style={inputStyle} />
          <div className="border-t" style={{ borderColor: 'var(--border-strong)' }} />
          <input type="number" value={d2} onChange={(e) => setD2(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px] text-center" style={inputStyle} />
        </div>
      </div>
      {res ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard label="Simplified Fraction" value={res.simplified} accent />
          <StatCard label="Mixed Number" value={res.mixed} />
          <StatCard label="Decimal" value={res.decimal} />
        </div>
      ) : (
        <p className="text-[13px]" style={{ color: 'var(--negative)' }}>Division by zero is undefined.</p>
      )}
    </PanelCard>
  );
}

// 15. Roman Numerals
const ROMAN_MAP: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

function toRoman(num: number): string {
  if (!Number.isInteger(num) || num < 1 || num > 3999) return 'Out of range (1–3999)';
  let rem = num;
  let out = '';
  for (const [val, sym] of ROMAN_MAP) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function fromRoman(str: string): number | null {
  const s = str.trim().toUpperCase();
  if (!s || !/^[MDCLXVI]+$/.test(s)) return null;
  const vals: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = vals[s[i]];
    const next = vals[s[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return toRoman(total) === s ? total : null;
}

export function RomanNumeralsTool(_props: ToolProps) {
  const [numInput, setNumInput] = useState('2026');
  const [romanInput, setRomanInput] = useState('MMXXVI');

  const romanOut = toRoman(Number(numInput));
  const numOut = fromRoman(romanInput);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        <FieldLabel>Number (1 – 3999) → Roman</FieldLabel>
        <input type="number" min={1} max={3999} value={numInput} onChange={(e) => setNumInput(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[14px] font-mono-code" style={inputStyle} />
        <div className="flex items-center justify-between gap-2">
          <StatCard label="Roman Numeral" value={romanOut} accent />
          <CopyButton text={romanOut} />
        </div>
      </PanelCard>
      <PanelCard className="space-y-3">
        <FieldLabel>Roman → Number</FieldLabel>
        <input type="text" value={romanInput} onChange={(e) => setRomanInput(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[14px] font-mono-code uppercase" style={inputStyle} />
        <div className="flex items-center justify-between gap-2">
          <StatCard label="Integer" value={numOut !== null ? String(numOut) : 'Invalid Roman numeral'} accent={numOut !== null} />
          <CopyButton text={numOut !== null ? String(numOut) : ''} />
        </div>
      </PanelCard>
    </div>
  );
}

// 16 & 17. Number to Words & Amount in Words
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const SCALES = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

function intToWords(n: number): string {
  if (n === 0) return 'Zero';
  if (n < 0) return `Minus ${intToWords(-n)}`;
  let num = Math.trunc(n);
  const parts: string[] = [];
  let scaleIdx = 0;
  while (num > 0) {
    const chunk = num % 1000;
    if (chunk > 0) {
      const h = Math.floor(chunk / 100);
      const rem = chunk % 100;
      const chunkWords: string[] = [];
      if (h > 0) chunkWords.push(`${ONES[h]} Hundred`);
      if (rem >= 20) {
        chunkWords.push(TENS[Math.floor(rem / 10)] + (rem % 10 ? `-${ONES[rem % 10]}` : ''));
      } else if (rem > 0) {
        chunkWords.push(ONES[rem]);
      }
      if (SCALES[scaleIdx]) chunkWords.push(SCALES[scaleIdx]);
      parts.unshift(chunkWords.join(' '));
    }
    num = Math.floor(num / 1000);
    scaleIdx++;
  }
  return parts.join(' ');
}

export function NumberToWordsTool({ currencyMode = false }: ToolProps & { currencyMode?: boolean }) {
  const [val, setVal] = useState('1234.56');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'INR'>('USD');

  const words = useMemo(() => {
    const num = Number(val);
    if (!Number.isFinite(num) || Math.abs(num) >= 1e15) return 'Enter a valid number below 10¹⁵';
    const [intStr, decStr] = Math.abs(num).toFixed(currencyMode ? 2 : 6).split('.');
    const intPart = intToWords(Number(intStr));
    if (currencyMode) {
      const cents = Number(decStr);
      const unitMap = {
        USD: ['Dollars', 'Cents'],
        EUR: ['Euros', 'Cents'],
        GBP: ['Pounds', 'Pence'],
        INR: ['Rupees', 'Paise'],
      }[currency];
      const prefix = num < 0 ? 'Minus ' : '';
      return cents > 0
        ? `${prefix}${intPart} ${unitMap[0]} and ${intToWords(cents)} ${unitMap[1]} Only`
        : `${prefix}${intPart} ${unitMap[0]} Only`;
    }
    const cleanDec = decStr.replace(/0+$/, '');
    const prefix = num < 0 ? 'Minus ' : '';
    if (!cleanDec) return `${prefix}${intPart}`;
    const decWords = cleanDec.split('').map((d) => (d === '0' ? 'Zero' : ONES[Number(d)])).join(' ');
    return `${prefix}${intPart} Point ${decWords}`;
  }, [val, currencyMode, currency]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>{currencyMode ? 'Amount' : 'Number'}</FieldLabel>
          <input type="number" step="any" value={val} onChange={(e) => setVal(e.target.value)} className="w-full h-10 px-3 rounded-lg border text-[14px] font-mono-code" style={inputStyle} />
        </div>
        {currencyMode && (
          <div>
            <FieldLabel>Currency</FieldLabel>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP' | 'INR')} className="w-full h-10 px-3 rounded-lg border text-[13px]" style={inputStyle}>
              <option value="USD">USD (Dollars / Cents)</option>
              <option value="EUR">EUR (Euros / Cents)</option>
              <option value="GBP">GBP (Pounds / Pence)</option>
              <option value="INR">INR (Rupees / Paise)</option>
            </select>
          </div>
        )}
      </div>
      <div className="rounded-lg p-4 border space-y-2" style={inputStyle}>
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>In Words</span>
          <CopyButton text={words} />
        </div>
        <p className="text-[15px] font-medium leading-relaxed">{words}</p>
      </div>
    </PanelCard>
  );
}

export function AmountInWordsTool(props: ToolProps) {
  return <NumberToWordsTool {...props} currencyMode />;
}
