import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { computeLineDiff, markdownToHtml } from './textUtils';

const SAMPLE_LEFT_TEXT = `Name: Adyber Tools
Version: 1.0.0
Mode: Local-first
Features:
- Fast processing
- Privacy guaranteed
- Offline ready`;

const SAMPLE_RIGHT_TEXT = `Name: Adyber Tools
Version: 1.2.0
Mode: Local-first & Zero-upload
Features:
- Fast processing
- Dark mode support
- Offline ready`;

const SAMPLE_LEFT_MD = `# Release v1.0

Welcome to **Adyber Tools**.

- Text utilities
- Design generators`;

const SAMPLE_RIGHT_MD = `# Release v1.2

Welcome to **Adyber Tools** — faster than ever.

- Text utilities
- Design generators
- Markdown diff`;

export function createDiffTool(mode: 'text' | 'markdown'): React.FC<ToolProps> {
  const DiffTool: React.FC<ToolProps> = ({ onStatusChange }) => {
    const [left, setLeft] = useState(mode === 'markdown' ? SAMPLE_LEFT_MD : SAMPLE_LEFT_TEXT);
    const [right, setRight] = useState(mode === 'markdown' ? SAMPLE_RIGHT_MD : SAMPLE_RIGHT_TEXT);
    const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
    const [ignoreCase, setIgnoreCase] = useState(false);
    const [previewMd, setPreviewMd] = useState(false);

    const diff = useMemo(
      () => computeLineDiff(left, right, { ignoreWhitespace, ignoreCase }),
      [left, right, ignoreWhitespace, ignoreCase],
    );

    const stats = useMemo(() => {
      let added = 0;
      let removed = 0;
      let unchanged = 0;
      for (const d of diff) {
        if (d.type === 'add') added++;
        else if (d.type === 'remove') removed++;
        else unchanged++;
      }
      return { added, removed, unchanged };
    }, [diff]);

    const unifiedText = useMemo(
      () =>
        diff
          .map((d) => `${d.type === 'add' ? '+ ' : d.type === 'remove' ? '- ' : '  '}${d.text}`)
          .join('\n'),
      [diff],
    );

    useEffect(() => {
      onStatusChange?.(`+${stats.added} −${stats.removed} · ${stats.unchanged} unchanged`);
    }, [stats, onStatusChange]);

    const handleSwap = () => {
      setLeft(right);
      setRight(left);
    };

    return (
      <div className="space-y-4">
        <PanelCard padding="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ignoreWhitespace}
                  onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                  className="rounded accent-[var(--accent)]"
                />
                <span>Ignore whitespace</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ignoreCase}
                  onChange={(e) => setIgnoreCase(e.target.checked)}
                  className="rounded accent-[var(--accent)]"
                />
                <span>Ignore case</span>
              </label>
              {mode === 'markdown' && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={previewMd}
                    onChange={(e) => setPreviewMd(e.target.checked)}
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>Rendered HTML preview</span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[12px] font-mono-code px-2 py-1 rounded" style={{ backgroundColor: 'var(--positive-soft)', color: 'var(--positive)' }}>
                +{stats.added}
              </span>
              <span className="text-[12px] font-mono-code px-2 py-1 rounded" style={{ backgroundColor: 'var(--negative-soft)', color: 'var(--negative)' }}>
                −{stats.removed}
              </span>
              <button
                type="button"
                onClick={handleSwap}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <ArrowLeftRight size={13} />
                <span>Swap</span>
              </button>
              <CopyButton text={unifiedText} label="Copy Diff" />
            </div>
          </div>
        </PanelCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelCard padding="p-4">
            <FieldLabel>Original ({mode === 'markdown' ? 'Markdown A' : 'Text A'})</FieldLabel>
            <textarea
              value={left}
              onChange={(e) => setLeft(e.target.value)}
              className="w-full min-h-[200px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>

          <PanelCard padding="p-4">
            <FieldLabel>Modified ({mode === 'markdown' ? 'Markdown B' : 'Text B'})</FieldLabel>
            <textarea
              value={right}
              onChange={(e) => setRight(e.target.value)}
              className="w-full min-h-[200px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>
        </div>

        <PanelCard padding="p-0" className="overflow-hidden">
          <div className="px-4 py-2.5 border-b text-[12px] font-medium" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
            Unified Diff
          </div>
          <div className="font-mono-code text-[12px] divide-y overflow-x-auto" style={{ borderColor: 'var(--border-hairline)' }}>
            {diff.map((line, idx) => (
              <div
                key={idx}
                className="flex items-start px-3 py-1 whitespace-pre-wrap break-all"
                style={{
                  backgroundColor:
                    line.type === 'add'
                      ? 'var(--positive-soft)'
                      : line.type === 'remove'
                        ? 'var(--negative-soft)'
                        : 'transparent',
                  color:
                    line.type === 'add'
                      ? 'var(--positive)'
                      : line.type === 'remove'
                        ? 'var(--negative)'
                        : 'var(--text-primary)',
                }}
              >
                <span className="w-8 shrink-0 select-none opacity-60 tabular-nums">
                  {line.leftNum ?? ''}
                </span>
                <span className="w-8 shrink-0 select-none opacity-60 tabular-nums">
                  {line.rightNum ?? ''}
                </span>
                <span className="w-5 shrink-0 select-none font-bold">
                  {line.type === 'add' ? '+' : line.type === 'remove' ? '−' : ' '}
                </span>
                <span className="flex-1">{line.text || ' '}</span>
              </div>
            ))}
          </div>
        </PanelCard>

        {mode === 'markdown' && previewMd && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <PanelCard padding="p-4">
              <FieldLabel>Rendered Original</FieldLabel>
              <div
                className="prose prose-sm max-w-none text-[13px]"
                style={{ color: 'var(--text-primary)' }}
                dangerouslySetInnerHTML={{ __html: markdownToHtml(left) }}
              />
            </PanelCard>
            <PanelCard padding="p-4">
              <FieldLabel>Rendered Modified</FieldLabel>
              <div
                className="prose prose-sm max-w-none text-[13px]"
                style={{ color: 'var(--text-primary)' }}
                dangerouslySetInnerHTML={{ __html: markdownToHtml(right) }}
              />
            </PanelCard>
          </div>
        )}
      </div>
    );
  };

  return DiffTool;
}
