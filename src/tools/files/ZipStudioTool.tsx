import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, File as FileIcon, FolderOpen, Plus, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

interface ZipEntryItem {
  name: string;
  dir: boolean;
  size: number;
  compressedSize: number;
  date: Date;
}

export function ZipStudioTool({
  initialFile,
  onStatusChange,
  defaultMode = 'create',
}: ToolProps & { defaultMode?: 'create' | 'extract' }) {
  const [mode, setMode] = useState<'create' | 'extract'>(defaultMode);
  const [bundleFiles, setBundleFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useState('archive.zip');
  const [creating, setCreating] = useState(false);

  const [loadedZip, setLoadedZip] = useState<JSZip | null>(null);
  const [loadedZipName, setLoadedZipName] = useState('');
  const [entries, setEntries] = useState<ZipEntryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const openZipFile = async (file: File) => {
    setError(null);
    try {
      const zip = await JSZip.loadAsync(file);
      const list: ZipEntryItem[] = [];
      zip.forEach((relativePath, entry) => {
        const internal = entry as unknown as {
          _data?: { uncompressedSize?: number; compressedSize?: number };
        };
        list.push({
          name: relativePath,
          dir: entry.dir,
          size: internal._data?.uncompressedSize ?? 0,
          compressedSize: internal._data?.compressedSize ?? 0,
          date: entry.date,
        });
      });
      list.sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name));
      setLoadedZip(zip);
      setLoadedZipName(file.name);
      setEntries(list);
      setMode('extract');
      onStatusChange?.(`Loaded ${list.length} entries from ${file.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read ZIP archive.');
    }
  };

  useEffect(() => {
    if (!initialFile) return;
    if (initialFile.name.toLowerCase().endsWith('.zip')) {
      void openZipFile(initialFile);
    } else {
      setBundleFiles((prev) => [...prev, initialFile]);
      setMode('create');
    }
  }, [initialFile]);

  const handleAddFiles = (files: File[]) => {
    setError(null);
    if (files.length === 1 && files[0].name.toLowerCase().endsWith('.zip') && bundleFiles.length === 0 && mode === 'extract') {
      void openZipFile(files[0]);
      return;
    }
    setBundleFiles((prev) => {
      const existing = new Set(prev.map((f) => `${f.name}:${f.size}`));
      const next = [...prev];
      for (const f of files) {
        if (!existing.has(`${f.name}:${f.size}`)) next.push(f);
      }
      return next;
    });
  };

  const handleDownloadZip = async () => {
    if (bundleFiles.length === 0) return;
    setCreating(true);
    setError(null);
    try {
      const zip = new JSZip();
      for (const file of bundleFiles) {
        zip.file(file.name, file);
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = zipName.trim().endsWith('.zip') ? zipName.trim() : `${zipName.trim() || 'archive'}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      onStatusChange?.(`Created ${a.download} (${formatBytes(blob.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build ZIP.');
    } finally {
      setCreating(false);
    }
  };

  const handleExtractEntry = async (entryName: string) => {
    if (!loadedZip) return;
    const file = loadedZip.file(entryName);
    if (!file) return;
    const blob = await file.async('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = entryName.split('/').pop() || 'file';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalSize = bundleFiles.reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(['create', 'extract'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setMode(tab);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium border transition-colors cursor-pointer"
            style={
              mode === tab
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {tab === 'create' ? <Plus size={14} /> : <FolderOpen size={14} />}
            <span>{tab === 'create' ? 'Create ZIP' : 'Inspect & Extract ZIP'}</span>
          </button>
        ))}
      </div>

      {error && (
        <div
          className="rounded-lg px-3.5 py-2.5 text-[13px] border"
          style={{ backgroundColor: 'var(--negative-soft)', borderColor: 'var(--negative)', color: 'var(--negative)' }}
        >
          {error}
        </div>
      )}

      {mode === 'create' ? (
        <div className="space-y-4">
          <FileDropZone
            multiple
            onFiles={handleAddFiles}
            title="Drop files to bundle into a ZIP"
            subtitle="Add any files — compressed locally using DEFLATE"
            compact={bundleFiles.length > 0}
          />

          {bundleFiles.length > 0 && (
            <PanelCard className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                  <Archive size={15} />
                  <span>
                    <strong style={{ color: 'var(--text-primary)' }}>{bundleFiles.length}</strong> files ({formatBytes(totalSize)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={zipName}
                    onChange={(e) => setZipName(e.target.value)}
                    placeholder="archive.zip"
                    className="h-8 px-2.5 rounded-lg text-[13px] border outline-none"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <DownloadButton
                    onClick={handleDownloadZip}
                    disabled={creating}
                    label={creating ? 'Compressing...' : 'Download ZIP'}
                  />
                  <button
                    type="button"
                    onClick={() => setBundleFiles([])}
                    className="h-8 px-2.5 rounded-lg text-[12px] border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="divide-y rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border-hairline)' }}>
                {bundleFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 text-[13px]"
                    style={{ backgroundColor: 'var(--bg-raised)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileIcon size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                      <span className="truncate font-mono-code text-[12px]">{file.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {formatBytes(file.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setBundleFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 rounded hover:opacity-80 cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label={`Remove ${file.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </PanelCard>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <FileDropZone
            accept=".zip,application/zip"
            onFiles={(files) => {
              if (files[0]) void openZipFile(files[0]);
            }}
            title="Drop a .zip archive to inspect & extract"
            subtitle="Browse entries, sizes, and extract individual files"
            compact={Boolean(loadedZip)}
          />

          {loadedZip && (
            <PanelCard className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-[13px]">
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {loadedZipName}
                  </span>
                  <span className="ml-2" style={{ color: 'var(--text-muted)' }}>
                    ({entries.length} entries)
                  </span>
                </div>
              </div>

              <div className="divide-y rounded-lg border max-h-96 overflow-y-auto" style={{ borderColor: 'var(--border-hairline)' }}>
                {entries.map((entry) => (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between px-3 py-2 text-[13px]"
                    style={{ backgroundColor: 'var(--bg-raised)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {entry.dir ? (
                        <FolderOpen size={14} style={{ color: 'var(--accent)' }} className="shrink-0" />
                      ) : (
                        <FileIcon size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                      )}
                      <span className="truncate font-mono-code text-[12px]">{entry.name}</span>
                    </div>
                    {!entry.dir && (
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {formatBytes(entry.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleExtractEntry(entry.name)}
                          className="h-7 px-2.5 rounded-md text-[12px] font-medium border cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--accent)',
                          }}
                        >
                          Extract
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </PanelCard>
          )}
        </div>
      )}
    </div>
  );
}
