import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Sparkles, Type } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi',
  'aliquip', 'ex', 'ea', 'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit',
  'voluptate', 'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt',
  'mollit', 'anim', 'id', 'est', 'laborum', 'viverra', 'maecenas', 'accumsan', 'lacus', 'vel',
  'facilisis', 'volutpat', 'placerat', 'ornare', 'lectus', 'arcu', 'bibendum', 'varius',
];

const CLASSIC_OPENING = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

function seededPick(seed: number): string {
  return LOREM_WORDS[Math.abs(seed) % LOREM_WORDS.length];
}

function generateSentence(seed: number, wordCount: number): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    words.push(seededPick(seed * 31 + i * 17));
  }
  if (words.length > 0) {
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  }
  return `${words.join(' ')}.`;
}

function generateLorem(
  unit: 'paragraphs' | 'sentences' | 'words',
  count: number,
  startClassic: boolean,
  htmlTags: boolean,
  seed: number,
): string {
  if (unit === 'words') {
    const base = startClassic ? ['Lorem', 'ipsum', 'dolor', 'sit', 'amet'] : [];
    const out = [...base];
    let i = 0;
    while (out.length < count) {
      out.push(seededPick(seed * 19 + i * 13));
      i++;
    }
    return out.slice(0, count).join(' ');
  }

  if (unit === 'sentences') {
    const sentences: string[] = [];
    for (let i = 0; i < count; i++) {
      if (i === 0 && startClassic) {
        sentences.push(CLASSIC_OPENING);
      } else {
        const len = 8 + ((seed + i * 7) % 9);
        sentences.push(generateSentence(seed + i * 11, len));
      }
    }
    return sentences.join(' ');
  }

  const paragraphs: string[] = [];
  for (let p = 0; p < count; p++) {
    const sentenceCount = 3 + ((seed + p * 5) % 3);
    const sentences: string[] = [];
    for (let s = 0; s < sentenceCount; s++) {
      if (p === 0 && s === 0 && startClassic) {
        sentences.push(CLASSIC_OPENING);
      } else {
        const len = 9 + ((seed + p * 13 + s * 7) % 8);
        sentences.push(generateSentence(seed + p * 29 + s * 17, len));
      }
    }
    const para = sentences.join(' ');
    paragraphs.push(htmlTags ? `<p>${para}</p>` : para);
  }
  return paragraphs.join('\n\n');
}

function mapAlphaRange(
  text: string,
  upperStart: number,
  lowerStart: number,
  digitStart?: number,
  exceptions: Record<string, string> = {},
): string {
  return Array.from(text)
    .map((ch) => {
      if (exceptions[ch]) return exceptions[ch];
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      if (digitStart !== undefined && code >= 48 && code <= 57) {
        return String.fromCodePoint(digitStart + (code - 48));
      }
      return ch;
    })
    .join('');
}

const SMALL_CAPS_MAP: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const FLIP_MAP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ',
  K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Q', R: 'ᴚ', S: 'S', T: '┴',
  U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0',
  '.': '˙', ',': "'", '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[',
};

function getFancyStyles(text: string): { name: string; value: string }[] {
  return [
    { name: 'Serif Bold', value: mapAlphaRange(text, 0x1d400, 0x1d41a, 0x1d7ce) },
    { name: 'Serif Italic', value: mapAlphaRange(text, 0x1d434, 0x1d44e, undefined, { h: 'ℎ' }) },
    { name: 'Serif Bold Italic', value: mapAlphaRange(text, 0x1d468, 0x1d482) },
    { name: 'Sans-Serif Bold', value: mapAlphaRange(text, 0x1d5d4, 0x1d5ee, 0x1d7ec) },
    {
      name: 'Script / Cursive',
      value: mapAlphaRange(text, 0x1d49c, 0x1d4b6, undefined, {
        B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ',
      }),
    },
    {
      name: 'Fraktur / Gothic',
      value: mapAlphaRange(text, 0x1d504, 0x1d51e, undefined, {
        C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ',
      }),
    },
    {
      name: 'Double-Struck',
      value: mapAlphaRange(text, 0x1d538, 0x1d552, 0x1d7d8, {
        C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ',
      }),
    },
    { name: 'Monospace', value: mapAlphaRange(text, 0x1d670, 0x1d68a, 0x1d7f6) },
    {
      name: 'Circled',
      value: mapAlphaRange(text, 0x24b6, 0x24d0, 0x2460, { '0': '⓪' }),
    },
    {
      name: 'Small Caps',
      value: Array.from(text)
        .map((c) => SMALL_CAPS_MAP[c.toLowerCase()] ?? c)
        .join(''),
    },
    {
      name: 'Upside Down',
      value: Array.from(text)
        .reverse()
        .map((c) => FLIP_MAP[c] ?? c)
        .join(''),
    },
  ];
}

