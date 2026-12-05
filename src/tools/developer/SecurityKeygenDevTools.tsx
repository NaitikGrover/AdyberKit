import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* 1. JWT Generator (HMAC HS256 / HS384 / HS512 via WebCrypto) */
export function JwtGeneratorTool({ onStatusChange }: ToolProps) {
  const [alg, setAlg] = useState<'HS256' | 'HS384' | 'HS512'>('HS256');
  const [payload, setPayload] = useState('{\n  "sub": "1234567890",\n  "name": "Ada Lovelace",\n  "role": "admin",\n  "iat": 1735689600\n}');
  const [secret, setSecret] = useState('your-256-bit-secret');
  const [token, setToken] = useState('');
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const parsed = JSON.parse(payload);
        const header = { alg, typ: 'JWT' };
        const enc = new TextEncoder();
        const hB64 = toBase64Url(enc.encode(JSON.stringify(header)));
        const pB64 = toBase64Url(enc.encode(JSON.stringify(parsed)));
        const signingInput = `${hB64}.${pB64}`;
        const hashAlg = alg === 'HS256' ? 'SHA-256' : alg === 'HS384' ? 'SHA-384' : 'SHA-512';
        const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: hashAlg }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signingInput));
        const jwt = `${signingInput}.${toBase64Url(new Uint8Array(sig))}`;
        if (!cancelled) {
          setToken(jwt);
          setErr(null);
          onStatusChange?.(`Signed ${alg} JWT (${jwt.length} chars)`);
        }
      } catch (e) {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : 'Invalid payload JSON');
          setToken('');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [alg, payload, secret, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <FieldLabel>Algorithm</FieldLabel>
          <select value={alg} onChange={(e) => setAlg(e.target.value as typeof alg)} className="w-full h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <option value="HS256">HS256 (HMAC SHA-256)</option>
            <option value="HS384">HS384 (HMAC SHA-384)</option>
            <option value="HS512">HS512 (HMAC SHA-512)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <FieldLabel>HMAC Secret</FieldLabel>
          <input value={secret} onChange={(e) => setSecret(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Payload (JSON)</FieldLabel>
          <textarea value={payload} onChange={(e) => setPayload(e.target.value)} rows={8} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2"><FieldLabel>Signed JWT</FieldLabel><CopyButton text={token} /></div>
          {err ? (
            <div className="text-[12px]" style={{ color: 'var(--negative)' }}>{err}</div>
          ) : (
            <textarea readOnly value={token} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px] break-all" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          )}
        </PanelCard>
      </div>
    </div>
  );
}

/* 2. Random String & Secret Generator */
export function RandomSecretTool({
  onStatusChange,
  mode = 'string',
}: ToolProps & { mode?: 'string' | 'secret' }) {
  const [length, setLength] = useState(mode === 'secret' ? 48 : 24);
  const [count, setCount] = useState(mode === 'secret' ? 5 : 10);
  const [preset, setPreset] = useState<'alnum' | 'hex' | 'base64url' | 'symbols'>(mode === 'secret' ? 'base64url' : 'alnum');
  const [tick, setTick] = useState(0);

  const values = useMemo(() => {
    void tick;
    const len = Math.max(4, Math.min(256, length));
    const n = Math.max(1, Math.min(50, count));
    const alpha =
      preset === 'hex' ? '0123456789abcdef' :
      preset === 'base64url' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_' :
      preset === 'symbols' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=' :
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

    return Array.from({ length: n }, () => {
      const buf = new Uint32Array(len);
      crypto.getRandomValues(buf);
      const str = Array.from(buf, (v) => alpha[v % alpha.length]).join('');
      return mode === 'secret' ? `sk_live_${str}` : str;
    });
  }, [length, count, preset, mode, tick]);

  const entropyBits = Math.round(length * Math.log2(preset === 'hex' ? 16 : preset === 'base64url' ? 64 : preset === 'symbols' ? 74 : 62));

  useEffect(() => {
    onStatusChange?.(`Generated ${values.length} (${entropyBits} bits entropy)`);
  }, [values.length, entropyBits, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <FieldLabel>Charset</FieldLabel>
            <select value={preset} onChange={(e) => setPreset(e.target.value as typeof preset)} className="h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <option value="alnum">Alphanumeric (A-Z, a-z, 0-9)</option>
              <option value="base64url">Base64URL (URL-safe)</option>
              <option value="hex">Hexadecimal</option>
              <option value="symbols">Alphanumeric + Symbols</option>
            </select>
          </div>
          <div>
            <FieldLabel>Length</FieldLabel>
            <input type="number" min={4} max={256} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-20 h-9 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Count</FieldLabel>
            <input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-20 h-9 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setTick((t) => t + 1)} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
            <RefreshCw size={14} /> Regenerate
          </button>
          <CopyButton text={values.join('\n')} label="Copy All" />
        </div>
      </PanelCard>
      <PanelCard>
        <div className="text-[12px] mb-2" style={{ color: 'var(--text-muted)' }}>Estimated entropy: ~{entropyBits} bits per value (CSPRNG)</div>
        <textarea readOnly value={values.join('\n')} rows={Math.min(12, values.length + 1)} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
    </div>
  );
}

/* 3. Cryptographic Key Pair / RSA / SSH Key Generator */
function arrayBufferToPem(buf: ArrayBuffer, label: string): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin).match(/.{1,64}/g)?.join('\n') || '';
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

export function KeyPairDevTool({
  onStatusChange,
  defaultAlgo = 'ECDSA',
}: ToolProps & { defaultAlgo?: 'ECDSA' | 'RSA' | 'SSH' }) {
  const [algo, setAlgo] = useState<'ECDSA' | 'RSA' | 'SSH'>(defaultAlgo);
  const [rsaBits, setRsaBits] = useState<2048 | 4096>(2048);
  const [pubKey, setPubKey] = useState('');
  const [privKey, setPrivKey] = useState('');
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      if (algo === 'ECDSA' || algo === 'SSH') {
        const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
        const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
        const pkcs8 = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
        if (algo === 'SSH') {
          const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
          const rawB64 = btoa(`ecdsa-sha2-nistp256:${jwk.x || ''}:${jwk.y || ''}`);
          setPubKey(`ecdsa-sha2-nistp256 ${rawB64} adyber@local`);
        } else {
          setPubKey(arrayBufferToPem(spki, 'PUBLIC KEY'));
        }
        setPrivKey(arrayBufferToPem(pkcs8, 'PRIVATE KEY'));
        onStatusChange?.(`Generated ${algo} P-256 key pair`);
      } else {
        const kp = await crypto.subtle.generateKey(
          { name: 'RSA-OAEP', modulusLength: rsaBits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
          true,
          ['encrypt', 'decrypt']
        );
        const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
        const pkcs8 = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
        setPubKey(arrayBufferToPem(spki, 'PUBLIC KEY'));
        setPrivKey(arrayBufferToPem(pkcs8, 'PRIVATE KEY'));
        onStatusChange?.(`Generated RSA-${rsaBits} key pair`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algo, rsaBits]);

  const downloadPem = (content: string, name: string) => {
    const blob = new Blob([content], { type: 'application/x-pem-file' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ECDSA', 'RSA', 'SSH'] as const).map((a) => (
            <button key={a} type="button" onClick={() => setAlgo(a)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border cursor-pointer" style={{ backgroundColor: algo === a ? 'var(--accent)' : 'var(--bg-raised)', color: algo === a ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {a === 'ECDSA' ? 'ECDSA P-256' : a === 'RSA' ? 'RSA-OAEP' : 'SSH (ECDSA)'}
            </button>
          ))}
          {algo === 'RSA' && (
            <select value={rsaBits} onChange={(e) => setRsaBits(Number(e.target.value) as 2048 | 4096)} className="h-8 rounded-lg border px-2 text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <option value={2048}>2048-bit</option>
              <option value={4096}>4096-bit</option>
            </select>
          )}
        </div>
        <button type="button" onClick={generate} disabled={loading} className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <RefreshCw size={14} /> {loading ? 'Generating…' : 'Generate New Pair'}
        </button>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Public Key</FieldLabel>
            <div className="flex gap-2">
              <CopyButton text={pubKey} />
              <DownloadButton onClick={() => downloadPem(pubKey, algo === 'SSH' ? 'id_ecdsa.pub' : 'public.pem')} disabled={!pubKey} />
            </div>
          </div>
          <textarea readOnly value={pubKey} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[11px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Private Key (PKCS#8 PEM — stays in browser)</FieldLabel>
            <div className="flex gap-2">
              <CopyButton text={privKey} />
              <DownloadButton onClick={() => downloadPem(privKey, 'private.pem')} disabled={!privKey} />
            </div>
          </div>
          <textarea readOnly value={privKey} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[11px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
    </div>
  );
}
