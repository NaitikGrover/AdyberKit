import { useEffect, useState } from 'react';
import { FileSearch } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

interface FileInspection {
  name: string;
  size: number;
  type: string;
  lastModified: number;
  sha256: string;
  hexLines: { offset: string; hex: string; ascii: string }[];
  totalBytesShown: number;
}

async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function buildHexDump(bytes: Uint8Array): { offset: string; hex: string; ascii: string }[] {
  const lines: { offset: string; hex: string; ascii: string }[] = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const slice = bytes.slice(i, i + 16);
    const offset = i.toString(16).padStart(8, '0');
    const hexParts: string[] = [];
    let ascii = '';
    for (let j = 0; j < 16; j++) {
      if (j < slice.length) {
        const b = slice[j];
        hexParts.push(b.toString(16).padStart(2, '0'));
        ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : '.';
      } else {
        hexParts.push('  ');
      }
    }
    const hex = `${hexParts.slice(0, 8).join(' ')}  ${hexParts.slice(8).join(' ')}`;
    lines.push({ offset, hex, ascii });
  }
  return lines;
}

export function FileInspectorTool({ initialFile, onStatusChange }: ToolProps) {
  const [info, setInfo] = useState<FileInspection | null>(null);
  const [loading, setLoading] = useState(false);

  const inspectFile = async (file: File) => {
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const sha256 = await computeSha256(buffer);
      const previewSlice = new Uint8Array(buffer.slice(0, 512));
      const hexLines = buildHexDump(previewSlice);
      setInfo({
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        lastModified: file.lastModified,
        sha256,
        hexLines,
        totalBytesShown: previewSlice.length,
      });
      onStatusChange?.(`Inspected ${file.name}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialFile) void inspectFile(initialFile);
  }, [initialFile]);

  return (
    <div className="space-y-4">
      <FileDropZone
        onFiles={(files) => {
          if (files[0]) void inspectFile(files[0]);
        }}
        title="Drop any file to inspect metadata, SHA-256 & hex dump"
        subtitle="Reads locally via File API & Web Crypto — nothing is uploaded"
        compact={Boolean(info)}
      />

      {loading && (
        <PanelCard>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Computing SHA-256 checksum and reading header bytes...
          </p>
        </PanelCard>
      )}

      {info && !loading && (
        <div className="space-y-4">
          <PanelCard className="space-y-3">
            <div className="flex items-center gap-2">
              <FileSearch size={16} style={{ color: 'var(--accent)' }} />
              <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                File Metadata
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Name</div>
                <div className="text-[13px] font-medium truncate mt-0.5">{info.name}</div>
              </div>
              <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Size</div>
                <div className="text-[13px] font-medium tabular-nums mt-0.5">
                  {formatBytes(info.size)} ({info.size.toLocaleString()} B)
                </div>
              </div>
              <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>MIME Type</div>
                <div className="text-[13px] font-mono-code truncate mt-0.5">{info.type}</div>
              </div>
              <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Last Modified</div>
                <div className="text-[13px] tabular-nums mt-0.5">
                  {new Date(info.lastModified).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="rounded-lg p-3 border flex flex-wrap items-center justify-between gap-2" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>SHA-256 Checksum</div>
                <div className="text-[12px] font-mono-code break-all mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {info.sha256}
                </div>
              </div>
              <CopyButton text={info.sha256} label="Copy SHA-256" />
            </div>
          </PanelCard>

          <PanelCard className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Hex &amp; ASCII Dump (first {info.totalBytesShown} bytes)
              </h3>
            </div>
            <div
              className="rounded-lg border p-3 overflow-x-auto font-mono-code text-[12px] leading-relaxed"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              {info.hexLines.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Empty file (0 bytes)</span>
              ) : (
                info.hexLines.map((line) => (
                  <div key={line.offset} className="whitespace-pre flex gap-4">
                    <span style={{ color: 'var(--text-muted)' }}>{line.offset}</span>
                    <span style={{ color: 'var(--text-primary)' }}>{line.hex}</span>
                    <span style={{ color: 'var(--accent)' }}>|{line.ascii}|</span>
                  </div>
                ))
              )}
            </div>
          </PanelCard>
        </div>
      )}
    </div>
  );
}
