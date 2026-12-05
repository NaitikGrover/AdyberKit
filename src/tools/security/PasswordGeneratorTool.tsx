import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const WORD_LIST = [
  'amber', 'anchor', 'apple', 'atlas', 'aurora', 'badge', 'bamboo', 'beacon', 'birch', 'blaze',
  'boulder', 'breeze', 'bridge', 'bronze', 'canyon', 'cedar', 'cinder', 'cipher', 'cobalt', 'comet',
  'copper', 'coral', 'crater', 'crest', 'crystal', 'cypress', 'delta', 'desert', 'drift', 'dune',
  'eagle', 'ember', 'emerald', 'falcon', 'fern', 'fjord', 'flint', 'forest', 'fossil', 'frost',
  'galaxy', 'garnet', 'geyser', 'glacier', 'granite', 'harbor', 'hazel', 'horizon', 'indigo', 'ivory',
  'jasper', 'juniper', 'kelp', 'kestrel', 'lagoon', 'lantern', 'larch', 'laurel', 'linen', 'lotus',
  'lunar', 'maple', 'marble', 'meadow', 'mercury', 'meteor', 'mist', 'monarch', 'moss', 'nebula',
  'nickel', 'nimbus', 'north', 'oak', 'obsidian', 'ochre', 'olive', 'onyx', 'opal', 'orbit',
  'osprey', 'otter', 'pebble', 'pelican', 'pepper', 'pine', 'pixel', 'planet', 'plume', 'polar',
  'prism', 'pulse', 'quartz', 'quiver', 'raven', 'redwood', 'reef', 'ridge', 'ripple', 'river',
  'robin', 'saffron', 'sage', 'sapphire', 'scarlet', 'sequoia', 'shadow', 'shale', 'sierra', 'silver',
  'slate', 'solar', 'sparrow', 'spruce', 'starlight', 'stone', 'storm', 'summit', 'sunbeam', 'timber',
  'topaz', 'torrent', 'tundra', 'umber', 'valley', 'velvet', 'vermilion', 'voyager', 'walnut', 'willow',
  'winter', 'zenith', 'zephyr',
];

function randomInt(max: number): number {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let val = 0;
  do {
    crypto.getRandomValues(arr);
    val = arr[0];
  } while (val >= limit);
  return val % max;
}

export function PasswordGeneratorTool({
  defaultMode = 'password',
}: ToolProps & { defaultMode?: 'password' | 'passphrase' }) {
  const [mode, setMode] = useState<'password' | 'passphrase'>(defaultMode);
  const [length, setLength] = useState(20);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useDigits, setUseDigits] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);

  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState('-');
  const [capitalize, setCapitalize] = useState(true);

  const [output, setOutput] = useState('');

  const generate = useCallback(() => {
    if (mode === 'password') {
      let charset = '';
      if (useUpper) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (useLower) charset += 'abcdefghijklmnopqrstuvwxyz';
      if (useDigits) charset += '0123456789';
      if (useSymbols) charset += '!@#$%^&*()-_=+[]{};:,.<>?';
      if (!charset) charset = 'abcdefghijklmnopqrstuvwxyz';
      let res = '';
      for (let i = 0; i < length; i++) {
        res += charset[randomInt(charset.length)];
      }
      setOutput(res);
    } else {
      const words: string[] = [];
      for (let i = 0; i < wordCount; i++) {
        const w = WORD_LIST[randomInt(WORD_LIST.length)];
        words.push(capitalize ? w[0].toUpperCase() + w.slice(1) : w);
      }
      setOutput(words.join(separator));
    }
  }, [mode, length, useUpper, useLower, useDigits, useSymbols, wordCount, separator, capitalize]);

  useEffect(() => {
    generate();
  }, [generate]);

  const entropyBits = useMemo(() => {
    if (mode === 'password') {
      let pool = 0;
      if (useUpper) pool += 26;
      if (useLower) pool += 26;
      if (useDigits) pool += 10;
      if (useSymbols) pool += 26;
      if (pool === 0) pool = 26;
      return Math.round(length * Math.log2(pool));
    }
    return Math.round(wordCount * Math.log2(WORD_LIST.length));
  }, [mode, length, useUpper, useLower, useDigits, useSymbols, wordCount]);

  const strength =
    entropyBits >= 90 ? { label: 'Very Strong', color: 'var(--positive)', pct: 100 }
      : entropyBits >= 65 ? { label: 'Strong', color: 'var(--accent)', pct: 75 }
        : entropyBits >= 45 ? { label: 'Moderate', color: 'var(--warning)', pct: 50 }
          : { label: 'Weak', color: 'var(--negative)', pct: 25 };

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5">
        {(['password', 'passphrase'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className="h-8 px-3.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer"
            style={
              mode === m
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {m}
          </button>
        ))}
      </div>

      <PanelCard className="space-y-4">
        <div
          className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
        >
          <span className="font-mono-code text-[18px] font-semibold break-all" style={{ color: 'var(--text-primary)' }}>
            {output}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={generate}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <RefreshCw size={13} />
              <span>Regenerate</span>
            </button>
            <CopyButton text={output} />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[12px]">
            <span style={{ color: strength.color }} className="font-medium">{strength.label}</span>
            <span className="font-mono-code tabular-nums" style={{ color: 'var(--text-muted)' }}>
              ~{entropyBits} bits of entropy
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)' }}>
            <div className="h-full transition-all duration-300" style={{ width: `${strength.pct}%`, backgroundColor: strength.color }} />
          </div>
        </div>

        {mode === 'password' ? (
          <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <FieldLabel>Length: {length} characters</FieldLabel>
              <input type="range" min={8} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full" />
            </div>
            <div className="flex flex-wrap gap-4 text-[13px]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useUpper} onChange={(e) => setUseUpper(e.target.checked)} />
                <span>Uppercase (A–Z)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useLower} onChange={(e) => setUseLower(e.target.checked)} />
                <span>Lowercase (a–z)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useDigits} onChange={(e) => setUseDigits(e.target.checked)} />
                <span>Numbers (0–9)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={useSymbols} onChange={(e) => setUseSymbols(e.target.checked)} />
                <span>Symbols (!@#$...)</span>
              </label>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <FieldLabel>Words: {wordCount}</FieldLabel>
              <input type="range" min={3} max={10} value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <FieldLabel>Separator</FieldLabel>
              <select value={separator} onChange={(e) => setSeparator(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                <option value="-">Hyphen (-)</option>
                <option value="_">Underscore (_)</option>
                <option value=".">Dot (.)</option>
                <option value=" ">Space ( )</option>
              </select>
            </div>
            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" checked={capitalize} onChange={(e) => setCapitalize(e.target.checked)} />
                <span>Capitalize Words</span>
              </label>
            </div>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
