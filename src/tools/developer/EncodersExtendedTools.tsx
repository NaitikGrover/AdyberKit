import { useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

/* 1. ASCII / Octal / Unicode / Code Point Converter */
export function AsciiOctalUnicodeTool({
  initialText,
  onStatusChange,
  defaultFormat = 'ascii',
}: ToolProps & { defaultFormat?: 'ascii' | 'octal' | 'unicode' | 'codepoint' }) {
  const [format, setFormat] = useState<'ascii' | 'octal' | 'unicode' | 'codepoint'>(defaultFormat);
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState(initialText || 'Hello, Adyber! 🚀');

  const { output, error } = useMemo(() => {
    try {
      const chars = Array.from(input);
      if (mode === 'encode') {
        if (format === 'ascii') {
          const bytes = new TextEncoder().encode(input);
          return { output: Array.from(bytes, (b) => b.toString(10)).join(' '), error: null };
        }
        if (format === 'octal') {
          const bytes = new TextEncoder().encode(input);
          return { output: Array.from(bytes, (b) => b.toString(8).padStart(3, '0')).join(' '), error: null };
        }
        if (format === 'unicode') {
          return {
            output: chars
              .map((c) => {
                const cp = c.codePointAt(0)!;
                return cp <= 0xffff ? `\\u${cp.toString(16).padStart(4, '0')}` : `\\u{${cp.toString(16)}}`;
              })
              .join(''),
            error: null,
          };
        }
        return {
          output: chars.map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`).join(' '),
          error: null,
        };
      } else {
        if (format === 'ascii') {
          const bytes = input.trim().split(/[\s,]+/).filter(Boolean).map((n) => {
            const v = Number(n);
            if (!Number.isInteger(v) || v < 0 || v > 255) throw new Error(`Invalid byte: ${n}`);
            return v;
          });
          return { output: new TextDecoder().decode(new Uint8Array(bytes)), error: null };
        }
        if (format === 'octal') {
          const bytes = input.trim().split(/[\s,]+/).filter(Boolean).map((n) => {
            if (!/^[0-7]{1,3}$/.test(n)) throw new Error(`Invalid octal byte: ${n}`);
            const v = parseInt(n, 8);
            if (v > 255) throw new Error(`Octal > 377: ${n}`);
            return v;
          });
          return { output: new TextDecoder().decode(new Uint8Array(bytes)), error: null };
        }
        if (format === 'unicode') {
          const decoded = input
            .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
          return { output: decoded, error: null };
        }
        const cps = input.trim().split(/[\s,]+/).filter(Boolean).map((tok) => {
          const clean = tok.replace(/^U\+/i, '');
          const cp = parseInt(clean, 16);
          if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) throw new Error(`Invalid code point: ${tok}`);
          return String.fromCodePoint(cp);
        });
        return { output: cps.join(''), error: null };
      }
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Conversion failed' };
    }
  }, [input, format, mode]);

  useEffect(() => {
    onStatusChange?.(error ? 'Error' : `${format} ${mode}d`);
  }, [format, mode, error, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['ascii', 'ASCII Decimal'],
            ['octal', 'Octal'],
            ['unicode', 'Unicode \\uXXXX'],
            ['codepoint', 'Code Points U+XXXX'],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFormat(id)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border cursor-pointer" style={{ backgroundColor: format === id ? 'var(--accent)' : 'var(--bg-raised)', color: format === id ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {(['encode', 'decode'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer" style={{ backgroundColor: mode === m ? 'var(--accent)' : 'var(--bg-raised)', color: mode === m ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {m}
            </button>
          ))}
        </div>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Input</FieldLabel>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Output</FieldLabel>
            <CopyButton text={output} />
          </div>
          {error ? (
            <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
          ) : (
            <textarea readOnly value={output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* 2. Base32 Encoder/Decoder */
const B32_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32_ALPHA[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32_ALPHA[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += '=';
  return out;
}

function decodeBase32(b32: string): string {
  const clean = b32.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = B32_ALPHA.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid Base32 character: "${ch}"`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

export function Base32Tool({ initialText, onStatusChange }: ToolProps) {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState(initialText || 'Adyber Tools RFC 4648');

  const { output, error } = useMemo(() => {
    try {
      return { output: mode === 'encode' ? encodeBase32(input) : decodeBase32(input), error: null };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Base32 error' };
    }
  }, [input, mode]);

  useEffect(() => {
    onStatusChange?.(error ? 'Invalid Base32' : `Base32 ${mode}d`);
  }, [mode, error, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex gap-2">
        {(['encode', 'decode'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer" style={{ backgroundColor: mode === m ? 'var(--accent)' : 'var(--bg-raised)', color: mode === m ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
            {m}
          </button>
        ))}
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Input</FieldLabel>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={7} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Base32 Output</FieldLabel>
            <CopyButton text={output} />
          </div>
          {error ? (
            <div className="text-[12px] p-3 rounded-lg border" style={{ color: 'var(--negative)', borderColor: 'var(--border-hairline)' }}>{error}</div>
          ) : (
            <textarea readOnly value={output} rows={7} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* 3. Morse Code Translator with Web Audio Playback */
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '-': '-....-', '@': '.--.-.',
};
const REV_MORSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

export function MorseCodeTool({ initialText, onStatusChange }: ToolProps) {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState(initialText || 'SOS ADYBER');

  const output = useMemo(() => {
    if (mode === 'encode') {
      return input
        .toUpperCase()
        .split(/\s+/)
        .map((word) => word.split('').map((c) => MORSE_MAP[c] || '?').join(' '))
        .join(' / ');
    }
    return input
      .trim()
      .split(/\s*\/\s*/)
      .map((word) => word.trim().split(/\s+/).map((code) => REV_MORSE[code] || '?').join(''))
      .join(' ');
  }, [input, mode]);

  useEffect(() => {
    onStatusChange?.(`Morse ${mode}d`);
  }, [mode, output, onStatusChange]);

  const playMorse = () => {
    const morse = mode === 'encode' ? output : input;
    const ctx = new AudioContext();
    let t = ctx.currentTime + 0.05;
    const dot = 0.065;
    for (const ch of morse) {
      if (ch === '.' || ch === '-') {
        const dur = ch === '.' ? dot : dot * 3;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 640;
        gain.gain.setValueAtTime(0.15, t);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        t += dur + dot;
      } else if (ch === ' ') {
        t += dot * 2;
      } else if (ch === '/') {
        t += dot * 5;
      }
    }
  };

  return (
    <div className="space-y-4">
      <PanelCard className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {(['encode', 'decode'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer" style={{ backgroundColor: mode === m ? 'var(--accent)' : 'var(--bg-raised)', color: mode === m ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {m === 'encode' ? 'Text → Morse' : 'Morse → Text'}
            </button>
          ))}
        </div>
        <button type="button" onClick={playMorse} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          <Volume2 size={14} /> Play Audio
        </button>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Input</FieldLabel>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Output</FieldLabel>
            <CopyButton text={output} />
          </div>
          <textarea readOnly value={output} rows={6} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
      </div>
    </div>
  );
}

/* 4. Unicode Inspector */
export function UnicodeInspectorTool({ initialText, onStatusChange }: ToolProps) {
  const [input, setInput] = useState(initialText || 'Hello, 世界! 🚀 Café');

  const rows = useMemo(() => {
    const enc = new TextEncoder();
    return Array.from(input).map((ch, idx) => {
      const cp = ch.codePointAt(0) ?? 0;
      const utf8 = Array.from(enc.encode(ch), (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
      const utf16 = Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join(' ');
      const display = ch === ' ' ? '␣ (Space)' : ch === '\n' ? '↵ (LF)' : ch === '\t' ? '→ (Tab)' : ch;
      return { idx, display, cpHex: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`, dec: cp, utf8, utf16, entity: `&#${cp};` };
    });
  }, [input]);

  useEffect(() => {
    onStatusChange?.(`Inspecting ${rows.length} code point(s)`);
  }, [rows.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>Text to Inspect</FieldLabel>
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} className="w-full rounded-lg border p-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
      <PanelCard>
        <FieldLabel>Character & Code Point Breakdown ({rows.length})</FieldLabel>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-[12px] border-collapse font-mono-code">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
                <th className="text-left py-2 pr-3">#</th>
                <th className="text-left py-2 pr-3">Char</th>
                <th className="text-left py-2 pr-3">Code Point</th>
                <th className="text-right py-2 pr-3">Decimal</th>
                <th className="text-left py-2 pr-3">UTF-8</th>
                <th className="text-left py-2 pr-3">UTF-16</th>
                <th className="text-left py-2">HTML</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 200).map((r) => (
                <tr key={r.idx} className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-1.5 pr-3" style={{ color: 'var(--text-muted)' }}>{r.idx}</td>
                  <td className="py-1.5 pr-3 font-sans font-medium">{r.display}</td>
                  <td className="py-1.5 pr-3">{r.cpHex}</td>
                  <td className="py-1.5 pr-3 text-right">{r.dec}</td>
                  <td className="py-1.5 pr-3">{r.utf8}</td>
                  <td className="py-1.5 pr-3">{r.utf16}</td>
                  <td className="py-1.5">{r.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </div>
  );
}

/* 5. Number Base Converter (BigInt, Base 2–36) */
function parseBigIntBase(str: string, base: number): bigint {
  const clean = str.trim().replace(/_/g, '');
  if (!clean) throw new Error('Empty input');
  const neg = clean.startsWith('-');
  const digits = neg || clean.startsWith('+') ? clean.slice(1) : clean;
  if (!digits) throw new Error('No digits');
  const validChars = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, base);
  let acc = 0n;
  const b = BigInt(base);
  for (const ch of digits.toLowerCase()) {
    const idx = validChars.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid base-${base} digit "${ch}"`);
    acc = acc * b + BigInt(idx);
  }
  return neg ? -acc : acc;
}

export function NumberBaseConverterTool({ initialText, onStatusChange }: ToolProps) {
  const [input, setInput] = useState(initialText || '255');
  const [fromBase, setFromBase] = useState(10);
  const [customBase, setCustomBase] = useState(36);

  const parsed = useMemo(() => {
    try {
      const val = parseBigIntBase(input, fromBase);
      return { val, error: null };
    } catch (e) {
      return { val: null, error: e instanceof Error ? e.message : 'Invalid number' };
    }
  }, [input, fromBase]);

  useEffect(() => {
    onStatusChange?.(parsed.val !== null ? `Decimal: ${parsed.val.toString()}` : 'Invalid number');
  }, [parsed, onStatusChange]);

  const safeCustom = Math.max(2, Math.min(36, customBase));

  return (
    <div className="space-y-4">
      <PanelCard>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <FieldLabel>Input Number</FieldLabel>
            <input value={input} onChange={(e) => setInput(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Input Base (2–36)</FieldLabel>
            <select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className="w-full h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value={2}>Binary (Base 2)</option>
              <option value={8}>Octal (Base 8)</option>
              <option value={10}>Decimal (Base 10)</option>
              <option value={16}>Hexadecimal (Base 16)</option>
              <option value={32}>Base 32</option>
              <option value={36}>Base 36</option>
            </select>
          </div>
        </div>
      </PanelCard>
      {parsed.error ? (
        <PanelCard><div className="text-[13px]" style={{ color: 'var(--negative)' }}>{parsed.error}</div></PanelCard>
      ) : parsed.val !== null && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ['Binary (Base 2)', parsed.val.toString(2)],
            ['Octal (Base 8)', parsed.val.toString(8)],
            ['Decimal (Base 10)', parsed.val.toString(10)],
            ['Hexadecimal (Base 16)', parsed.val.toString(16).toUpperCase()],
            [`Custom (Base ${safeCustom})`, parsed.val.toString(safeCustom).toUpperCase()],
          ].map(([label, val]) => (
            <PanelCard key={label}>
              <div className="flex items-center justify-between mb-1">
                <FieldLabel>{label}</FieldLabel>
                <CopyButton text={val} />
              </div>
              <div className="font-mono-code text-[13px] break-all p-2 rounded" style={{ backgroundColor: 'var(--bg-raised)' }}>{val}</div>
            </PanelCard>
          ))}
          <PanelCard>
            <FieldLabel>Custom Base (2–36)</FieldLabel>
            <input type="number" min={2} max={36} value={customBase} onChange={(e) => setCustomBase(Number(e.target.value))} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </PanelCard>
        </div>
      )}
    </div>
  );
}

/* 6. Whitespace Visualizer */
export function WhitespaceVisualizerTool({ initialText, onStatusChange }: ToolProps) {
  const [input, setInput] = useState(initialText || 'function hello() {\n\treturn "world";  \r\n  // trailing spaces & tab\u00A0here\n}');

  const stats = useMemo(() => {
    const spaces = (input.match(/ /g) || []).length;
    const tabs = (input.match(/\t/g) || []).length;
    const crlf = (input.match(/\r\n/g) || []).length;
    const lf = (input.match(/(?<!\r)\n/g) || []).length;
    const nbsp = (input.match(/\u00A0/g) || []).length;
    const zw = (input.match(/[\u200B-\u200D\uFEFF]/g) || []).length;
    const visualized = input
      .replace(/\r\n/g, '␍␊\n')
      .replace(/\n/g, '↵\n')
      .replace(/\t/g, '→   ')
      .replace(/ /g, '·')
      .replace(/\u00A0/g, '␣')
      .replace(/[\u200B-\u200D\uFEFF]/g, '⟦ZW⟧');
    return { spaces, tabs, crlf, lf, nbsp, zw, visualized };
  }, [input]);

  useEffect(() => {
    onStatusChange?.(`${stats.spaces} spaces, ${stats.tabs} tabs, ${stats.nbsp + stats.zw} invisible`);
  }, [stats, onStatusChange]);

  const cleanTrailing = () => {
    setInput(
      input
        .replace(/\r\n/g, '\n')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\u00A0/g, ' ')
        .split('\n')
        .map((l) => l.replace(/[ \t]+$/, ''))
        .join('\n')
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {[
          ['Spaces (·)', stats.spaces],
          ['Tabs (→)', stats.tabs],
          ['LF (↵)', stats.lf],
          ['CRLF (␍␊)', stats.crlf],
          ['NBSP (␣)', stats.nbsp],
          ['Zero-Width', stats.zw],
        ].map(([label, val]) => (
          <PanelCard key={label as string} padding="p-3">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{label}</div>
            <div className="text-[16px] font-semibold font-mono-code">{val}</div>
          </PanelCard>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Source Text</FieldLabel>
            <button type="button" onClick={cleanTrailing} className="text-[12px] px-2.5 py-1 rounded border cursor-pointer" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              Strip Trailing &amp; Invisible
            </button>
          </div>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={9} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Visualized Whitespace</FieldLabel>
            <CopyButton text={stats.visualized} />
          </div>
          <pre className="w-full rounded-lg border p-3 font-mono-code text-[12px] whitespace-pre-wrap break-all overflow-auto max-h-[240px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
            {stats.visualized}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
}
