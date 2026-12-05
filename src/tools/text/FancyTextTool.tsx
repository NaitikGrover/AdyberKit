import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import {
  fancyToPlainText,
  toBoldText,
  toBubbleText,
  toCursiveText,
  toItalicText,
  toSmallCapsText,
  toStrikethroughText,
  toUpsideDownText,
} from './textUtils';

export type FancyKind =
  | 'all'
  | 'bold'
  | 'italic'
  | 'cursive'
  | 'strikethrough'
  | 'upside-down'
  | 'small-caps'
  | 'bubble'
  | 'to-plain';

export function createFancyTextTool(kind: FancyKind): React.FC<ToolProps> {
  const FancyTextTool: React.FC<ToolProps> = ({ initialText, onStatusChange }) => {
    const defaultInput =
      kind === 'to-plain'
        ? '𝐇𝐞𝐥𝐥𝐨 𝒲𝑜𝓇𝓁𝒹! 𝐓𝐡𝐢𝐬 𝐢𝐬 𝔣𝔞𝔫𝔠𝔶 𝓉𝑒𝓍𝓉 & S̶t̶r̶i̶k̶e̶.'
        : 'AdYber Tools — Local & Private';
    const [text, setText] = useState<string>(initialText ?? defaultInput);

    useEffect(() => {
      if (initialText != null) setText(initialText);
    }, [initialText]);

    const variants = useMemo(() => {
      switch (kind) {
        case 'bold':
          return [
            { name: 'Serif Bold', value: toBoldText(text, false) },
            { name: 'Sans-Serif Bold', value: toBoldText(text, true) },
          ];
        case 'italic':
          return [
            { name: 'Serif Italic', value: toItalicText(text, false) },
            { name: 'Sans-Serif Italic', value: toItalicText(text, true) },
          ];
        case 'cursive':
          return [
            { name: 'Script / Cursive', value: toCursiveText(text, false) },
            { name: 'Bold Script / Cursive', value: toCursiveText(text, true) },
          ];
        case 'strikethrough':
          return [{ name: 'Strikethrough', value: toStrikethroughText(text) }];
        case 'upside-down':
          return [{ name: 'Upside Down (Flipped)', value: toUpsideDownText(text) }];
        case 'small-caps':
          return [{ name: 'Small Caps', value: toSmallCapsText(text) }];
        case 'bubble':
          return [
            { name: 'Circled (Bubble)', value: toBubbleText(text, false) },
            { name: 'Filled Bubble', value: toBubbleText(text, true) },
          ];
        case 'to-plain':
          return [{ name: 'Plain ASCII Text', value: fancyToPlainText(text) }];
        case 'all':
        default:
          return [
            { name: 'Serif Bold', value: toBoldText(text, false) },
            { name: 'Sans-Serif Bold', value: toBoldText(text, true) },
            { name: 'Serif Italic', value: toItalicText(text, false) },
            { name: 'Sans-Serif Italic', value: toItalicText(text, true) },
            { name: 'Script / Cursive', value: toCursiveText(text, false) },
            { name: 'Bold Cursive', value: toCursiveText(text, true) },
            { name: 'Small Caps', value: toSmallCapsText(text) },
            { name: 'Bubble (Circled)', value: toBubbleText(text, false) },
            { name: 'Filled Bubble', value: toBubbleText(text, true) },
            { name: 'Strikethrough', value: toStrikethroughText(text) },
            { name: 'Upside Down', value: toUpsideDownText(text) },
          ];
      }
    }, [text]);

    useEffect(() => {
      onStatusChange?.(`${variants.length} style${variants.length > 1 ? 's' : ''}`);
    }, [variants.length, onStatusChange]);

    return (
      <div className="space-y-4">
        <PanelCard padding="p-4">
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>{kind === 'to-plain' ? 'Styled / Fancy Input' : 'Input Text'}</FieldLabel>
            <button
              type="button"
              onClick={() => setText('')}
              disabled={!text}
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
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Type text to transform..."
            className="w-full p-3 rounded-lg border bg-transparent outline-none text-[14px] resize-y"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </PanelCard>

        <div className={`grid grid-cols-1 ${variants.length > 1 ? 'md:grid-cols-2' : ''} gap-3`}>
          {variants.map((v) => (
            <PanelCard key={v.name} padding="p-4" className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  {v.name}
                </span>
                <CopyButton text={v.value} />
              </div>
              <div
                className="p-3 rounded-lg border text-[16px] break-words min-h-[52px]"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {v.value || '—'}
              </div>
            </PanelCard>
          ))}
        </div>
      </div>
    );
  };

  return FancyTextTool;
}
