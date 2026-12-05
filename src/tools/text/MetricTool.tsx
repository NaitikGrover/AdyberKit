import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { analyzeTextMetrics, findDuplicateWords, findRepeatedPhrases } from './textUtils';

export type MetricKind =
  | 'word-counter'
  | 'character-counter'
  | 'reading-time'
  | 'sentence-counter'
  | 'paragraph-counter'
  | 'line-counter'
  | 'duplicate-words'
  | 'repeated-phrases';

const DEFAULT_SAMPLE = `Good design is as little design as possible. Less, but better — because it concentrates on the essential aspects, and the products are not burdened with non-essentials.

Good design is innovative. Good design makes a product useful. Good design is aesthetic and understandable.`;

function formatDuration(minutesFloat: number): string {
  const totalSeconds = Math.round(minutesFloat * 60);
  if (totalSeconds === 0) return '0s';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return secs === 0 ? `${mins}m` : `${mins}m ${secs}s`;
}

export function createMetricTool(kind: MetricKind): React.FC<ToolProps> {
  const MetricTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
    const [text, setText] = useState<string>(initialText ?? DEFAULT_SAMPLE);
    const [wpm, setWpm] = useState<number>(200);
    const [caseSensitive, setCaseSensitive] = useState<boolean>(false);
    const [minPhraseWords, setMinPhraseWords] = useState<number>(2);
    const [maxPhraseWords, setMaxPhraseWords] = useState<number>(4);

    useEffect(() => {
      if (initialText != null) setText(initialText);
    }, [initialText]);

    useEffect(() => {
      if (!initialFile) return;
      initialFile.text().then((c) => setText(c)).catch(() => {});
    }, [initialFile]);

    const m = useMemo(() => analyzeTextMetrics(text), [text]);
    const dupWords = useMemo(
      () => (kind === 'duplicate-words' ? findDuplicateWords(text, caseSensitive) : []),
      [text, caseSensitive],
    );
    const phrases = useMemo(
      () =>
        kind === 'repeated-phrases'
          ? findRepeatedPhrases(text, minPhraseWords, Math.max(minPhraseWords, maxPhraseWords), 2)
          : [],
      [text, minPhraseWords, maxPhraseWords],
    );

    const readDuration = formatDuration(m.words / Math.max(50, wpm));
    const speakDuration = formatDuration(m.words / 130);

    useEffect(() => {
      switch (kind) {
        case 'word-counter':
          onStatusChange?.(`${m.words} words`);
          break;
        case 'character-counter':
          onStatusChange?.(`${m.chars} chars · ${m.charsNoSpaces} no-space`);
          break;
        case 'reading-time':
          onStatusChange?.(`${readDuration} read (${wpm} wpm)`);
          break;
        case 'sentence-counter':
          onStatusChange?.(`${m.sentences} sentences`);
          break;
        case 'paragraph-counter':
          onStatusChange?.(`${m.paragraphs} paragraphs`);
          break;
        case 'line-counter':
          onStatusChange?.(`${m.lines} lines`);
          break;
        case 'duplicate-words':
          onStatusChange?.(`${dupWords.length} repeated words`);
          break;
        case 'repeated-phrases':
          onStatusChange?.(`${phrases.length} repeated phrases`);
          break;
      }
    }, [m, readDuration, wpm, dupWords.length, phrases.length, onStatusChange]);

    const cards = useMemo(() => {
      switch (kind) {
        case 'word-counter':
          return [
            { label: 'Words', value: m.words.toLocaleString() },
            { label: 'Characters', value: m.chars.toLocaleString() },
            { label: 'Sentences', value: m.sentences.toLocaleString() },
            { label: 'Avg Word Length', value: `${m.avgWordLen} ch` },
          ];
        case 'character-counter':
          return [
            { label: 'Characters', value: m.chars.toLocaleString() },
            { label: 'Without Spaces', value: m.charsNoSpaces.toLocaleString() },
            { label: 'UTF-8 Bytes', value: m.bytes.toLocaleString() },
            { label: 'Words', value: m.words.toLocaleString() },
          ];
        case 'reading-time':
          return [
            { label: `Reading (${wpm} WPM)`, value: readDuration },
            { label: 'Speaking (130 WPM)', value: speakDuration },
            { label: 'Words', value: m.words.toLocaleString() },
            { label: 'Paragraphs', value: m.paragraphs.toLocaleString() },
          ];
        case 'sentence-counter':
          return [
            { label: 'Sentences', value: m.sentences.toLocaleString() },
            { label: 'Avg Words / Sentence', value: m.avgWordsPerSentence },
            { label: 'Words', value: m.words.toLocaleString() },
            { label: 'Characters', value: m.chars.toLocaleString() },
          ];
        case 'paragraph-counter':
          return [
            { label: 'Paragraphs', value: m.paragraphs.toLocaleString() },
            { label: 'Avg Words / Paragraph', value: m.avgWordsPerParagraph },
            { label: 'Sentences', value: m.sentences.toLocaleString() },
            { label: 'Words', value: m.words.toLocaleString() },
          ];
        case 'line-counter':
          return [
            { label: 'Total Lines', value: m.lines.toLocaleString() },
            { label: 'Non-Empty Lines', value: m.nonEmptyLines.toLocaleString() },
            { label: 'Empty Lines', value: m.emptyLines.toLocaleString() },
            { label: 'Max Line Length', value: `${m.maxLineLength} ch` },
          ];
        case 'duplicate-words':
          return [
            { label: 'Repeated Words', value: dupWords.length.toLocaleString() },
            { label: 'Total Words', value: m.words.toLocaleString() },
          ];
        case 'repeated-phrases':
          return [
            { label: 'Repeated Phrases', value: phrases.length.toLocaleString() },
            { label: 'Total Words', value: m.words.toLocaleString() },
          ];
      }
    }, [m, wpm, readDuration, speakDuration, dupWords.length, phrases.length]);

    return (
      <div className="space-y-4">
        <div className={`grid grid-cols-2 sm:grid-cols-${Math.min(4, cards.length)} gap-3`}>
          {cards.map((c) => (
            <PanelCard key={c.label} padding="p-3.5">
              <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {c.label}
              </div>
              <div className="text-[22px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {c.value}
              </div>
            </PanelCard>
          ))}
        </div>

        {kind === 'reading-time' && (
          <PanelCard padding="p-3.5">
            <div className="flex flex-wrap items-center gap-4">
              <FieldLabel>Reading Speed: {wpm} WPM</FieldLabel>
              <input
                type="range"
                min={100}
                max={400}
                step={10}
                value={wpm}
                onChange={(e) => setWpm(Number(e.target.value))}
                className="flex-1 min-w-[180px] accent-[var(--accent)]"
              />
            </div>
          </PanelCard>
        )}

        {kind === 'character-counter' && (
          <PanelCard padding="p-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
              {[
                { label: 'X / Twitter (280)', max: 280 },
                { label: 'SMS Segment (160)', max: 160 },
                { label: 'Meta Description (155)', max: 155 },
              ].map((lim) => {
                const pct = Math.min(100, Math.round((m.chars / lim.max) * 100));
                const over = m.chars > lim.max;
                return (
                  <div key={lim.label}>
                    <div className="flex justify-between mb-1">
                      <span style={{ color: 'var(--text-secondary)' }}>{lim.label}</span>
                      <span
                        className="font-mono-code font-medium"
                        style={{ color: over ? 'var(--negative)' : 'var(--text-primary)' }}
                      >
                        {m.chars}/{lim.max}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: over ? 'var(--negative)' : 'var(--accent)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </PanelCard>
        )}

        <div className={`grid grid-cols-1 ${kind === 'duplicate-words' || kind === 'repeated-phrases' ? 'lg:grid-cols-3' : ''} gap-4`}>
          <PanelCard padding="p-0" className="lg:col-span-2 overflow-hidden flex flex-col">
            <div
              className="px-3.5 py-2 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Input Text
              </span>
              <div className="flex items-center gap-2">
                <CopyButton text={text} />
                <button
                  type="button"
                  onClick={() => setText('')}
                  disabled={!text}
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
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type text..."
              className="w-full min-h-[280px] p-4 bg-transparent resize-y outline-none text-[14px] leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
            />
          </PanelCard>

          {(kind === 'duplicate-words' || kind === 'repeated-phrases') && (
            <PanelCard padding="p-4" className="flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {kind === 'duplicate-words' ? 'Repeated Words' : 'Repeated Phrases'}
                </span>
                {kind === 'duplicate-words' ? (
                  <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={caseSensitive}
                      onChange={(e) => setCaseSensitive(e.target.checked)}
                      className="rounded accent-[var(--accent)]"
                    />
                    <span>Case sensitive</span>
                  </label>
                ) : (
                  <div className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    <span>Len:</span>
                    <input
                      type="number"
                      min={2}
                      max={6}
                      value={minPhraseWords}
                      onChange={(e) => setMinPhraseWords(Math.max(2, Number(e.target.value) || 2))}
                      className="w-11 h-7 px-1.5 rounded border text-center"
                      style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                    />
                    <span>–</span>
                    <input
                      type="number"
                      min={2}
                      max={8}
                      value={maxPhraseWords}
                      onChange={(e) => setMaxPhraseWords(Math.max(2, Number(e.target.value) || 4))}
                      className="w-11 h-7 px-1.5 rounded border text-center"
                      style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {kind === 'duplicate-words' ? (
                  dupWords.length === 0 ? (
                    <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      No duplicate words found.
                    </p>
                  ) : (
                    dupWords.slice(0, 30).map((item) => (
                      <div
                        key={item.word}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[12px]"
                        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                      >
                        <span className="font-mono-code font-medium" style={{ color: 'var(--text-primary)' }}>
                          {item.word}
                        </span>
                        <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {item.count}×{item.consecutive > 0 ? ` (${item.consecutive} adjacent)` : ''}
                        </span>
                      </div>
                    ))
                  )
                ) : phrases.length === 0 ? (
                  <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    No repeated phrases found.
                  </p>
                ) : (
                  phrases.slice(0, 30).map((p) => (
                    <div
                      key={p.phrase}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[12px] gap-2"
                      style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                    >
                      <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>
                        “{p.phrase}”
                      </span>
                      <span className="tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {p.count}×
                      </span>
                    </div>
                  ))
                )}
              </div>
            </PanelCard>
          )}
        </div>
      </div>
    );
  };

  return MetricTool;
}
