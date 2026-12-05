import { useMemo, useState } from 'react';
import { EyeOff } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

interface RedactRule {
  id: string;
  label: string;
  regex: RegExp;
  replacement: string;
}

const BUILTIN_RULES: RedactRule[] = [
  { id: 'email', label: 'Emails', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, replacement: '[REDACTED_EMAIL]' },
  { id: 'phone', label: 'Phone Numbers', regex: /(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, replacement: '[REDACTED_PHONE]' },
  { id: 'ssn', label: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: '[REDACTED_SSN]' },
  { id: 'card', label: 'Credit Cards', regex: /\b(?:\d[ -]*?){13,19}\b/g, replacement: '[REDACTED_CARD]' },
  { id: 'apikey', label: 'API Keys / Tokens', regex: /\b(sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g, replacement: '[REDACTED_KEY]' },
];

export function TextRedactorTool({ initialText }: ToolProps) {
  const [source, setSource] = useState(
    initialText ||
      'Contact jane.doe@example.com or +1 (555) 234-5678.\nSSN: 123-45-6789\nToken: sk-test1234567890abcdef1234'
  );
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    email: true,
    phone: true,
    ssn: true,
    card: true,
    apikey: true,
  });
  const [customPattern, setCustomPattern] = useState('');

  const { redacted, count } = useMemo(() => {
    let text = source;
    let total = 0;
    for (const rule of BUILTIN_RULES) {
      if (!enabled[rule.id]) continue;
      text = text.replace(rule.regex, () => {
        total++;
        return rule.replacement;
      });
    }
    if (customPattern.trim()) {
      try {
        const re = new RegExp(customPattern, 'g');
        text = text.replace(re, () => {
          total++;
          return '[REDACTED]';
        });
      } catch {
        // Ignore invalid partial regex
      }
    }
    return { redacted: text, count: total };
  }, [source, enabled, customPattern]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <div className="flex flex-wrap gap-3 text-[13px]">
          {BUILTIN_RULES.map((r) => (
            <label key={r.id} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(enabled[r.id])}
                onChange={(e) => setEnabled((prev) => ({ ...prev, [r.id]: e.target.checked }))}
              />
              <span>{r.label}</span>
            </label>
          ))}
        </div>
        <div>
          <FieldLabel>Custom Regex Pattern (Optional)</FieldLabel>
          <input
            type="text"
            value={customPattern}
            onChange={(e) => setCustomPattern(e.target.value)}
            placeholder="e.g. secret_[a-z0-9]+"
            className="w-full h-9 px-3 rounded-lg border font-mono-code text-[12px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="space-y-2">
          <FieldLabel>Input Text</FieldLabel>
          <textarea
            rows={10}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full p-3 rounded-lg border font-mono-code text-[12px] outline-none resize-y"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>

        <PanelCard className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              <EyeOff size={14} />
              <span>Redacted Output ({count} matches masked)</span>
            </div>
            <CopyButton text={redacted} />
          </div>
          <textarea
            rows={10}
            readOnly
            value={redacted}
            className="w-full p-3 rounded-lg border font-mono-code text-[12px] outline-none resize-y"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>
    </div>
  );
}
