import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { convertSmartQuotes, stripHtmlTags } from './textUtils';

export type LineTransformKind =
  | 'dedupe'
  | 'sort'
  | 'reverse'
  | 'remove-empty'
  | 'shuffle'
  | 'trim'
  | 'collapse-spaces'
  | 'strip-html'
  | 'smart-quotes'
  | 'line-numbers';

const SAMPLES: Record<LineTransformKind, string> = {
  dedupe: 'Apple\nBanana\napple\nCherry\nBanana\nDate\nCherry',
  sort: 'Zebra\nApple\n10 Items\n2 Items\nMango\nbanana',
  reverse: 'First line\nSecond line\nThird line\nFourth line',
  'remove-empty': 'Line one\n\n   \nLine two\n\nLine three\n',
  shuffle: 'Option A\nOption B\nOption C\nOption D\nOption E',
  trim: '   leading spaces\ntrailing spaces   \n   both sides   ',
  'collapse-spaces': 'Too   many    spaces   here.\nAnother\t\t\tline   with   gaps.',
  'strip-html': '<article>\n  <h1>Hello World</h1>\n  <p>This is <strong>clean</strong> text from <a href="#">HTML</a>.</p>\n</article>',
  'smart-quotes': '"Hello, world!" she said. It\'s a great day -- isn\'t it...',
  'line-numbers': 'const a = 1;\nconst b = 2;\nreturn a + b;',
};

