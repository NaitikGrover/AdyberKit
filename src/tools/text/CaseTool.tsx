import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import {
  toCamelCase,
  toConstantCase,
  toDotCase,
  toKebabCase,
  toPascalCase,
  toPathCase,
  toSentenceCase,
  toSnakeCase,
  toTitleCase,
  toUrlSlug,
} from './textUtils';

export type CaseKind =
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'slug'
  | 'constant'
  | 'dot'
  | 'path'
  | 'lower'
  | 'upper'
  | 'title'
  | 'sentence';

interface CaseConfig {
  label: string;
  placeholder: string;
  sample: string;
  fn: (input: string) => string;
}

const CASE_CONFIGS: Record<CaseKind, CaseConfig> = {
  camel: {
    label: 'camelCase',
    placeholder: 'user_profile_settings',
    sample: 'user_profile_settings\nAPI response handler\nget-active-session',
    fn: toCamelCase,
  },
  pascal: {
    label: 'PascalCase',
    placeholder: 'user_profile_settings',
    sample: 'user_profile_settings\ncheckout_form_modal\nnavigation-drawer',
    fn: toPascalCase,
  },
  snake: {
    label: 'snake_case',
    placeholder: 'userProfileSettings',
    sample: 'userProfileSettings\nOrderConfirmationEmail\nmaxRetryCount',
    fn: toSnakeCase,
  },
  kebab: {
    label: 'kebab-case',
    placeholder: 'User Profile Settings',
    sample: 'User Profile Settings\nprimaryActionButton\nblogPostHeader',
    fn: toKebabCase,
  },
  slug: {
    label: 'URL Slug',
    placeholder: '10 Tips for Clean & Fast TypeScript!',
    sample: '10 Tips for Clean & Fast TypeScript!\nCafé & Crème Brûlée Recipe',
    fn: toUrlSlug,
  },
  constant: {
    label: 'CONSTANT_CASE',
    placeholder: 'maxRetryAttempts',
    sample: 'maxRetryAttempts\napiBaseUrl\ndefaultTimeoutMs',
    fn: toConstantCase,
  },
  dot: {
    label: 'dot.case',
    placeholder: 'userProfileSettings',
    sample: 'userProfileSettings\nappConfigTheme\ndatabaseConnectionPool',
    fn: toDotCase,
  },
  path: {
    label: 'path/case',
    placeholder: 'userProfileSettings',
    sample: 'userProfileSettings\ncomponentsUiButton\nutilsDateFormatter',
    fn: toPathCase,
  },
  lower: {
    label: 'lowercase',
    placeholder: 'Enter text to convert to lowercase...',
    sample: 'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG.',
    fn: (s) => s.toLowerCase(),
  },
  upper: {
    label: 'UPPERCASE',
    placeholder: 'Enter text to convert to uppercase...',
    sample: 'The quick brown fox jumps over the lazy dog.',
    fn: (s) => s.toUpperCase(),
  },
  title: {
    label: 'Title Case',
    placeholder: 'Enter headings or titles...',
    sample: 'the art of clean code and pragmatic software design',
    fn: toTitleCase,
  },
  sentence: {
    label: 'Sentence case',
    placeholder: 'Enter sentences to normalize...',
    sample: 'HELLO WORLD. THIS IS A TEST SENTENCE! another one here?',
    fn: toSentenceCase,
  },
};

export function createCaseTool(kind: CaseKind): React.FC<ToolProps> {
  const cfg = CASE_CONFIGS[kind];

  const SingleCaseTool: React.FC<ToolProps> = ({ initialFile, initialText, onStatusChange }) => {
    const [input, setInput] = useState<string>(initialText ?? cfg.sample);
    const [lineByLine, setLineByLine] = useState<boolean>(true);

    useEffect(() => {
      if (initialText != null) setInput(initialText);
    }, [initialText]);

    useEffect(() => {
      if (!initialFile) return;
      initialFile.text().then((c) => setInput(c)).catch(() => {});
    }, [initialFile]);

    const output = useMemo(() => {
      if (!input) return '';
      if (lineByLine) {
        return input
          .split(/\r?\n/)
          .map((line) => (line.trim() ? cfg.fn(line) : ''))
          .join('\n');
      }
      return cfg.fn(input);
    }, [input, lineByLine]);

    useEffect(() => {
      onStatusChange?.(`${cfg.label} · ${output.length} chars`);
    }, [output.length, onStatusChange]);

    const handleDownload = () => {
      const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}-case.txt`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-4">
        <PanelCard padding="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={lineByLine}
                onChange={(e) => setLineByLine(e.target.checked)}
                className="rounded accent-[var(--accent)]"
              />
              <span>Convert line-by-line</span>
            </label>
            <div className="flex items-center gap-2">
              <CopyButton text={output} />
              <DownloadButton onClick={handleDownload} disabled={!output} label="Download" />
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
            <FieldLabel>Input Text</FieldLabel>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={cfg.placeholder}
              className="w-full min-h-[260px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </PanelCard>

          <PanelCard padding="p-4">
            <FieldLabel>{cfg.label} Output</FieldLabel>
            <textarea
              readOnly
              value={output}
              placeholder="Converted output appears here..."
              className="w-full min-h-[260px] p-3 rounded-lg border bg-transparent outline-none font-mono-code text-[13px] resize-y"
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

  return SingleCaseTool;
}
