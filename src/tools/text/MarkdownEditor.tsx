import React, { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import { Eye, FileText, SplitSquareHorizontal, Trash2, Upload } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard } from '../../components/ui/ToolPrimitives';

const DEFAULT_MARKDOWN = `# Markdown Editor

Write **Markdown** on the left and see the rendered preview on the right.

## Features
- Live HTML rendering powered by \`marked\`
- Copy rendered HTML or download as \`.md\` / \`.html\`
- Word, character, and reading time stats

> Tip: Drop or load any \`.md\` or \`.txt\` file to edit it locally in your browser.

\`\`\`ts
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
\`\`\`
`;

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const MarkdownEditor: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [markdown, setMarkdown] = useState<string>(initialText ?? DEFAULT_MARKDOWN);
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialText != null) {
      setMarkdown(initialText);
    }
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((content) => setMarkdown(content)).catch(() => {});
  }, [initialFile]);

  const renderedHtml = useMemo(() => {
    try {
      return String(marked.parse(markdown, { async: false, gfm: true, breaks: true }));
    } catch {
      return '<p>Unable to parse markdown.</p>';
    }
  }, [markdown]);

  const stats = useMemo(() => {
    const trimmed = markdown.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = markdown.length;
    const lines = markdown ? markdown.split(/\r?\n/).length : 0;
    const readMinutes = Math.max(1, Math.ceil(words / 200));
    return { words, chars, lines, readMinutes };
  }, [markdown]);

  useEffect(() => {
    onStatusChange?.(`${stats.words} words · ${stats.chars} chars`);
  }, [stats.words, stats.chars, onStatusChange]);

  const handleLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setMarkdown(text);
    e.target.value = '';
  };

  const fullHtmlDocument = useMemo(
    () => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Markdown Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 760px; margin: 40px auto; padding: 0 20px; line-height: 1.65; color: #161618; }
    pre { background: #f4f4f6; padding: 14px; border-radius: 8px; overflow-x: auto; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
    blockquote { border-left: 3px solid #2563eb; margin: 0; padding-left: 16px; color: #525258; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #e4e4e7; padding: 8px 12px; text-align: left; }
  </style>
</head>
<body>
${renderedHtml}
</body>
</html>`,
    [renderedHtml],
  );

  return (
    <div className="space-y-4">
      <PanelCard padding="p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div
              className="inline-flex rounded-lg p-0.5 border"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              {(
                [
                  { id: 'split', label: 'Split', icon: SplitSquareHorizontal },
                  { id: 'edit', label: 'Edit', icon: FileText },
                  { id: 'preview', label: 'Preview', icon: Eye },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer"
                  style={
                    viewMode === id
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  <Icon size={13} strokeWidth={1.6} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".md,.markdown,.txt"
              className="hidden"
              onChange={handleLoadFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <Upload size={13} />
              <span>Load .md</span>
            </button>
            <button
              type="button"
              onClick={() => setMarkdown('')}
              disabled={!markdown}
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={renderedHtml} label="Copy HTML" />
            <DownloadButton
              label="Download .md"
              primary={false}
              disabled={!markdown}
              onClick={() => downloadBlob(markdown, 'document.md', 'text/markdown;charset=utf-8')}
            />
            <DownloadButton
              label="Download .html"
              disabled={!markdown}
              onClick={() => downloadBlob(fullHtmlDocument, 'document.html', 'text/html;charset=utf-8')}
            />
          </div>
        </div>
      </PanelCard>

      <div className={`grid gap-4 ${viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
        {viewMode !== 'preview' && (
          <PanelCard padding="p-0" className="overflow-hidden flex flex-col">
            <div
              className="px-3.5 py-2 border-b flex items-center justify-between text-[12px] font-medium"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              <span>Markdown Source</span>
              <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {stats.lines} lines
              </span>
            </div>
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Type or paste Markdown here..."
              spellCheck={false}
              className="w-full min-h-[460px] p-4 bg-transparent resize-y outline-none font-mono-code text-[13px] leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
            />
          </PanelCard>
        )}

        {viewMode !== 'edit' && (
          <PanelCard padding="p-0" className="overflow-hidden flex flex-col">
            <div
              className="px-3.5 py-2 border-b flex items-center justify-between text-[12px] font-medium"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              <span>Rendered Preview</span>
              <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {stats.words} words · ~{stats.readMinutes} min read
              </span>
            </div>
            <div
              className="md-preview p-5 min-h-[460px] overflow-auto text-[14px] leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />
          </PanelCard>
        )}
      </div>

      <style>{`
        .md-preview h1 { font-size: 1.65em; font-weight: 700; margin: 0 0 0.6em; line-height: 1.25; }
        .md-preview h2 { font-size: 1.3em; font-weight: 650; margin: 1.1em 0 0.5em; line-height: 1.3; }
        .md-preview h3 { font-size: 1.1em; font-weight: 600; margin: 1em 0 0.4em; }
        .md-preview p { margin: 0 0 0.8em; }
        .md-preview ul, .md-preview ol { margin: 0 0 0.8em; padding-left: 1.5em; }
        .md-preview ul { list-style-type: disc; }
        .md-preview ol { list-style-type: decimal; }
        .md-preview li { margin: 0.25em 0; }
        .md-preview blockquote { border-left: 3px solid var(--accent); margin: 0.8em 0; padding: 0.2em 0 0.2em 0.9em; color: var(--text-secondary); background: var(--bg-raised); border-radius: 0 6px 6px 0; }
        .md-preview code { font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 0.88em; background: var(--bg-raised); padding: 0.15em 0.4em; border-radius: 4px; }
        .md-preview pre { background: var(--bg-raised); border: 1px solid var(--border-hairline); padding: 12px 14px; border-radius: 8px; overflow-x: auto; margin: 0.8em 0; }
        .md-preview pre code { background: transparent; padding: 0; }
        .md-preview a { color: var(--accent); text-decoration: underline; }
        .md-preview table { width: 100%; border-collapse: collapse; margin: 0.8em 0; }
        .md-preview th, .md-preview td { border: 1px solid var(--border-hairline); padding: 6px 10px; text-align: left; }
        .md-preview th { background: var(--bg-raised); font-weight: 600; }
        .md-preview hr { border: none; border-top: 1px solid var(--border-hairline); margin: 1.2em 0; }
      `}</style>
    </div>
  );
};
