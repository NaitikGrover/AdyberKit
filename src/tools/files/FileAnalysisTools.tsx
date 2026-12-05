import { useEffect, useMemo, useRef, useState } from 'react';
import { FolderOpen, Layers, Search, ShieldCheck } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

interface MagicSignature {
  label: string;
  mime: string;
  ext: string;
  match: (b: Uint8Array) => boolean;
}

const SIGNATURES: MagicSignature[] = [
  { label: 'PNG Image', mime: 'image/png', ext: 'png', match: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { label: 'JPEG Image', mime: 'image/jpeg', ext: 'jpg', match: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { label: 'GIF Image', mime: 'image/gif', ext: 'gif', match: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 },
  { label: 'WebP Image', mime: 'image/webp', ext: 'webp', match: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 },
  { label: 'PDF Document', mime: 'application/pdf', ext: 'pdf', match: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
  { label: 'ZIP / Office Archive', mime: 'application/zip', ext: 'zip', match: (b) => b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05 || b[2] === 0x07) },
  { label: 'GZIP Archive', mime: 'application/gzip', ext: 'gz', match: (b) => b[0] === 0x1f && b[1] === 0x8b },
  { label: 'MP3 Audio (ID3)', mime: 'audio/mpeg', ext: 'mp3', match: (b) => (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  { label: 'WAV Audio', mime: 'audio/wav', ext: 'wav', match: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x41 && b[10] === 0x56 && b[11] === 0x45 },
  { label: 'OGG Media', mime: 'audio/ogg', ext: 'ogg', match: (b) => b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53 },
  { label: 'FLAC Audio', mime: 'audio/flac', ext: 'flac', match: (b) => b[0] === 0x66 && b[1] === 0x4c && b[2] === 0x61 && b[3] === 0x43 },
  { label: 'MP4 / M4A Media', mime: 'video/mp4', ext: 'mp4', match: (b) => b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 },
  { label: 'WebM / Matroska', mime: 'video/webm', ext: 'webm', match: (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 },
  { label: 'WebAssembly', mime: 'application/wasm', ext: 'wasm', match: (b) => b[0] === 0x00 && b[1] === 0x61 && b[2] === 0x73 && b[3] === 0x6d },
  { label: 'SQLite Database', mime: 'application/x-sqlite3', ext: 'sqlite', match: (b) => b[0] === 0x53 && b[1] === 0x51 && b[2] === 0x4c && b[3] === 0x69 },
];

function isMostlyText(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return true;
  let printable = 0;
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c <= 126) || c >= 0xc2) printable++;
  }
  return printable / bytes.length > 0.9;
}

export function FileTypeDetectorTool({ initialFile, onStatusChange }: ToolProps) {
  const [result, setResult] = useState<{
    name: string;
    size: number;
    declaredMime: string;
    detectedLabel: string;
    detectedMime: string;
    detectedExt: string;
    magicHex: string;
    extensionMatch: boolean | null;
  } | null>(null);

  const inspect = async (file: File) => {
    const slice = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    const sig = SIGNATURES.find((s) => slice.length >= 12 && s.match(slice));
    const textLike = !sig && isMostlyText(slice);
    const detectedLabel = sig ? sig.label : textLike ? 'Plain Text / UTF-8' : 'Unknown Binary';
    const detectedMime = sig ? sig.mime : textLike ? 'text/plain' : 'application/octet-stream';
    const detectedExt = sig ? sig.ext : textLike ? 'txt' : 'bin';
    const fileExt = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : '';
    const extensionMatch = sig ? fileExt === sig.ext || (sig.ext === 'jpg' && fileExt === 'jpeg') : null;
    const magicHex = Array.from(slice.slice(0, 16))
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');

    setResult({
      name: file.name,
      size: file.size,
      declaredMime: file.type || '(none)',
      detectedLabel,
      detectedMime,
      detectedExt,
      magicHex,
      extensionMatch,
    });
    onStatusChange?.(`Detected ${detectedLabel} for ${file.name}`);
  };

  useEffect(() => {
    if (initialFile) void inspect(initialFile);
  }, [initialFile]);

  return (
    <div className="space-y-4">
      <FileDropZone
        onFiles={(files) => files[0] && void inspect(files[0])}
        title="Drop any file to detect its true format"
        subtitle="Inspects magic bytes & binary signatures locally"
      />
      {result && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Search size={16} style={{ color: 'var(--accent)' }} />
              <span className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {result.detectedLabel}
              </span>
            </div>
            {result.extensionMatch !== null && (
              <span
                className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: result.extensionMatch ? 'var(--accent-soft)' : 'rgba(239,68,68,0.12)',
                  color: result.extensionMatch ? 'var(--accent)' : '#ef4444',
                }}
              >
                {result.extensionMatch ? 'Extension matches signature' : 'Extension mismatch'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
            <div>
              <div style={{ color: 'var(--text-muted)' }}>File Name</div>
              <div className="font-mono truncate" style={{ color: 'var(--text-primary)' }}>{result.name}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Detected MIME</div>
              <div className="font-mono" style={{ color: 'var(--text-primary)' }}>{result.detectedMime}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Declared MIME</div>
              <div className="font-mono" style={{ color: 'var(--text-primary)' }}>{result.declaredMime}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Size</div>
              <div className="font-mono" style={{ color: 'var(--text-primary)' }}>{formatBytes(result.size)}</div>
            </div>
          </div>
          <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Magic Bytes (first 16 bytes)</div>
              <div className="font-mono text-[12px]" style={{ color: 'var(--text-primary)' }}>{result.magicHex}</div>
            </div>
            <CopyButton text={result.magicHex} label="Copy Hex" />
          </div>
        </PanelCard>
      )}
    </div>
  );
}

export function FileSizeAnalyzerTool({ initialFile, onStatusChange }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    if (initialFile) setFiles([initialFile]);
  }, [initialFile]);

  const stats = useMemo(() => {
    const total = files.reduce((acc, f) => acc + f.size, 0);
    const sorted = [...files].sort((a, b) => b.size - a.size);
    const byExt = new Map<string, { count: number; size: number }>();
    for (const f of files) {
      const ext = f.name.includes('.') ? `.${f.name.split('.').pop()?.toLowerCase()}` : '(no ext)';
      const cur = byExt.get(ext) || { count: 0, size: 0 };
      cur.count += 1;
      cur.size += f.size;
      byExt.set(ext, cur);
    }
    const extList = Array.from(byExt.entries())
      .map(([ext, v]) => ({ ext, ...v }))
      .sort((a, b) => b.size - a.size);
    return { total, sorted, extList };
  }, [files]);

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        onFiles={(incoming) => {
          setFiles((prev) => [...prev, ...incoming]);
          onStatusChange?.(`Added ${incoming.length} file(s)`);
        }}
        title="Drop multiple files to analyze size distribution"
        subtitle="Compare sizes, extensions, and largest files"
      />
      {files.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              {files.length} files · Total {formatBytes(stats.total)} · Avg {formatBytes(stats.total / files.length)}
            </span>
            <button
              type="button"
              onClick={() => setFiles([])}
              className="text-[12px] underline cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PanelCard className="space-y-2.5">
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                By Extension
              </div>
              {stats.extList.map((item) => {
                const pct = stats.total ? (item.size / stats.total) * 100 : 0;
                return (
                  <div key={item.ext} className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                        {item.ext} ({item.count})
                      </span>
                      <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {formatBytes(item.size)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)' }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                    </div>
                  </div>
                );
              })}
            </PanelCard>
            <PanelCard className="space-y-2 max-h-[300px] overflow-y-auto">
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Largest Files
              </div>
              {stats.sorted.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="flex items-center justify-between text-[12px] py-1 border-b last:border-b-0" style={{ borderColor: 'var(--border-hairline)' }}>
                  <span className="truncate pr-2" style={{ color: 'var(--text-primary)' }}>{f.name}</span>
                  <span className="font-mono shrink-0" style={{ color: 'var(--text-secondary)' }}>{formatBytes(f.size)}</span>
                </div>
              ))}
            </PanelCard>
          </div>
        </>
      )}
    </div>
  );
}