export const LoremIpsum: React.FC<ToolProps> = ({ initialText, onStatusChange }) => {
  const [tab, setTab] = useState<'lorem' | 'fancy'>('lorem');
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);
  const [startClassic, setStartClassic] = useState(true);
  const [htmlTags, setHtmlTags] = useState(false);
  const [seed, setSeed] = useState(1);
  const [fancyInput, setFancyInput] = useState(initialText ?? 'Design with clarity & precision');

  useEffect(() => {
    if (initialText != null) setFancyInput(initialText);
  }, [initialText]);

  const loremOutput = useMemo(
    () => generateLorem(unit, Math.max(1, count), startClassic, htmlTags, seed),
    [unit, count, startClassic, htmlTags, seed],
  );

  const fancyStyles = useMemo(() => getFancyStyles(fancyInput), [fancyInput]);

  useEffect(() => {
    if (tab === 'lorem') {
      onStatusChange?.(`${count} ${unit}`);
    } else {
      onStatusChange?.(`${fancyStyles.length} Unicode styles`);
    }
  }, [tab, count, unit, fancyStyles.length, onStatusChange]);

  const handleDownload = () => {
    const blob = new Blob([loremOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lorem-ipsum.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div
        className="inline-flex rounded-lg p-1 border"
        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
      >
        <button
          type="button"
          onClick={() => setTab('lorem')}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md text-[13px] font-medium cursor-pointer transition-colors"
          style={
            tab === 'lorem'
              ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
              : { color: 'var(--text-secondary)' }
          }
        >
          <Type size={14} />
          <span>Lorem Ipsum</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('fancy')}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md text-[13px] font-medium cursor-pointer transition-colors"
          style={
            tab === 'fancy'
              ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
              : { color: 'var(--text-secondary)' }
          }
        >
          <Sparkles size={14} />
          <span>Unicode Fancy Text</span>
        </button>
      </div>

      {tab === 'lorem' ? (
        <>
          <PanelCard padding="p-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <FieldLabel>Unit</FieldLabel>
                  <select
                    value={unit}
                    onChange={(e) => {
                      const next = e.target.value as 'paragraphs' | 'sentences' | 'words';
                      setUnit(next);
                      setCount(next === 'paragraphs' ? 3 : next === 'sentences' ? 5 : 40);
                    }}
                    className="h-9 px-3 rounded-lg border text-[13px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="paragraphs">Paragraphs</option>
                    <option value="sentences">Sentences</option>
                    <option value="words">Words</option>
                  </select>
                </div>

                <div>
                  <FieldLabel>Count</FieldLabel>
                  <input
                    type="number"
                    min={1}
                    max={unit === 'words' ? 500 : 30}
                    value={count}
                    onChange={(e) => setCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
                    className="w-24 h-9 px-3 rounded-lg border text-[13px] tabular-nums outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1.5 pt-2">
                  <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={startClassic}
                      onChange={(e) => setStartClassic(e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Start with "Lorem ipsum dolor sit amet..."</span>
                  </label>
                  {unit === 'paragraphs' && (
                    <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                      <input
                        type="checkbox"
                        checked={htmlTags}
                        onChange={(e) => setHtmlTags(e.target.checked)}
                        className="rounded accent-[var(--accent)]"
                      />
                      <span>Wrap in &lt;p&gt; tags</span>
                    </label>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSeed((s) => s + 1)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RefreshCw size={13} />
                  <span>Regenerate</span>
                </button>
                <CopyButton text={loremOutput} />
                <DownloadButton label="Download .txt" onClick={handleDownload} />
              </div>
            </div>
          </PanelCard>

          <PanelCard padding="p-4">
            <textarea
              readOnly
              value={loremOutput}
              rows={12}
              className="w-full bg-transparent outline-none resize-y text-[14px] leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
            />
          </PanelCard>
        </>
      ) : (
        <>
          <PanelCard padding="p-4">
            <FieldLabel>Your Text</FieldLabel>
            <input
              type="text"
              value={fancyInput}
              onChange={(e) => setFancyInput(e.target.value)}
              placeholder="Type text to transform into Unicode styles..."
              className="w-full h-10 px-3.5 rounded-lg border text-[14px] outline-none"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fancyStyles.map((style) => (
              <PanelCard key={style.name} padding="p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {style.name}
                  </span>
                  <CopyButton text={style.value} />
                </div>
                <div
                  className="p-2.5 rounded-lg border text-[15px] break-words min-h-[42px]"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {style.value || '—'}
                </div>
              </PanelCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
