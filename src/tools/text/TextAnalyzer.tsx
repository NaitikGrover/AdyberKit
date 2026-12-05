import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard } from '../../components/ui/ToolPrimitives';

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on',
  'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we',
  'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their',
  'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'is', 'are',
  'was', 'were', 'been', 'has', 'had', 'can', 'could', 'should', 'into', 'than', 'its',
]);

function formatDuration(minutesFloat: number): string {
  const totalSeconds = Math.round(minutesFloat * 60);
  if (totalSeconds === 0) return '0s';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return secs === 0 ? `${mins}m` : `${mins}m ${secs}s`;
}

export const TextAnalyzer: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [text, setText] = useState<string>(
    initialText ??
      'Good design is as little design as possible. Less, but better — because it concentrates on the essential aspects, and the products are not burdened with non-essentials.\n\nBack to purity, back to simplicity.',
  );
  const [ignoreStopWords, setIgnoreStopWords] = useState(true);

  useEffect(() => {
    if (initialText != null) setText(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((content) => setText(content)).catch(() => {});
  }, [initialFile]);

  const analysis = useMemo(() => {
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const wordsList = text.trim() ? text.trim().match(/[\p{L}\p{N}''-]+/gu) ?? [] : [];
    const words = wordsList.length;
    const lines = text === '' ? 0 : text.split(/\r?\n/).length;
    const paragraphs = text.trim()
      ? text
          .trim()
          .split(/\r?\n\s*\r?\n/)
          .filter((p) => p.trim().length > 0).length
      : 0;
    const sentences = text.trim()
      ? text
          .trim()
          .split(/[.!?]+(?:\s|$)/)
          .filter((s) => s.trim().length > 0).length
      : 0;

    const readingTime = formatDuration(words / 200);
    const speakingTime = formatDuration(words / 130);
    const avgWordLen =
      words > 0 ? (wordsList.reduce((acc, w) => acc + w.length, 0) / words).toFixed(1) : '0.0';

    const freq = new Map<string, number>();
    for (const raw of wordsList) {
      const normalized = raw.toLowerCase().replace(/^['-]+|['-]+$/g, '');
      if (!normalized) continue;
      if (ignoreStopWords && STOP_WORDS.has(normalized)) continue;
      freq.set(normalized, (freq.get(normalized) ?? 0) + 1);
    }

    const topWords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12);

    const maxFreq = topWords[0]?.[1] ?? 1;

    return {
      chars,
      charsNoSpaces,
      words,
      lines,
      paragraphs,
      sentences,
      readingTime,
      speakingTime,
      avgWordLen,
      topWords,
      maxFreq,
    };
  }, [text, ignoreStopWords]);

  useEffect(() => {
    onStatusChange?.(`${analysis.words} words · ${analysis.chars} chars`);
  }, [analysis.words, analysis.chars, onStatusChange]);

  const statCards = [
    { label: 'Words', value: analysis.words.toLocaleString() },
    { label: 'Characters', value: analysis.chars.toLocaleString() },
    { label: 'No-Space Chars', value: analysis.charsNoSpaces.toLocaleString() },
    { label: 'Sentences', value: analysis.sentences.toLocaleString() },
    { label: 'Paragraphs', value: analysis.paragraphs.toLocaleString() },
    { label: 'Lines', value: analysis.lines.toLocaleString() },
    { label: 'Reading Time', value: analysis.readingTime },
    { label: 'Speaking Time', value: analysis.speakingTime },
    { label: 'Avg Word Length', value: `${analysis.avgWordLen} ch` },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
        {statCards.map((card) => (
          <PanelCard key={card.label} padding="p-3">
            <div className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
              {card.label}
            </div>
            <div className="text-[18px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {card.value}
            </div>
          </PanelCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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
            placeholder="Paste or type text to analyze word frequency, reading time, and structure..."
            className="w-full min-h-[340px] p-4 bg-transparent resize-y outline-none text-[14px] leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <PanelCard padding="p-4" className="flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Top Word Frequency
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={ignoreStopWords}
                onChange={(e) => setIgnoreStopWords(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Skip stop words</span>
            </label>
          </div>

          {analysis.topWords.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-[13px] py-10" style={{ color: 'var(--text-muted)' }}>
              No words to analyze yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {analysis.topWords.map(([word, count]) => {
                const pct = analysis.words > 0 ? ((count / analysis.words) * 100).toFixed(1) : '0.0';
                const barWidth = Math.max(8, Math.round((count / analysis.maxFreq) * 100));
                return (
                  <div key={word} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-mono-code font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {word}
                      </span>
                      <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${barWidth}%`, backgroundColor: 'var(--accent)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  );
};
