import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

export type IdKind = 'uuid-v4' | 'nanoid';
const NANO_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';

function generateNanoId(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += NANO_ALPHABET[bytes[i] & 63];
  }
  return id;
}

export function UuidGeneratorTool({
  onStatusChange,
  defaultKind = 'uuid-v4',
}: ToolProps & { defaultKind?: IdKind }) {
  const [kind, setKind] = useState<IdKind>(defaultKind);
  const [count, setCount] = useState(10);
  const [nanoLength, setNanoLength] = useState(21);
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [tick, setTick] = useState(0);

  const ids = useMemo(() => {
    void tick;
    const safeCount = Math.max(1, Math.min(100, count));
    return Array.from({ length: safeCount }, () => {
      if (kind === 'uuid-v4') {
        let u: string = crypto.randomUUID();
        if (noHyphens) u = u.replace(/-/g, '');
        if (uppercase) u = u.toUpperCase();
        return u;
      }
      return generateNanoId(Math.max(4, Math.min(64, nanoLength)));
    });
  }, [kind, count, nanoLength, uppercase, noHyphens, tick]);

  useEffect(() => {
    onStatusChange?.(`Generated ${ids.length} ${kind === 'uuid-v4' ? 'UUID v4' : 'NanoID'} values`);
  }, [ids.length, kind, onStatusChange]);

  const allText = ids.join('\n');

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <FieldLabel>ID Format</FieldLabel>
            <div className="flex items-center p-0.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              {[
                { id: 'uuid-v4' as const, label: 'UUID v4' },
                { id: 'nanoid' as const, label: 'NanoID' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setKind(item.id)}
                  className="px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer"
                  style={
                    kind === item.id
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <FieldLabel>Quantity (1-100)</FieldLabel>
            <input
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
              className="w-24 h-8 px-2.5 rounded-lg border text-[12px] tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>

          {kind === 'nanoid' ? (
            <div>
              <FieldLabel>Length (4-64)</FieldLabel>
              <input
                type="number"
                min={4}
                max={64}
                value={nanoLength}
                onChange={(e) => setNanoLength(Math.max(4, Math.min(64, Number(e.target.value) || 21)))}
                className="w-24 h-8 px-2.5 rounded-lg border text-[12px] tabular-nums focus:outline-none"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
          ) : (
            <div className="flex items-center gap-4 h-8">
              <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
                Uppercase
              </label>
              <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={noHyphens} onChange={(e) => setNoHyphens(e.target.checked)} />
                No hyphens
              </label>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <RefreshCw size={13} /> Regenerate
          </button>
          <CopyButton text={allText} label="Copy All" />
        </div>
      </PanelCard>

      <PanelCard className="space-y-1.5 max-h-96 overflow-auto">
        {ids.map((id, idx) => (
          <div
            key={`${id}-${idx}`}
            className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
          >
            <span className="font-mono-code text-[12px] select-all">{id}</span>
            <CopyButton text={id} label="Copy" />
          </div>
        ))}
      </PanelCard>
    </div>
  );
}
