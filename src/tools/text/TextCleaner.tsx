import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowUpZA,
  Code2,
  Eraser,
  ListFilter,
  RotateCcw,
  Shuffle,
  Space,
  Trash2,
  WrapText,
} from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard } from '../../components/ui/ToolPrimitives';

const SAMPLE_TEXT = `  Apple  
Banana
  apple
Cherry

  <p>Dragonfruit   with   extra   spaces</p>  
Banana
Elderberry`;

export const TextCleaner: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [text, setText] = useState<string>(initialText ?? SAMPLE_TEXT);
  const [history, setHistory] = useState<string[]>([]);
  const [caseSensitiveDupes, setCaseSensitiveDupes] = useState(true);

  useEffect(() => {
    if (initialText != null) setText(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((content) => setText(content)).catch(() => {});
  }, [initialFile]);

  const stats = useMemo(() => {
    const lines = text === '' ? 0 : text.split(/\r?\n/).length;
    const chars = text.length;
    return { lines, chars };
  }, [text]);

  useEffect(() => {
    onStatusChange?.(`${stats.lines} lines · ${stats.chars} chars`);
  }, [stats.lines, stats.chars, onStatusChange]);

  const applyTransform = (fn: (input: string) => string) => {
    setHistory((prev) => [...prev.slice(-14), text]);
    setText((prev) => fn(prev));
  };

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setText(last);
      return prev.slice(0, -1);
    });
  };

  const removeDuplicateLines = (input: string) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const line of input.split(/\r?\n/)) {
      const key = caseSensitiveDupes ? line : line.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(line);
      }
    }
    return out.join('\n');
  };

  const sortLines = (input: string, desc = false) => {
    const lines = input.split(/\r?\n/);
    lines.sort((a, b) => (desc ? b.localeCompare(a) : a.localeCompare(b)));
    return lines.join('\n');
  };

  const reverseLines = (input: string) => input.split(/\r?\n/).reverse().join('\n');

  const shuffleLines = (input: string) => {
    const lines = input.split(/\r?\n/);
    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }
    return lines.join('\n');
  };

  const removeEmptyLines = (input: string) =>
    input
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '')
      .join('\n');

  const trimLines = (input: string) =>
    input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .join('\n');

  const collapseSpaces = (input: string) =>
    input
      .split(/\r?\n/)
      .map((line) => line.replace(/[ \t]+/g, ' '))
      .join('\n');

  const stripHtml = (input: string) => {
    const doc = new DOMParser().parseFromString(input, 'text/html');
    return doc.body.textContent ?? input.replace(/<[^>]*>/g, '');
  };

  const handleDownload = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cleaned-text.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const actions = [
    { label: 'Remove Duplicates', icon: ListFilter, fn: removeDuplicateLines },
    { label: 'Sort A–Z', icon: ArrowDownAZ, fn: (s: string) => sortLines(s, false) },
    { label: 'Sort Z–A', icon: ArrowUpZA, fn: (s: string) => sortLines(s, true) },
    { label: 'Reverse Lines', icon: WrapText, fn: reverseLines },
    { label: 'Shuffle Lines', icon: Shuffle, fn: shuffleLines },
    { label: 'Remove Empty Lines', icon: Eraser, fn: removeEmptyLines },
    { label: 'Trim Whitespace', icon: Space, fn: trimLines },
    { label: 'Collapse Spaces', icon: Space, fn: collapseSpaces },
    { label: 'Strip HTML', icon: Code2, fn: stripHtml },
  ];

  return (
    <div className="space-y-4">
      <PanelCard padding="p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {actions.map(({ label, icon: Icon, fn }) => (
            <button
              key={label}
              type="button"
              onClick={() => applyTransform(fn)}
              disabled={!text}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer disabled:opacity-40 hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Icon size={13} strokeWidth={1.6} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div
          className="mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <label className="inline-flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={caseSensitiveDupes}
              onChange={(e) => setCaseSensitiveDupes(e.target.checked)}
              className="rounded accent-[var(--accent)]"
            />
            <span>Case-sensitive duplicate check</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium border cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw size={13} />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setHistory((prev) => [...prev.slice(-14), text]);
                setText('');
              }}
              disabled={!text}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium border cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
            <CopyButton text={text} />
            <DownloadButton label="Download .txt" onClick={handleDownload} disabled={!text} />
          </div>
        </div>
      </PanelCard>

      <PanelCard padding="p-0" className="overflow-hidden">
        <div
          className="px-3.5 py-2 border-b flex items-center justify-between text-[12px] font-medium"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
        >
          <span>Text Workspace</span>
          <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {stats.lines} lines · {stats.chars} characters
          </span>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text lines to clean, sort, deduplicate, or strip HTML..."
          spellCheck={false}
          className="w-full min-h-[380px] p-4 bg-transparent resize-y outline-none font-mono-code text-[13px] leading-relaxed"
          style={{ color: 'var(--text-primary)' }}
        />
      </PanelCard>
    </div>
  );
};
