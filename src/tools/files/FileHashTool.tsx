import { useEffect, useState } from 'react';
import { Hash } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

function crc32(bytes: Uint8Array): string {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

async function digestHex(algo: AlgorithmIdentifier, buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest(algo, buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function FileHashTool({ initialFile, onStatusChange }: ToolProps) {
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [hashes, setHashes] = useState<Record<string, string> | null>(null);
  const [expected, setExpected] = useState('');

  const compute = async (file: File) => {
    const buf = await file.arrayBuffer();
    const [sha1, sha256, sha384, sha512] = await Promise.all([
      digestHex('SHA-1', buf),
      digestHex('SHA-256', buf),
      digestHex('SHA-384', buf),
      digestHex('SHA-512', buf),
    ]);
    const crc = crc32(new Uint8Array(buf));
    setFileMeta({ name: file.name, size: file.size });
    setHashes({ CRC32: crc, 'SHA-1': sha1, 'SHA-256': sha256, 'SHA-384': sha384, 'SHA-512': sha512 });
    onStatusChange?.(`Computed hashes for ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void compute(initialFile);
  }, [initialFile]);

  const normalizedExpected = expected.trim().toLowerCase();
  const matchedAlgo = hashes
    ? Object.entries(hashes).find(([, val]) => val.toLowerCase() === normalizedExpected)?.[0] ?? null
    : null;

  return (
    <div className="space-y-4">
      <FileDropZone
        onFiles={(files) => files[0] && void compute(files[0])}
        title="Drop a file to compute cryptographic checksums"
        subtitle="SHA-1, SHA-256, SHA-384, SHA-512, and CRC32 via Web Crypto"
      />
      {hashes && fileMeta && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Hash size={16} style={{ color: 'var(--accent)' }} />
              <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {fileMeta.name} ({formatBytes(fileMeta.size)})
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {Object.entries(hashes).map(([algo, val]) => (
              <div key={algo} className="flex items-center justify-between gap-3 p-2.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>{algo}</div>
                  <div className="font-mono text-[12px] break-all" style={{ color: 'var(--text-primary)' }}>{val}</div>
                </div>
                <CopyButton text={val} label="Copy" />
              </div>
            ))}
          </div>

          <div className="pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <FieldLabel>Verify against expected checksum</FieldLabel>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={expected}
                onChange={(e) => setExpected(e.target.value)}
                placeholder="Paste expected hash..."
                className="flex-1 h-9 px-3 rounded-lg border font-mono text-[12px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
              {normalizedExpected && (
                <span
                  className="text-[12px] font-medium px-2.5 py-1 rounded-lg"
                  style={{
                    backgroundColor: matchedAlgo ? 'var(--accent-soft)' : 'rgba(239,68,68,0.12)',
                    color: matchedAlgo ? 'var(--accent)' : '#ef4444',
                  }}
                >
                  {matchedAlgo ? `Matches ${matchedAlgo}` : 'No match'}
                </span>
              )}
            </div>
          </div>
        </PanelCard>
      )}
    </div>
  );
}
