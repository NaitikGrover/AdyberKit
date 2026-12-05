import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

export type Codec = 'base64' | 'url' | 'html' | 'hex' | 'binary' | 'rot13';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtml(str: string): string {
  const doc = new DOMParser().parseFromString(str, 'text/html');
  return doc.documentElement.textContent || '';
}

function toHex(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ');
}

function fromHex(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hex string');
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

function toBinary(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' ');
}

function fromBinary(bin: string): string {
  const parts = bin.trim().split(/\s+/).filter(Boolean);
  const bytes = new Uint8Array(parts.length);
  for (let i = 0; i < parts.length; i++) {
    if (!/^[01]{1,8}$/.test(parts[i])) throw new Error(`Invalid binary byte "${parts[i]}"`);
    bytes[i] = parseInt(parts[i], 2);
  }
  return new TextDecoder().decode(bytes);
}

function rot13(str: string): string {
  return str.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export function EncodersDecodersTool({
  initialText,
  onStatusChange,
  defaultCodec = 'base64',
  defaultMode = 'encode',
}: ToolProps & { defaultCodec?: Codec; defaultMode?: 'encode' | 'decode' }) {
  const [codec, setCodec] = useState<Codec>(defaultCodec);
  const [mode, setMode] = useState<'encode' | 'decode'>(defaultMode);
  const [input, setInput] = useState(initialText || 'Hello, Adyber Tools!');

  useEffect(() => {
    if (initialText) setInput(initialText);
  }, [initialText]);

  const result = useMemo(() => {
    try {
      let out = '';
      switch (codec) {
        case 'base64':
          out = mode === 'encode' ? utf8ToBase64(input) : base64ToUtf8(input);
          break;
        case 'url':
          out = mode === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input);
          break;
        case 'html':
          out = mode === 'encode' ? encodeHtml(input) : decodeHtml(input);
          break;
        case 'hex':
          out = mode === 'encode' ? toHex(input) : fromHex(input);
          break;
        case 'binary':
          out = mode === 'encode' ? toBinary(input) : fromBinary(input);
          break;
        case 'rot13':
          out = rot13(input);
          break;
      }
      return { ok: true as const, output: out };
    } catch (e) {
      return { ok: false as const, output: '', error: e instanceof Error ? e.message : 'Conversion error' };
    }
  }, [codec, mode, input]);

  useEffect(() => {
    onStatusChange?.(result.ok ? `${codec.toUpperCase()} ${mode}d` : result.error);
  }, [result, codec, mode, onStatusChange]);

  const codecs: { id: Codec; label: string }[] = [
    { id: 'base64', label: 'Base64' },
    { id: 'url', label: 'URL' },
    { id: 'html', label: 'HTML Entities' },
    { id: 'hex', label: 'Hex' },
    { id: 'binary', label: 'Binary' },
    { id: 'rot13', label: 'ROT13' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          {codecs.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCodec(c.id)}
              className="px-2.5 py-1 rounded-md text-[12px] font-medium cursor-pointer"
              style={
                codec === c.id
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (result.ok) setInput(result.output);
              setMode((m) => (m === 'encode' ? 'decode' : 'encode'));
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <ArrowLeftRight size={14} />
            <span className="capitalize">{mode}</span>
          </button>
          <CopyButton text={result.output} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>{mode === 'encode' ? 'Plain Text Input' : 'Encoded Input'}</FieldLabel>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            className="w-full h-72 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: result.ok ? 'var(--border-hairline)' : 'var(--negative)',
              color: 'var(--text-primary)',
            }}
          />
        </PanelCard>
        <PanelCard>
          <FieldLabel>{mode === 'encode' ? 'Encoded Output' : 'Decoded Output'}</FieldLabel>
          <textarea
            readOnly
            value={result.ok ? result.output : result.error}
            spellCheck={false}
            className="w-full h-72 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: result.ok ? 'var(--text-primary)' : 'var(--negative)',
            }}
          />
        </PanelCard>
      </div>
    </div>
  );
}
