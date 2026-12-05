import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function tokenizeWords(input: string): string[] {
  const normalized = input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./]+/g, ' ')
    .trim();
  if (!normalized) return [];
  return normalized.split(/\s+/).filter(Boolean);
}

function toCamelCase(input: string): string {
  const words = tokenizeWords(input);
  return words
    .map((w, i) => {
      const lower = w.toLowerCase();
      return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

function toPascalCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

function toSnakeCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toLowerCase())
    .join('_');
}

function toKebabCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toLowerCase())
    .join('-');
}

function toConstantCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toUpperCase())
    .join('_');
}

function toTitleCase(input: string): string {
  const minor = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from', 'by', 'in', 'of']);
  const words = input.trim().split(/\s+/).filter(Boolean);
  return words
    .map((w, idx) => {
      const lower = w.toLowerCase();
      if (idx !== 0 && idx !== words.length - 1 && minor.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function toSentenceCase(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase());
}

function toUrlSlug(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const CONVERTERS = [
  { id: 'camel', label: 'camelCase', fn: toCamelCase },
  { id: 'pascal', label: 'PascalCase', fn: toPascalCase },
  { id: 'snake', label: 'snake_case', fn: toSnakeCase },
  { id: 'kebab', label: 'kebab-case', fn: toKebabCase },
  { id: 'constant', label: 'CONSTANT_CASE', fn: toConstantCase },
  { id: 'title', label: 'Title Case', fn: toTitleCase },
  { id: 'sentence', label: 'Sentence case', fn: toSentenceCase },
  { id: 'slug', label: 'URL slug', fn: toUrlSlug },
] as const;

export const CaseConverter: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
  const [input, setInput] = useState<string>(initialText ?? 'User Profile Settings & API Key');
  const [lineByLine, setLineByLine] = useState(false);

  useEffect(() => {
    if (initialText != null) setInput(initialText);
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((content) => setInput(content)).catch(() => {});
  }, [initialFile]);

  const results = useMemo(() => {
    return CONVERTERS.map((c) => {
      const value = lineByLine
        ? input
            .split(/\r?\n/)
            .map((line) => (line.trim() ? c.fn(line) : ''))
            .join('\n')
        : c.fn(input);
      return { ...c, value };
    });
  }, [input, lineByLine]);

  useEffect(() => {
    onStatusChange?.(`${input.length} chars · 8 formats`);
  }, [input.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <FieldLabel>Input Text</FieldLabel>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={lineByLine}
                onChange={(e) => setLineByLine(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Convert line-by-line</span>
            </label>
            <button
              type="button"
              onClick={() => setInput('')}
              disabled={!input}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[12px] font-medium border cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <Trash2 size={12} />
              <span>Clear</span>
            </button>
          </div>
        </div>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter variable names, headings, or phrases..."
          rows={3}
          className="w-full p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
          style={{
            backgroundColor: 'var(--bg-raised)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        />
      </PanelCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {results.map((item) => (
          <PanelCard key={item.id} padding="p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {item.label}
              </span>
              <CopyButton text={item.value} />
            </div>
            <div
              className="p-2.5 rounded-lg border font-mono-code text-[13px] whitespace-pre-wrap break-all min-h-[42px]"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: item.value ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {item.value || '—'}
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
};
