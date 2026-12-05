import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function decodeBase32(input: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = alphabet.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function computeTotp(secretBase32: string, stepSeconds = 30): Promise<string> {
  const keyBytes = decodeBase32(secretBase32);
  if (keyBytes.length === 0) throw new Error('Enter a valid Base32 secret');
  const counter = Math.floor(Date.now() / 1000 / stepSeconds);
  const msg = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    msg[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes as unknown as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg as unknown as BufferSource));
  const offset = sig[sig.length - 1] & 0x0f;
  const code =
    (((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff)) %
    1_000_000;
  return String(code).padStart(6, '0');
}

export function TotpGeneratorTool({ initialText }: ToolProps) {
  const [secret, setSecret] = useState(initialText || 'JBSWY3DPEHPK3PXP');
  const [code, setCode] = useState('------');
  const [remaining, setRemaining] = useState(30);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const tick = async () => {
      const nowSec = Math.floor(Date.now() / 1000);
      setRemaining(30 - (nowSec % 30));
      try {
        const next = await computeTotp(secret);
        if (active) {
          setCode(next);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setCode('------');
          setError(err instanceof Error ? err.message : 'Invalid Base32 secret');
        }
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [secret]);

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - remaining / 30);

  return (
    <PanelCard className="space-y-5">
      <div>
        <FieldLabel>Base32 Secret Key</FieldLabel>
        <input
          type="text"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="e.g. JBSWY3DPEHPK3PXP"
          className="w-full h-10 px-3 rounded-lg border font-mono-code text-[14px] uppercase"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </div>

      <div
        className="p-6 rounded-xl border flex flex-wrap items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex items-center gap-4">
          <svg width="60" height="60" viewBox="0 0 60 60" className="shrink-0">
            <circle cx="30" cy="30" r={radius} fill="none" stroke="var(--border-strong)" strokeWidth="4" />
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              stroke={remaining <= 5 ? 'var(--warning)' : 'var(--accent)'}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 30 30)"
            />
            <text x="30" y="34" textAnchor="middle" fontSize="13" fill="var(--text-primary)" className="font-mono-code tabular-nums">
              {remaining}s
            </text>
          </svg>
          <div>
            <div className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
              <ShieldCheck size={14} />
              <span>6-Digit TOTP (HMAC-SHA1 · 30s)</span>
            </div>
            <div className="font-mono-code text-4xl font-bold tracking-widest tabular-nums mt-1" style={{ color: error ? 'var(--text-muted)' : 'var(--text-primary)' }}>
              {code.slice(0, 3)} {code.slice(3)}
            </div>
            {error && <p className="text-[12px] mt-1" style={{ color: 'var(--negative)' }}>{error}</p>}
          </div>
        </div>

        <CopyButton text={error ? '' : code} label="Copy Code" />
      </div>
    </PanelCard>
  );
}
