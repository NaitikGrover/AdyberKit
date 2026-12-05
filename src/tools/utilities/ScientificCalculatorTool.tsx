import { useState } from 'react';
import { Delete, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard } from '../../components/ui/ToolPrimitives';

interface HistoryItem {
  expr: string;
  result: string;
}

function evaluateExpression(raw: string, degMode: boolean): number {
  const cleaned = raw.trim();
  if (!cleaned) throw new Error('Empty expression');
  // Allow only safe math tokens
  if (!/^[0-9a-zA-Z+\-*/%^().,\s]+$/.test(cleaned)) {
    throw new Error('Unsupported characters in expression');
  }

  const toRad = (x: number) => (degMode ? (x * Math.PI) / 180 : x);
  const scope = {
    sin: (x: number) => Math.sin(toRad(x)),
    cos: (x: number) => Math.cos(toRad(x)),
    tan: (x: number) => Math.tan(toRad(x)),
    asin: (x: number) => (degMode ? (Math.asin(x) * 180) / Math.PI : Math.asin(x)),
    acos: (x: number) => (degMode ? (Math.acos(x) * 180) / Math.PI : Math.acos(x)),
    atan: (x: number) => (degMode ? (Math.atan(x) * 180) / Math.PI : Math.atan(x)),
    sqrt: Math.sqrt,
    abs: Math.abs,
    log: Math.log10,
    ln: Math.log,
    pow: Math.pow,
    exp: Math.exp,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    fact: (n: number) => {
      if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error('Invalid factorial');
      let r = 1;
      for (let i = 2; i <= n; i++) r *= i;
      return r;
    },
    pi: Math.PI,
    PI: Math.PI,
    e: Math.E,
    E: Math.E,
  };

  const jsExpr = cleaned.replace(/\^/g, '**');
  const keys = Object.keys(scope);
  const vals = Object.values(scope);
  // eslint-disable-next-line no-new-func
  const fn = new Function(...keys, `"use strict"; return (${jsExpr});`) as (...args: unknown[]) => unknown;
  const out = fn(...vals);
  if (typeof out !== 'number' || !Number.isFinite(out)) {
    throw new Error('Result is not a finite number');
  }
  return out;
}

const KEYPAD = [
  ['sin(', 'cos(', 'tan(', '(', ')'],
  ['ln(', 'log(', 'sqrt(', '^', '/'],
  ['7', '8', '9', '*', 'pi'],
  ['4', '5', '6', '-', 'e'],
  ['1', '2', '3', '+', '%'],
  ['0', '.', 'pow(', 'ANS', '='],
];

export function ScientificCalculatorTool({ initialText }: ToolProps) {
  const [expr, setExpr] = useState(initialText || '2 * pi * 5');
  const [degMode, setDegMode] = useState(true);
  const [result, setResult] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const handleEvaluate = () => {
    setError(null);
    try {
      const val = evaluateExpression(expr, degMode);
      const formatted = parseFloat(val.toPrecision(12)).toString();
      setResult(formatted);
      setHistory((prev) => [{ expr, result: formatted }, ...prev].slice(0, 20));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid expression');
    }
  };

  const handleKey = (key: string) => {
    if (key === '=') {
      handleEvaluate();
    } else if (key === 'ANS') {
      if (result) setExpr((prev) => prev + result);
    } else {
      setExpr((prev) => prev + key);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {([true, false] as const).map((isDeg) => (
              <button
                key={String(isDeg)}
                type="button"
                onClick={() => setDegMode(isDeg)}
                className="h-7 px-2.5 rounded-md text-[12px] font-medium border cursor-pointer"
                style={
                  degMode === isDeg
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
                }
              >
                {isDeg ? 'DEG' : 'RAD'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpr((prev) => prev.slice(0, -1))}
              className="h-7 px-2.5 rounded-md text-[12px] border inline-flex items-center gap-1 cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              <Delete size={13} />
              <span>Del</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExpr('');
                setResult('');
                setError(null);
              }}
              className="h-7 px-2.5 rounded-md text-[12px] border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              Clear
            </button>
          </div>
        </div>

        <input
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleEvaluate();
          }}
          placeholder="Enter expression, e.g. sin(45) + sqrt(16)"
          className="w-full h-12 px-3.5 rounded-lg font-mono-code text-[16px] border outline-none"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />

        <div
          className="h-11 px-3.5 rounded-lg border flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
        >
          <span className="font-mono-code text-[18px] font-semibold tabular-nums" style={{ color: error ? 'var(--negative)' : 'var(--accent)' }}>
            {error ? error : result || '0'}
          </span>
          {result && !error && <CopyButton text={result} />}
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {KEYPAD.flat().map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleKey(key)}
              className="h-10 rounded-lg text-[13px] font-mono-code font-medium border transition-colors cursor-pointer"
              style={
                key === '='
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
              }
            >
              {key}
            </button>
          ))}
        </div>
      </PanelCard>

      <PanelCard className="space-y-3 flex flex-col">
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            History Tape
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="text-[12px] inline-flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <Trash2 size={12} />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex-1 space-y-2 max-h-80 overflow-y-auto">
          {history.length === 0 ? (
            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Press = or Enter to evaluate and record calculations.
            </p>
          ) : (
            history.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setExpr(item.expr);
                  setResult(item.result);
                }}
                className="w-full text-left rounded-lg p-2.5 border cursor-pointer"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="text-[11px] font-mono-code truncate" style={{ color: 'var(--text-muted)' }}>
                  {item.expr}
                </div>
                <div className="text-[14px] font-mono-code font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  = {item.result}
                </div>
              </button>
            ))
          )}
        </div>
      </PanelCard>
    </div>
  );
}

export function ScientificCalculatorProTool(props: ToolProps) {
  return <ScientificCalculatorTool {...props} />;
}
