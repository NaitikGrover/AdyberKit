import { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function TextEncryptorTool({
  initialText,
  defaultMode = 'encrypt',
}: ToolProps & { defaultMode?: 'encrypt' | 'decrypt' }) {
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(defaultMode);
  const [input, setInput] = useState(initialText || 'Confidential notes or API secret');
  const [password, setPassword] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleRun = async () => {
    setError(null);
    if (!password) {
      setError('Enter a passphrase first.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveKey(password, salt);
        const cipherBuf = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv: iv as unknown as BufferSource },
          key,
          new TextEncoder().encode(input)
        );
        const combined = new Uint8Array(16 + 12 + cipherBuf.byteLength);
        combined.set(salt, 0);
        combined.set(iv, 16);
        combined.set(new Uint8Array(cipherBuf), 28);
        setOutput(toBase64(combined));
      } else {
        const combined = fromBase64(input);
        if (combined.length < 29) throw new Error('Invalid ciphertext payload.');
        const salt = combined.slice(0, 16);
        const iv = combined.slice(16, 28);
        const data = combined.slice(28);
        const key = await deriveKey(password, salt);
        const plainBuf = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: iv as unknown as BufferSource },
          key,
          data as unknown as BufferSource
        );
        setOutput(new TextDecoder().decode(plainBuf));
      }
    } catch (err) {
      setError(err instanceof Error && mode === 'encrypt' ? err.message : 'Decryption failed — check password or ciphertext.');
      setOutput('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5">
        {(['encrypt', 'decrypt'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer"
            style={
              mode === m
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {m === 'encrypt' ? <Lock size={13} /> : <Unlock size={13} />}
            <span>{m}</span>
          </button>
        ))}
      </div>

      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>{mode === 'encrypt' ? 'Plaintext' : 'Encrypted Base64 Payload'}</FieldLabel>
          <textarea
            rows={5}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full p-3 rounded-lg border font-mono-code text-[13px] outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <FieldLabel>Passphrase (PBKDF2 100k + AES-256-GCM)</FieldLabel>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter strong passphrase"
              className="w-full h-9 px-3 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={busy}
            className="h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {busy ? 'Working...' : mode === 'encrypt' ? 'Encrypt Text' : 'Decrypt Text'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--negative-soft)', borderColor: 'var(--negative)', color: 'var(--negative)' }}>
            {error}
          </div>
        )}

        {output && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <FieldLabel>{mode === 'encrypt' ? 'Encrypted Output (Base64)' : 'Decrypted Plaintext'}</FieldLabel>
              <CopyButton text={output} />
            </div>
            <pre
              className="p-3 rounded-lg border font-mono-code text-[12px] break-all whitespace-pre-wrap"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {output}
            </pre>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