export function DuplicateFilesTool({ onStatusChange }: ToolProps) {
  const [scanning, setScanning] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [groups, setGroups] = useState<{ hash: string; size: number; files: File[] }[]>([]);

  const scanFiles = async (files: File[]) => {
    setScanning(true);
    setTotalCount(files.length);
    try {
      const bySize = new Map<number, File[]>();
      for (const f of files) {
        const arr = bySize.get(f.size) || [];
        arr.push(f);
        bySize.set(f.size, arr);
      }

      const byHash = new Map<string, File[]>();
      for (const candidates of bySize.values()) {
        if (candidates.length < 2) continue;
        for (const f of candidates) {
          const buf = await f.arrayBuffer();
          const digest = await crypto.subtle.digest('SHA-256', buf);
          const hex = Array.from(new Uint8Array(digest))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
          const list = byHash.get(hex) || [];
          list.push(f);
          byHash.set(hex, list);
        }
      }

      const dupGroups = Array.from(byHash.entries())
        .filter(([, list]) => list.length > 1)
        .map(([hash, list]) => ({ hash, size: list[0].size, files: list }));
      setGroups(dupGroups);
      onStatusChange?.(`Found ${dupGroups.length} duplicate group(s) across ${files.length} files`);
    } finally {
      setScanning(false);
    }
  };

  const wasted = groups.reduce((acc, g) => acc + g.size * (g.files.length - 1), 0);

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        onFiles={(files) => void scanFiles(files)}
        title="Drop multiple files to find exact duplicates"
        subtitle="Compares file sizes and SHA-256 hashes locally"
      />
      {scanning && (
        <PanelCard>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Hashing files...</p>
        </PanelCard>
      )}
      {!scanning && totalCount > 0 && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers size={16} style={{ color: 'var(--accent)' }} />
              <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {groups.length === 0
                  ? `No duplicates found among ${totalCount} files`
                  : `${groups.length} duplicate group(s) · ${formatBytes(wasted)} reclaimable`}
              </span>
            </div>
            {groups.length === 0 && <ShieldCheck size={16} className="text-[var(--positive)]" />}
          </div>
          {groups.map((g) => (
            <div key={g.hash} className="p-3 rounded-lg border space-y-1.5" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                <span>SHA-256: {g.hash.slice(0, 16)}...</span>
                <span>{formatBytes(g.size)} each</span>
              </div>
              {g.files.map((f, idx) => (
                <div key={idx} className="text-[12px]" style={{ color: 'var(--text-primary)' }}>
                  • {f.webkitRelativePath || f.name}
                </div>
              ))}
            </div>
          ))}
        </PanelCard>
      )}
    </div>
  );
}

