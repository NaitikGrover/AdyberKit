import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FileDropZone, PanelCard, FieldLabel, formatBytes } from '../../components/ui/ToolPrimitives';

const ALGOS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
type HashAlgo = (typeof ALGOS)[number];

function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function computeDigest(algo: HashAlgo, data: BufferSource, hmacKey?: string): Promise<string> {
  if (hmacKey && hmacKey.length > 0) {
    const keyBytes = new TextEncoder().encode(hmacKey);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'HMAC', hash: { name: algo } },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', cryptoKey, data);
    return bufToHex(sig);
  }
  const digest = await crypto.subtle.digest(algo, data);
  return bufToHex(digest);
}

export function HashGeneratorTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const [text, setText] = useState(initialText || 'adyber-tools');
  const [hmacKey, setHmacKey] = useState('');
  const [uppercase, setUppercase] = useState(false);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; buffer: ArrayBuffer } | null>(null);
  const [hashes, setHashes] = useState<Record<HashAlgo, string>>({
    'SHA-1': '',
    'SHA-256': '',
    'SHA-384': '',
    'SHA-512': '',
  });

  useEffect(() => {
    if (initialText) {
      setFileInfo(null);
      setText(initialText);
    }
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.arrayBuffer().then((buffer) => {
      setFileInfo({ name: initialFile.name, size: initialFile.size, buffer });
    }).catch(() => {});
  }, [initialFile]);

  useEffect(() => {
    let cancelled = false;
    const data: BufferSource = fileInfo ? fileInfo.buffer : new TextEncoder().encode(text);
    Promise.all(ALGOS.map(async (algo) => [algo, await computeDigest(algo, data, hmacKey)] as const))
      .then((entries) => {
        if (cancelled) return;
        const next = {} as Record<HashAlgo, string>;
        for (const [k, v] of entries) {
          next[k] = uppercase ? v.toUpperCase() : v;
        }
        setHashes(next);
        onStatusChange?.(
          fileInfo
            ? `Hashed ${fileInfo.name} (${formatBytes(fileInfo.size)})`
            : `${hmacKey ? 'HMAC' : 'Digest'} computed`
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [text, hmacKey, uppercase, fileInfo, onStatusChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel>Text Input</FieldLabel>
            {fileInfo && (
              <button
                type="button"
                onClick={() => setFileInfo(null)}
                className="text-[12px] font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                Switch back to text
              </button>
            )}
          </div>
          <textarea
            value={text}
            onChange={(e) => {
              setFileInfo(null);
              setText(e.target.value);
            }}
            spellCheck={false}
            placeholder="Enter text to hash..."
            className="w-full h-32 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
          <div>
            <FieldLabel>Optional HMAC Secret Key</FieldLabel>
            <input
              type="text"
              value={hmacKey}
              onChange={(e) => setHmacKey(e.target.value)}
              placeholder="Leave empty for standard hash"
              className="w-full h-9 px-3 rounded-lg border font-mono-code text-[12px] focus:outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        </PanelCard>

        <PanelCard className="space-y-3 flex flex-col justify-between">
          <div>
            <FieldLabel>File Checksum</FieldLabel>
            <FileDropZone
              compact
              title={fileInfo ? `${fileInfo.name} (${formatBytes(fileInfo.size)})` : 'Drop any file to compute checksums'}
              subtitle="Processed locally via Web Crypto API"
              onFiles={(files) => {
                const f = files[0];
                if (!f) return;
                f.arrayBuffer().then((buffer) => {
                  setFileInfo({ name: f.name, size: f.size, buffer });
                }).catch(() => {});
              }}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(e) => setUppercase(e.target.checked)}
              className="rounded"
            />
            Uppercase hex output
          </label>
        </PanelCard>
      </div>

      <PanelCard className="space-y-3">
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <ShieldCheck size={15} />
          <span>{hmacKey ? 'HMAC Signatures' : 'Cryptographic Digests'}</span>
        </div>
        <div className="space-y-2.5">
          {ALGOS.map((algo) => (
            <div
              key={algo}
              className="p-2.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {hmacKey ? `HMAC-${algo}` : algo}
                </div>
                <div className="font-mono-code text-[12px] break-all mt-0.5">{hashes[algo] || '...'}</div>
              </div>
              <CopyButton text={hashes[algo]} />
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
