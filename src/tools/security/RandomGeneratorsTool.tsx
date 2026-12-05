import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function generateHex(bytesLen: number, upper: boolean): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytesLen));
  const hex = Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return upper ? hex.toUpperCase() : hex;
}

function generateBase64(bytesLen: number, urlSafe: boolean): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytesLen));
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  let b64 = btoa(bin);
  if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

function generatePin(digits: number, noRepeat: boolean): string {
  const arr = new Uint32Array(digits * 2);
  crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; out.length < digits && i < arr.length; i++) {
    const d = String(arr[i] % 10);
    if (noRepeat && out.endsWith(d)) continue;
    out += d;
  }
  while (out.length < digits) {
    const [r] = crypto.getRandomValues(new Uint32Array(1));
    const d = String(r % 10);
    if (noRepeat && out.endsWith(d)) continue;
    out += d;
  }
  return out;
}

export function RandomGeneratorTool({
  mode,
}: ToolProps & { mode: 'hex' | 'base64' | 'pin' }) {
  const [length, setLength] = useState(mode === 'pin' ? 6 : 32);
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [urlSafe, setUrlSafe] = useState(true);
  const [noRepeat, setNoRepeat] = useState(false);
  const [items, setItems] = useState<string[]>([]);

  const regenerate = useCallback(() => {
    const next: string[] = [];
    for (let i = 0; i < count; i++) {
      if (mode === 'hex') next.push(generateHex(length, upper));
      else if (mode === 'base64') next.push(generateBase64(length, urlSafe));
      else next.push(generatePin(length, noRepeat));
    }
    setItems(next);
  }, [mode, length, count, upper, urlSafe, noRepeat]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel>
              {mode === 'pin' ? `PIN Length: ${length} digits` : `Byte Length: ${length} bytes`}
            </FieldLabel>
            <input
              type="range"
              min={mode === 'pin' ? 4 : 8}
              max={mode === 'pin' ? 12 : 128}
              step={mode === 'pin' ? 1 : 4}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <FieldLabel>Count: {count}</FieldLabel>
            <input
              type="range"
              min={1}
              max={20}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-4 text-[12px]" style={{ color: 'var(--text-primary)' }}>
            {mode === 'hex' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
                Uppercase Hex
              </label>
            )}
            {mode === 'base64' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} />
                URL-Safe Base64 (base64url)
              </label>
            )}
            {mode === 'pin' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={noRepeat} onChange={(e) => setNoRepeat(e.target.checked)} />
                Avoid adjacent duplicate digits
              </label>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={regenerate}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <RefreshCw size={13} />
              <span>Regenerate</span>
            </button>
            <CopyButton text={items.join('\n')} label="Copy All" />
          </div>
        </div>
      </PanelCard>
      <PanelCard className="space-y-2">
        {items.map((val, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-3 p-2.5 rounded-lg border"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
          >
            <code className="font-mono text-[13px] break-all" style={{ color: 'var(--text-primary)' }}>
              {val}
            </code>
            <CopyButton text={val} label="Copy" />
          </div>
        ))}
      </PanelCard>
    </div>
  );
}