export function FolderInspectorTool({ onStatusChange }: ToolProps) {
  const dirInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [query, setQuery] = useState('');

  const handleFiles = (list: File[]) => {
    setFiles(list);
    onStatusChange?.(`Loaded ${list.length} files from folder`);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => (f.webkitRelativePath || f.name).toLowerCase().includes(q));
  }, [files, query]);

  const totalSize = useMemo(() => files.reduce((a, b) => a + b.size, 0), [files]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
            Select a folder to inspect its contents
          </div>
          <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            All files stay in your browser — nothing is uploaded
          </div>
        </div>
        <input
          ref={dirInputRef}
          type="file"
          className="hidden"
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
          onChange={(e) => {
            const list = Array.from(e.target.files || []);
            if (list.length) handleFiles(list);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => dirInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <FolderOpen size={15} />
          <span>Choose Folder</span>
        </button>
      </PanelCard>
      <FileDropZone
        compact
        multiple
        onFiles={handleFiles}
        title="Or drop multiple files here"
        subtitle="Inspect paths, sizes, and MIME types"
      />
      {files.length > 0 && (
        <PanelCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {files.length} files · {formatBytes(totalSize)}
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by path or filename..."
              className="h-8 px-3 rounded-lg border text-[12px] w-60"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="max-h-[340px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {filtered.slice(0, 300).map((f, i) => (
              <div key={i} className="py-1.5 flex items-center justify-between gap-3 text-[12px]">
                <span className="font-mono truncate" style={{ color: 'var(--text-primary)' }}>
                  {f.webkitRelativePath || f.name}
                </span>
                <span className="font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {formatBytes(f.size)}
                </span>
              </div>
            ))}
            {filtered.length > 300 && (
              <div className="py-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Showing first 300 of {filtered.length} matching files
              </div>
            )}
          </div>
        </PanelCard>
      )}
    </div>
  );
}
