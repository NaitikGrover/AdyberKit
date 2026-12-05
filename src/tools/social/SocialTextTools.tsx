import { useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const PLATFORM_LIMITS = [
  { name: 'X / Twitter', limit: 280 },
  { name: 'Bluesky', limit: 300 },
  { name: 'Threads', limit: 500 },
  { name: 'Instagram Caption', limit: 2200 },
  { name: 'LinkedIn Post', limit: 3000 },
  { name: 'YouTube Title', limit: 100 },
];

export function SocialCharacterCounterTool({ initialText }: ToolProps) {
  const [text, setText] = useState(initialText || 'Write or paste your social post here to check character limits across platforms.');

  const stats = useMemo(() => {
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const hashtags = (text.match(/#[\w\u00C0-\u024F]+/g) || []).length;
    const mentions = (text.match(/@[\w.]+/g) || []).length;
    return { chars, words, hashtags, mentions };
  }, [text]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <FieldLabel>Post Text</FieldLabel>
          <span className="text-[12px] font-mono" style={{ color: 'var(--text-muted)' }}>
            {stats.chars} chars · {stats.words} words · {stats.hashtags} tags · {stats.mentions} mentions
          </span>
        </div>
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full p-3 rounded-lg border text-[13px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </PanelCard>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PLATFORM_LIMITS.map((p) => {
          const pct = Math.min(100, (stats.chars / p.limit) * 100);
          const over = stats.chars > p.limit;
          return (
            <PanelCard key={p.name} className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{p.name}</span>
                <span className="font-mono" style={{ color: over ? '#ef4444' : 'var(--text-secondary)' }}>
                  {stats.chars} / {p.limit}
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, backgroundColor: over ? '#ef4444' : 'var(--accent)' }}
                />
              </div>
            </PanelCard>
          );
        })}
      </div>
    </div>
  );
}

function toUnicodeStyled(str: string, mode: 'bold' | 'italic'): string {
  const offsetUpper = mode === 'bold' ? 0x1d400 - 65 : 0x1d434 - 65;
  const offsetLower = mode === 'bold' ? 0x1d41a - 97 : 0x1d44e - 97;
  return Array.from(str)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(code + offsetUpper);
      if (code >= 97 && code <= 122) return String.fromCodePoint(code + offsetLower);
      return ch;
    })
    .join('');
}

export function CaptionFormatterTool({ initialText }: ToolProps) {
  const [text, setText] = useState(initialText || '3 quick tips for cleaner workflows:\n- Keep steps small\n- Automate checks\n- Ship daily');
  const [style, setStyle] = useState<'clean' | 'bold-first' | 'italic-first'>('bold-first');

  const formatted = useMemo(() => {
    const lines = text.split(/\r?\n/).map((l) => l.trimEnd());
    if (lines.length === 0) return '';
    if (style === 'bold-first') lines[0] = toUnicodeStyled(lines[0], 'bold');
    if (style === 'italic-first') lines[0] = toUnicodeStyled(lines[0], 'italic');
    return lines.join('\n').replace(/^- /gm, '• ');
  }, [text, style]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        <FieldLabel>Draft Caption</FieldLabel>
        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full p-3 rounded-lg border text-[13px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
        <div className="flex flex-wrap gap-2">
          {([
            ['bold-first', 'Bold Headline'],
            ['italic-first', 'Italic Headline'],
            ['clean', 'Bullets Only'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStyle(id)}
              className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
              style={
                style === id
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </PanelCard>
      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <FieldLabel>Formatted Output</FieldLabel>
          <CopyButton text={formatted} label="Copy Caption" />
        </div>
        <pre
          className="p-3 rounded-lg border text-[13px] whitespace-pre-wrap min-h-[170px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        >
          {formatted}
        </pre>
      </PanelCard>
    </div>
  );
}

export function LineBreakFormatterTool({ initialText }: ToolProps) {
  const [text, setText] = useState(initialText || 'First paragraph.\n\nSecond paragraph.\n\nThird paragraph.');
  const [preserveBlank, setPreserveBlank] = useState(true);

  const output = useMemo(() => {
    const lines = text.split(/\r?\n/).map((l) => l.trimEnd());
    if (!preserveBlank) return lines.filter((l) => l.length > 0).join('\n');
    return lines.map((l) => (l === '' ? '\u2800' : l)).join('\n');
  }, [text, preserveBlank]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        <FieldLabel>Input Text</FieldLabel>
        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full p-3 rounded-lg border text-[13px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
        <label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
          <input type="checkbox" checked={preserveBlank} onChange={(e) => setPreserveBlank(e.target.checked)} />
          Insert invisible spacer (⠀) on empty lines for Instagram/LinkedIn
        </label>
      </PanelCard>
      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <FieldLabel>Formatted Result</FieldLabel>
          <CopyButton text={output} label="Copy Result" />
        </div>
        <textarea
          readOnly
          rows={7}
          value={output}
          className="w-full p-3 rounded-lg border text-[13px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </PanelCard>
    </div>
  );
}

export function HashtagFormatterTool({ initialText }: ToolProps) {
  const [input, setInput] = useState(initialText || 'webdev, typescript, react, productivity, #buildinpublic, webdev');
  const [caseMode, setCaseMode] = useState<'lower' | 'camel' | 'keep'>('lower');

  const tags = useMemo(() => {
    const raw = input
      .split(/[\s,;]+/)
      .map((t) => t.replace(/^#+/, '').replace(/[^\w\u00C0-\u024F]/g, ''))
      .filter(Boolean);
    const seen = new Set<string>();
    const out: string[] = [];
    for (const r of raw) {
      const key = r.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const formatted =
        caseMode === 'lower'
          ? key
          : caseMode === 'camel'
          ? r.charAt(0).toUpperCase() + r.slice(1)
          : r;
      out.push(`#${formatted}`);
    }
    return out;
  }, [input, caseMode]);

  const joined = tags.join(' ');

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <FieldLabel>Keywords or Hashtags</FieldLabel>
        <textarea
          rows={4}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full p-3 rounded-lg border text-[13px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {([
              ['lower', '#lowercase'],
              ['camel', '#PascalCase'],
              ['keep', 'Keep Case'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCaseMode(id)}
                className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={
                  caseMode === id
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
                }
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-[12px] font-mono" style={{ color: tags.length > 30 ? '#ef4444' : 'var(--text-muted)' }}>
            {tags.length} unique tags
          </span>
        </div>
      </PanelCard>
      <PanelCard className="space-y-2">
        <div className="flex items-center justify-between">
          <FieldLabel>Deduplicated Hashtags</FieldLabel>
          <CopyButton text={joined} label="Copy Hashtags" />
        </div>
        <div className="p-3 rounded-lg border font-mono text-[13px] break-words" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
          {joined || '(none)'}
        </div>
      </PanelCard>
    </div>
  );
}