export function createLineTransformTool(kind: LineTransformKind): React.FC<ToolProps> {
  const LineTransformTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
    const [input, setInput] = useState<string>(initialText ?? SAMPLES[kind]);
    const [caseSensitive, setCaseSensitive] = useState(true);
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | 'length' | 'numeric'>('asc');
    const [trimMode, setTrimMode] = useState<'both' | 'start' | 'end'>('both');
    const [whitespaceOnlyEmpty, setWhitespaceOnlyEmpty] = useState(true);
    const [preserveBreaks, setPreserveBreaks] = useState(true);
    const [quoteMode, setQuoteMode] = useState<'to-smart' | 'to-straight'>('to-smart');
    const [lineStart, setLineStart] = useState(1);
    const [lineSep, setLineSep] = useState('. ');
    const [padZeros, setPadZeros] = useState(false);
    const [lineNumAction, setLineNumAction] = useState<'add' | 'remove'>('add');
    const [shuffleSeed, setShuffleSeed] = useState(1);

    useEffect(() => {
      if (initialText != null) setInput(initialText);
    }, [initialText]);

    useEffect(() => {
      if (!initialFile) return;
      initialFile.text().then((c) => setInput(c)).catch(() => {});
    }, [initialFile]);

    const output = useMemo(() => {
      if (!input) return '';
      const lines = input.split(/\r?\n/);

      switch (kind) {
        case 'dedupe': {
          const seen = new Set<string>();
          return lines
            .filter((line) => {
              const key = caseSensitive ? line : line.toLowerCase();
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            })
            .join('\n');
        }
        case 'sort': {
          const sorted = [...lines].sort((a, b) => {
            if (sortOrder === 'length') return a.length - b.length || a.localeCompare(b);
            if (sortOrder === 'numeric') {
              const na = parseFloat(a);
              const nb = parseFloat(b);
              if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
            }
            const cmp = caseSensitive
              ? a.localeCompare(b)
              : a.toLowerCase().localeCompare(b.toLowerCase());
            return sortOrder === 'desc' ? -cmp : cmp;
          });
          return sorted.join('\n');
        }
        case 'reverse':
          return [...lines].reverse().join('\n');
        case 'remove-empty':
          return lines
            .filter((l) => (whitespaceOnlyEmpty ? l.trim() !== '' : l !== ''))
            .join('\n');
        case 'shuffle': {
          const arr = [...lines];
          let s = shuffleSeed * 9301 + 49297;
          for (let i = arr.length - 1; i > 0; i--) {
            s = (s * 9301 + 49297) % 233280;
            const j = Math.floor((s / 233280) * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
          }
          return arr.join('\n');
        }
        case 'trim':
          return lines
            .map((l) => (trimMode === 'start' ? l.trimStart() : trimMode === 'end' ? l.trimEnd() : l.trim()))
            .join('\n');
        case 'collapse-spaces':
          return lines.map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n');
        case 'strip-html':
          return stripHtmlTags(input, preserveBreaks);
        case 'smart-quotes':
          return convertSmartQuotes(input, quoteMode);
        case 'line-numbers': {
          if (lineNumAction === 'remove') {
            return lines.map((l) => l.replace(/^\s*\d+[\s.:)\]-]+\s?/, '')).join('\n');
          }
          const maxNum = lineStart + lines.length - 1;
          const width = String(maxNum).length;
          return lines
            .map((l, idx) => {
              const numStr = padZeros
                ? String(lineStart + idx).padStart(width, '0')
                : String(lineStart + idx);
              return `${numStr}${lineSep}${l}`;
            })
            .join('\n');
        }
      }
    }, [
      input,
      caseSensitive,
      sortOrder,
      trimMode,
      whitespaceOnlyEmpty,
      preserveBreaks,
      quoteMode,
      lineStart,
      lineSep,
      padZeros,
      lineNumAction,
      shuffleSeed,
    ]);

    const inLines = input === '' ? 0 : input.split(/\r?\n/).length;
    const outLines = output === '' ? 0 : output.split(/\r?\n/).length;

    useEffect(() => {
      onStatusChange?.(`${inLines} → ${outLines} lines`);
    }, [inLines, outLines, onStatusChange]);

    const handleDownload = () => {
      const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}-output.txt`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-4">
        <PanelCard padding="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              {(kind === 'dedupe' || kind === 'sort') && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caseSensitive}
                    onChange={(e) => setCaseSensitive(e.target.checked)}
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>Case sensitive</span>
                </label>
              )}

              {kind === 'sort' && (
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                  className="h-8 px-2.5 rounded-lg border text-[12px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="asc">Alphabetical A → Z</option>
                  <option value="desc">Alphabetical Z → A</option>
                  <option value="length">By Line Length</option>
                  <option value="numeric">Numeric</option>
                </select>
              )}

              {kind === 'remove-empty' && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whitespaceOnlyEmpty}
                    onChange={(e) => setWhitespaceOnlyEmpty(e.target.checked)}
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>Treat whitespace-only lines as empty</span>
                </label>
              )}

              {kind === 'shuffle' && (
                <button
                  type="button"
                  onClick={() => setShuffleSeed((s) => s + 1)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RefreshCw size={13} />
                  <span>Reshuffle</span>
                </button>
              )}

              {kind === 'trim' && (
                <select
                  value={trimMode}
                  onChange={(e) => setTrimMode(e.target.value as typeof trimMode)}
                  className="h-8 px-2.5 rounded-lg border text-[12px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="both">Leading & Trailing</option>
                  <option value="start">Leading Only</option>
                  <option value="end">Trailing Only</option>
                </select>
              )}

              {kind === 'strip-html' && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preserveBreaks}
                    onChange={(e) => setPreserveBreaks(e.target.checked)}
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>Preserve block line breaks</span>
                </label>
              )}

              {kind === 'smart-quotes' && (
                <select
                  value={quoteMode}
                  onChange={(e) => setQuoteMode(e.target.value as typeof quoteMode)}
                  className="h-8 px-2.5 rounded-lg border text-[12px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="to-smart">Straight → Smart Typographic</option>
                  <option value="to-straight">Smart → Straight ASCII</option>
                </select>
              )}

              {kind === 'line-numbers' && (
                <>
                  <select
                    value={lineNumAction}
                    onChange={(e) => setLineNumAction(e.target.value as 'add' | 'remove')}
                    className="h-8 px-2.5 rounded-lg border text-[12px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="add">Add Line Numbers</option>
                    <option value="remove">Remove Line Numbers</option>
                  </select>
                  {lineNumAction === 'add' && (
                    <>
                      <label className="inline-flex items-center gap-1">
                        <span>Start:</span>
                        <input
                          type="number"
                          value={lineStart}
                          onChange={(e) => setLineStart(Number(e.target.value) || 0)}
                          className="w-14 h-8 px-2 rounded-lg border outline-none"
                          style={{
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </label>
                      <label className="inline-flex items-center gap-1">
                        <span>Sep:</span>
                        <input
                          type="text"
                          value={lineSep}
                          onChange={(e) => setLineSep(e.target.value)}
                          className="w-14 h-8 px-2 rounded-lg border font-mono-code outline-none"
                          style={{
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={padZeros}
                          onChange={(e) => setPadZeros(e.target.checked)}
                          className="rounded accent-[var(--accent)]"
                        />
                        <span>Pad zeros</span>
                      </label>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <CopyButton text={output} />
              <DownloadButton onClick={handleDownload} disabled={!output} label="Download" />
              <button
                type="button"
                onClick={() => setInput('')}
                disabled={!input}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[12px] font-medium border cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Trash2 size={13} />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </PanelCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelCard padding="p-4">
            <FieldLabel>Input ({inLines} lines)</FieldLabel>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste or type text..."
              className="w-full min-h-[300px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>

          <PanelCard padding="p-4">
            <FieldLabel>Output ({outLines} lines)</FieldLabel>
            <textarea
              readOnly
              value={output}
              placeholder="Transformed output..."
              className="w-full min-h-[300px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>
        </div>
      </div>
    );
  };

  return LineTransformTool;
}
