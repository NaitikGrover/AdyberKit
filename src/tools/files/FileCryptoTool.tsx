import { useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

const MAGIC = new TextEncoder().encode('ADYF1');

async function deriveFileKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function FileCryptoTool({
  initialFile,
  onStatusChange,
  mode,
}: ToolProps & { mode: 'encrypt' | 'decrypt' }) {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outputBlob, setOutputBlob] = useState<{ blob: Blob; name: string } | null>(null);

  useEffect(() => {
    if (initialFile) setFile(initialFile);
  }, [initialFile]);

  const run = async () => {
    if (!file) return;
    if (!password) {
      setError('Enter a password first.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      if (mode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveFileKey(password, salt);
        const cipher = new Uint8Array(
          await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as unknown as BufferSource }, key, buf as unknown as BufferSource)
        );
        const out = new Uint8Array(MAGIC.length + 16 + 12 + cipher.length);
        out.set(MAGIC, 0);
        out.set(salt, MAGIC.length);
        out.set(iv, MAGIC.length + 16);
        out.set(cipher, MAGIC.length + 28);
        const blob = new Blob([out], { type: 'application/octet-stream' });
        const outName = `${file.name}.enc`;
        setOutputBlob({ blob, name: outName });
        onStatusChange?.(`Encrypted ${file.name} (${formatBytes(blob.size)})`);
      } else {
        const hasMagic = MAGIC.every((b, idx) => buf[idx] === b);
        const offset = hasMagic ? MAGIC.length : 0;
        if (buf.length < offset + 29) throw new Error('Invalid encrypted file.');
        const salt = buf.slice(offset, offset + 16);
        const iv = buf.slice(offset + 16, offset + 28);
        const cipher = buf.slice(offset + 28);
        const key = await deriveFileKey(password, salt);
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: iv as unknown as BufferSource },
          key,
          cipher as unknown as BufferSource
        );
        const blob = new Blob([plain], { type: 'application/octet-stream' });
        const outName = file.name.endsWith('.enc') ? file.name.slice(0, -4) : `decrypted-${file.name}`;
        setOutputBlob({ blob, name: outName });
        onStatusChange?.(`Decrypted ${outName} (${formatBytes(blob.size)})`);
      }
    } catch (err) {
      setError(err instanceof Error && mode === 'encrypt' ? err.message : 'Decryption failed — check password or file.');
      setOutputBlob(null);
    } finally {
      setBusy(false);
    }
  };

  const downloadOutput = () => {
    if (!outputBlob) return;
    const url = URL.createObjectURL(outputBlob.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = outputBlob.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        onFiles={(files) => {
          if (files[0]) {
            setFile(files[0]);
            setOutputBlob(null);
            setError(null);
          }
        }}
        title={file ? `${file.name} (${formatBytes(file.size)})` : mode === 'encrypt' ? 'Drop a file to encrypt' : 'Drop an .enc file to decrypt'}
        subtitle="AES-256-GCM + PBKDF2 (100,000 iterations) in your browser"
      />
      <PanelCard className="space-y-3">
        <FieldLabel>{mode === 'encrypt' ? 'Encryption Password' : 'Decryption Password'}</FieldLabel>
        <div className="flex flex-wrap gap-2">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter strong password..."
            className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            onClick={() => void run()}
            disabled={!file || busy}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {mode === 'encrypt' ? <Lock size={14} /> : <Unlock size={14} />}
            <span>{busy ? 'Working...' : mode === 'encrypt' ? 'Encrypt File' : 'Decrypt File'}</span>
          </button>
          {outputBlob && <DownloadButton onClick={downloadOutput} label={`Download ${outputBlob.name}`} />}
        </div>
        {error && <p className="text-[12px] text-[#ef4444]">{error}</p>}
      </PanelCard>
    </div>
  );
}
