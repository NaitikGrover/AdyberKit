import { useState } from 'react';
import { GitCompare } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

interface LoadedFile {
  name: string;
  size: number;
  sha256: string;
  bytes: Uint8Array;
  text: string | null;
}

async function readLoadedFile(file: File): Promise<LoadedFile> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  const sha256 = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const bytes = new Uint8Array(buf);
  let text: string | null = null;
  if (bytes.length <= 2 * 1024 * 1024) {
    let nonPrintable = 0;
    const sampleLen = Math.min(bytes.length, 512);
    for (let i = 0; i < sampleLen; i++) {
      const c = bytes[i];
      if (c === 0) nonPrintable += 10;
    }
    if (nonPrintable === 0) {
      text = new TextDecoder().decode(bytes);
    }
  }
  return { name: file.name, size: file.size, sha256, bytes, text };
}

export function FileCompareTool({ onStatusChange }: ToolProps) {
  const [fileA, setFileA] = useState<LoadedFile | null>(null);
  const [fileB, setFileB] = useState<LoadedFile | null>(null);

  const loadSlot = async (slot: 'A' | 'B', file: File) => {
    const loaded = await readLoadedFile(file);
    if (slot === 'A') setFileA(loaded);
    else setFileB(loaded);
    onStatusChange?.(`Loaded ${file.name} into slot ${slot}`);
  };

  let firstDiffByte = -1;
  if (fileA && fileB) {
    const minLen = Math.min(fileA.bytes.length, fileB.bytes.length);
    for (let i = 0; i < minLen; i++) {
      if (fileA.bytes[i] !== fileB.bytes[i]) {
        firstDiffByte = i;
        break;
      }
    }
    if (firstDiffByte === -1 && fileA.bytes.length !== fileB.bytes.length) {
      firstDiffByte = minLen;
    }
  }

  const identical = fileA && fileB && fileA.sha256 === fileB.sha256;

  const textDiffLines = (() => {
    if (!fileA?.text || !fileB?.text || identical) return null;
    const linesA = fileA.text.split(/\r?\n/);
    const linesB = fileB.text.split(/\r?\n/);
    const max = Math.min(Math.max(linesA.length, linesB.length), 250);
    const out: { line: number; a?: string; b?: string; same: boolean }[] = [];
    for (let i = 0; i < max; i++) {
      const a = linesA[i];
      const b = linesB[i];
      if (a !== b) out.push({ line: i + 1, a, b, same: false });
    }
    return out;
  })();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <FileDropZone
            compact
            onFiles={(f) => f[0] && void loadSlot('A', f[0])}
            title={fileA ? `File A: ${fileA.name}` : 'Drop File A'}
            subtitle={fileA ? `${formatBytes(fileA.size)} · ${fileA.sha256.slice(0, 12)}...` : 'First file to compare'}
          />
        </div>
        <div className="space-y-2">
          <FileDropZone
            compact
            onFiles={(f) => f[0] && void loadSlot('B', f[0])}
            title={fileB ? `File B: ${fileB.name}` : 'Drop File B'}
            subtitle={fileB ? `${formatBytes(fileB.size)} · ${fileB.sha256.slice(0, 12)}...` : 'Second file to compare'}
          />
        </div>
      </div>

      {fileA && fileB && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitCompare size={16} style={{ color: 'var(--accent)' }} />
              <span className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {identical ? 'Files are byte-for-byte identical' : 'Files differ'}
              </span>
            </div>
            <span className="text-[12px] font-mono" style={{ color: 'var(--text-muted)' }}>
              Size delta: {fileB.size - fileA.size >= 0 ? '+' : ''}
              {fileB.size - fileA.size} bytes
            </span>
          </div>

          {!identical && firstDiffByte >= 0 && (
            <div className="text-[12px] font-mono" style={{ color: 'var(--text-secondary)' }}>
              First differing byte offset: 0x{firstDiffByte.toString(16).toUpperCase()} ({firstDiffByte})
            </div>
          )}

          {textDiffLines && textDiffLines.length > 0 && (
            <div className="max-h-[300px] overflow-y-auto space-y-1 font-mono text-[11px]">
              {textDiffLines.map((d) => (
                <div key={d.line} className="p-2 rounded border space-y-0.5" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                  <div style={{ color: 'var(--text-muted)' }}>Line {d.line}</div>
                  {d.a !== undefined && <div style={{ color: '#ef4444' }}>- {d.a}</div>}
                  {d.b !== undefined && <div style={{ color: '#22c55e' }}>+ {d.b}</div>}
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      )}
    </div>
  );
}
