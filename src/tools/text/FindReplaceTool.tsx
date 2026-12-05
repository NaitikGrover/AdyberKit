import React, { useEffect, useMemo, useState } from 'react';
import { Replace, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

export const FindReplaceTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [text, setText] = useState(
    initialText ??
      'The quick brown fox jumps over the lazy dog.\nA quick fox is faster than a lazy fox.',
  );
  const [findQuery, setFindQuery] = useState('fox');
  const [replaceWith, setReplaceWith] = useState('cat');
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);

  useEffect(() => {
    if (initialText != null) setText(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((c) => setText(c)).catch(() => {});
  }, [initialFile]);

  const { output, matchCount, error } = useMemo(() => {
    if (!findQuery) return { output: text, matchCount: 0, error: null as string | null };
    try {
      const escaped = useRegex
        ? findQuery
        : findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = wholeWord ? `\\b(?:${escaped})\\b` : escaped;
      const flags = `g${caseSensitive ? '' : 'i'}`;
      const regex = new RegExp(pattern, flags);
      const matches = text.match(regex);
      return {
        output: text.replace(regex, replaceWith),
        matchCount: matches ? matches.length : 0,
        error: null,
      };
    } catch (e) {
      return {
        output: text,
        matchCount: 0,
        error: e instanceof Error ? e.message : 'Invalid regular expression',
      };
    }
  }, [text, findQuery, replaceWith, useRegex, caseSensitive, wholeWord]);

  useEffect(() => {
    onStatusChange?.(`${matchCount} match${matchCount === 1 ? '' : 'es'}`);
  }, [matchCount, onStatusChange]);

  const handleApplyToInput = () => {
    setText(output);
  };

  const handleDownload = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'replaced.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4" className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <FieldLabel>Find</FieldLabel>
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Search text or regex..."
              className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div>
            <FieldLabel>Replace With</FieldLabel>
            <input
              type="text"
              value={replaceWith}
              onChange={(e) => setReplaceWith(e.target.value)}
              placeholder="Replacement..."
              className="w-full h-9 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={useRegex}
                onChange={(e) => setUseRegex(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Regex</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Case sensitive</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={wholeWord}
                onChange={(e) => setWholeWord(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Whole word</span>
            </label>
            <span className="font-mono-code" style={{ color: error ? 'var(--negative)' : 'var(--text-muted)' }}>
              {error ? error : `${matchCount} match${matchCount === 1 ? '' : 'es'}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApplyToInput}
              disabled={!findQuery || matchCount === 0}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Replace size={13} />
              <span>Apply to Input</span>
            </button>
            <CopyButton text={output} />
            <DownloadButton onClick={handleDownload} disabled={!output} label="Download" />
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
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard padding="p-4">
          <FieldLabel>Input Text</FieldLabel>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full min-h-[280px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </PanelCard>

        <PanelCard padding="p-4">
          <FieldLabel>Result Preview</FieldLabel>
          <textarea
            readOnly
            value={output}
            className="w-full min-h-[280px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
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
