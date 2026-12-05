import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import {
  extractMarkdownHeadings,
  extractMarkdownLinks,
  formatMarkdownText,
  htmlToMarkdown,
  markdownToHtml,
} from './textUtils';

const SAMPLE_MD = `# Project Documentation

Welcome to **Adyber Tools** — fast, local-first utilities.

## Getting Started
- Install dependencies with \`npm install\`
- Run dev server using [Vite](https://vitejs.dev)

### Configuration
Check the [API Reference](https://adyber.tools/api) or view the diagram:
![Architecture](https://adyber.tools/logo.svg)
`;

const SAMPLE_HTML = `<h1>Project Documentation</h1>
<p>Welcome to <strong>Adyber Tools</strong> — fast, <em>local-first</em> utilities.</p>
<h2>Getting Started</h2>
<ul>
  <li>Install dependencies with <code>npm install</code></li>
  <li>Run dev server using <a href="https://vitejs.dev">Vite</a></li>
</ul>
<blockquote><p>Everything runs locally in your browser.</p></blockquote>`;

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const MarkdownPreviewTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [md, setMd] = useState(initialText ?? SAMPLE_MD);
  const [showSource, setShowSource] = useState(false);

  useEffect(() => {
    if (initialText != null) setMd(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((c) => setMd(c)).catch(() => {});
  }, [initialFile]);

  const html = useMemo(() => markdownToHtml(md), [md]);

  useEffect(() => {
    const words = md.trim() ? md.trim().split(/\s+/).length : 0;
    onStatusChange?.(`Preview · ${words} words`);
  }, [md, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowSource((s) => !s)}
            className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {showSource ? 'Hide Markdown Input' : 'Edit Markdown Input'}
          </button>
          <div className="flex items-center gap-2">
            <CopyButton text={html} label="Copy HTML" />
            <DownloadButton onClick={() => downloadFile(html, 'preview.html', 'text/html')} label="Export .html" />
          </div>
        </div>
      </PanelCard>

      <div className={`grid grid-cols-1 ${showSource ? 'lg:grid-cols-2' : ''} gap-4`}>
        {showSource && (
          <PanelCard padding="p-4">
            <FieldLabel>Markdown Source</FieldLabel>
            <textarea
              value={md}
              onChange={(e) => setMd(e.target.value)}
              className="w-full min-h-[380px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>
        )}

        <PanelCard padding="p-6">
          <div
            className="prose prose-sm max-w-none leading-relaxed space-y-3 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-[var(--bg-raised)] [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:bg-[var(--bg-raised)] [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_a]:text-[var(--accent)] [&_a]:underline"
            style={{ color: 'var(--text-primary)' }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </PanelCard>
      </div>
    </div>
  );
};

export type MarkdownUtilityKind = 'md-to-html' | 'html-to-md' | 'toc' | 'links' | 'formatter';

export function createMarkdownUtilityTool(kind: MarkdownUtilityKind): React.FC<ToolProps> {
  const MarkdownUtilityTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
    const [input, setInput] = useState<string>(
      initialText ?? (kind === 'html-to-md' ? SAMPLE_HTML : SAMPLE_MD),
    );
    const [maxDepth, setMaxDepth] = useState<number>(3);
    const [tocStyle, setTocStyle] = useState<'bullet' | 'numbered'>('bullet');

    useEffect(() => {
      if (initialText != null) setInput(initialText);
    }, [initialText]);

    useEffect(() => {
      if (!initialFile) return;
      initialFile.text().then((c) => setInput(c)).catch(() => {});
    }, [initialFile]);

    const headings = useMemo(
      () => (kind === 'toc' ? extractMarkdownHeadings(input).filter((h) => h.level <= maxDepth) : []),
      [input, maxDepth],
    );

    const links = useMemo(() => (kind === 'links' ? extractMarkdownLinks(input) : []), [input]);

    const output = useMemo(() => {
      switch (kind) {
        case 'md-to-html':
          return markdownToHtml(input);
        case 'html-to-md':
          return htmlToMarkdown(input);
        case 'toc': {
          const minLevel = headings.reduce((min, h) => Math.min(min, h.level), 6);
          return headings
            .map((h, i) => {
              const indent = '  '.repeat(Math.max(0, h.level - minLevel));
              const marker = tocStyle === 'numbered' ? `${i + 1}.` : '-';
              return `${indent}${marker} [${h.text}](#${h.slug})`;
            })
            .join('\n');
        }
        case 'links':
          return links.map((l) => `${l.label} — ${l.url}`).join('\n');
        case 'formatter':
          return formatMarkdownText(input);
      }
    }, [input, headings, links, tocStyle]);

    useEffect(() => {
      if (kind === 'toc') onStatusChange?.(`${headings.length} headings`);
      else if (kind === 'links') onStatusChange?.(`${links.length} links`);
      else onStatusChange?.(`${output.length} chars`);
    }, [headings.length, links.length, output.length, onStatusChange]);

    return (
      <div className="space-y-4">
        <PanelCard padding="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              {kind === 'toc' && (
                <>
                  <label className="inline-flex items-center gap-1.5">
                    <span>Max Depth:</span>
                    <select
                      value={maxDepth}
                      onChange={(e) => setMaxDepth(Number(e.target.value))}
                      className="h-7 px-2 rounded-md border outline-none"
                      style={{
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {[1, 2, 3, 4, 5, 6].map((d) => (
                        <option key={d} value={d}>
                          H1–H{d}
                        </option>
                      ))}
                    </select>
                  </label>
                  <select
                    value={tocStyle}
                    onChange={(e) => setTocStyle(e.target.value as 'bullet' | 'numbered')}
                    className="h-7 px-2 rounded-md border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="bullet">Bulleted List</option>
                    <option value="numbered">Numbered List</option>
                  </select>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <CopyButton text={output} />
              <DownloadButton
                onClick={() =>
                  downloadFile(
                    output,
                    kind === 'md-to-html' ? 'converted.html' : 'output.md',
                    kind === 'md-to-html' ? 'text/html' : 'text/markdown',
                  )
                }
                disabled={!output}
                label="Download"
              />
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
            <FieldLabel>{kind === 'html-to-md' ? 'HTML Input' : 'Markdown Input'}</FieldLabel>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full min-h-[320px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>

          <PanelCard padding="p-4">
            <FieldLabel>
              {kind === 'md-to-html'
                ? 'HTML Output'
                : kind === 'toc'
                  ? `Table of Contents (${headings.length})`
                  : kind === 'links'
                    ? `Extracted Links (${links.length})`
                    : 'Markdown Output'}
            </FieldLabel>
            <textarea
              readOnly
              value={output}
              className="w-full min-h-[320px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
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

  return MarkdownUtilityTool;
}
