import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { extractByKind, type ExtractKind } from './textUtils';

const SAMPLE_BY_KIND: Record<ExtractKind, string> = {
  urls: 'Docs: https://adyber.tools/docs\nRepo: https://github.com/adyber/tools\nLocal: http://localhost:5173/preview',
  emails: 'Reach support@adyber.tools, hello@example.com, or billing@acme.co.uk for assistance.',
  hashtags: 'Shipping a new release! #webdev #typescript #privacy #localfirst #react',
  mentions: 'Thanks to @adyber_dev, @design_team, and @alex.chen for reviewing the PR!',
  numbers: 'Revenue: 14250.75, Growth: +18.4%, Users: 3200, Delta: -42.',
  phones: 'US: +1 (415) 555-0192\nUK: +44 20 7946 0958\nSupport: 800-555-0149',
  ipv4: 'Gateway 192.168.1.1, DNS 8.8.8.8, Local 127.0.0.1',
};

const LABELS: Record<ExtractKind, string> = {
  urls: 'URLs',
  emails: 'Email Addresses',
  hashtags: 'Hashtags',
  mentions: 'Mentions',
  numbers: 'Numbers',
  phones: 'Phone Numbers',
  ipv4: 'IPv4 Addresses',
};

export function createExtractorTool(kind: ExtractKind): React.FC<ToolProps> {
  const SingleExtractorTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
    const [text, setText] = useState<string>(initialText ?? SAMPLE_BY_KIND[kind]);
    const [dedupe, setDedupe] = useState(true);
    const [sortResults, setSortResults] = useState(false);
    const [separator, setSeparator] = useState<'newline' | 'comma' | 'space'>('newline');

    useEffect(() => {
      if (initialText != null) setText(initialText);
    }, [initialText]);

    useEffect(() => {
      if (!initialFile) return;
      initialFile.text().then((c) => setText(c)).catch(() => {});
    }, [initialFile]);

    const matches = useMemo(() => {
      let items = extractByKind(text, kind);
      if (dedupe) items = Array.from(new Set(items));
      if (sortResults) items = [...items].sort((a, b) => a.localeCompare(b));
      return items;
    }, [text, dedupe, sortResults]);

    const output = useMemo(() => {
      const sep = separator === 'newline' ? '\n' : separator === 'comma' ? ', ' : ' ';
      return matches.join(sep);
    }, [matches, separator]);

    useEffect(() => {
      onStatusChange?.(`${matches.length} ${LABELS[kind].toLowerCase()} found`);
    }, [matches.length, onStatusChange]);

    const handleDownload = () => {
      const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `extracted-${kind}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-4">
        <PanelCard padding="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dedupe}
                  onChange={(e) => setDedupe(e.target.checked)}
                  className="rounded accent-[var(--accent)]"
                />
                <span>Unique only</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sortResults}
                  onChange={(e) => setSortResults(e.target.checked)}
                  className="rounded accent-[var(--accent)]"
                />
                <span>Sort A–Z</span>
              </label>
              <div className="inline-flex items-center gap-1.5">
                <span>Join:</span>
                <select
                  value={separator}
                  onChange={(e) => setSeparator(e.target.value as 'newline' | 'comma' | 'space')}
                  className="h-7 px-2 rounded-md border text-[12px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="newline">Newline</option>
                  <option value="comma">Comma</option>
                  <option value="space">Space</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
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
            <FieldLabel>Source Text</FieldLabel>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Paste text containing ${LABELS[kind].toLowerCase()}...`}
              className="w-full min-h-[280px] p-3 rounded-lg border bg-transparent outline-none text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>

          <PanelCard padding="p-4">
            <FieldLabel>
              Extracted {LABELS[kind]} ({matches.length})
            </FieldLabel>
            <textarea
              readOnly
              value={output}
              placeholder="No matches found..."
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

  return SingleExtractorTool;
}
