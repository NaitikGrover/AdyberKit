import React, { useEffect, useMemo, useState } from 'react';
import { AtSign, Globe, Hash, Mail, Network, Sigma, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard } from '../../components/ui/ToolPrimitives';

type ExtractKind = 'urls' | 'emails' | 'hashtags' | 'mentions' | 'numbers' | 'ipv4';

const EXTRACTORS: { id: ExtractKind; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'urls', label: 'URLs', icon: Globe },
  { id: 'emails', label: 'Emails', icon: Mail },
  { id: 'hashtags', label: 'Hashtags', icon: Hash },
  { id: 'mentions', label: 'Mentions', icon: AtSign },
  { id: 'numbers', label: 'Numbers', icon: Sigma },
  { id: 'ipv4', label: 'IPv4 Addresses', icon: Network },
];

const SAMPLE_TEXT = `Contact support@adyber.tools or sales@example.org for details.
Visit https://adyber.tools/docs and http://localhost:5173/preview?tab=1#top.
Server nodes: 192.168.1.1, 10.0.0.42, 255.255.255.0 (ignore 999.999.1.1).
Follow @adyber_dev and @design_team! #webdev #typescript #privacy
Metrics: 42 active users, 99.95% uptime, -12.5 delta.`;

function extractMatches(text: string, kind: ExtractKind): string[] {
  if (!text) return [];
  switch (kind) {
    case 'urls':
      return text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/gi) ?? [];
    case 'emails':
      return text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
    case 'hashtags':
      return text.match(/(?:^|\s)(#[a-zA-Z0-9_]+)/g)?.map((m) => m.trim()) ?? [];
    case 'mentions':
      return text.match(/(?:^|\s)(@[a-zA-Z0-9_.-]+)/g)?.map((m) => m.trim()) ?? [];
    case 'numbers':
      return text.match(/-?\d+(?:\.\d+)?/g) ?? [];
    case 'ipv4': {
      const candidates = text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? [];
      return candidates.filter((ip) =>
        ip.split('.').every((octet) => {
          const n = Number(octet);
          return n >= 0 && n <= 255 && String(n) === octet;
        }),
      );
    }
  }
}

export const TextExtractor: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [text, setText] = useState<string>(initialText ?? SAMPLE_TEXT);
  const [kind, setKind] = useState<ExtractKind>('urls');
  const [dedupe, setDedupe] = useState(true);
  const [sortResults, setSortResults] = useState(false);
  const [separator, setSeparator] = useState<'newline' | 'comma' | 'space'>('newline');

  useEffect(() => {
    if (initialText != null) setText(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((content) => setText(content)).catch(() => {});
  }, [initialFile]);

  const matches = useMemo(() => {
    let items = extractMatches(text, kind);
    if (dedupe) {
      items = Array.from(new Set(items));
    }
    if (sortResults) {
      items = [...items].sort((a, b) => a.localeCompare(b));
    }
    return items;
  }, [text, kind, dedupe, sortResults]);

  const output = useMemo(() => {
    const sep = separator === 'newline' ? '\n' : separator === 'comma' ? ', ' : ' ';
    return matches.join(sep);
  }, [matches, separator]);

  useEffect(() => {
    onStatusChange?.(`${matches.length} ${kind} found`);
  }, [matches.length, kind, onStatusChange]);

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
        <div className="flex flex-wrap items-center gap-2">
          {EXTRACTORS.map(({ id, label, icon: Icon }) => {
            const active = kind === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setKind(id)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--accent-text)' }
                    : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }
                }
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={dedupe}
                onChange={(e) => setDedupe(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Unique only</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={sortResults}
                onChange={(e) => setSortResults(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Sort A–Z</span>
            </label>
            <div className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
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
            <CopyButton text={output} label="Copy Results" />
            <DownloadButton label="Download .txt" onClick={handleDownload} disabled={!output} />
          </div>
        </div>
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard padding="p-0" className="overflow-hidden flex flex-col">
          <div
            className="px-3.5 py-2 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Source Text
            </span>
            <button
              type="button"
              onClick={() => setText('')}
              disabled={!text}
              className="inline-flex items-center gap-1 text-[12px] cursor-pointer disabled:opacity-40"
              style={{ color: 'var(--text-muted)' }}
            >
              <Trash2 size={12} />
              <span>Clear</span>
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste logs, articles, HTML, or raw text..."
            spellCheck={false}
            className="w-full min-h-[340px] p-4 bg-transparent resize-y outline-none font-mono-code text-[13px] leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <PanelCard padding="p-0" className="overflow-hidden flex flex-col">
          <div
            className="px-3.5 py-2 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Extracted Output
            </span>
            <span className="text-[12px] tabular-nums font-medium" style={{ color: 'var(--accent)' }}>
              {matches.length} {matches.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
          <textarea
            readOnly
            value={output}
            placeholder="No matches found..."
            className="w-full min-h-[340px] p-4 bg-transparent resize-y outline-none font-mono-code text-[13px] leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>
    </div>
  );
};
