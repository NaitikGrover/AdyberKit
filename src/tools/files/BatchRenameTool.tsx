import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { ArrowRight, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';

function splitNameAndExt(filename: string): { stem: string; ext: string } {
  const idx = filename.lastIndexOf('.');
  if (idx <= 0) return { stem: filename, ext: '' };
  return { stem: filename.slice(0, idx), ext: filename.slice(idx) };
}

export function BatchRenameTool({ initialFile, onStatusChange }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [addNumbering, setAddNumbering] = useState(true);
  const [startNumber, setStartNumber] = useState(1);
  const [padDigits, setPadDigits] = useState(2);
  const [caseMode, setCaseMode] = useState<'none' | 'lower' | 'upper'>('none');
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    if (initialFile) {
      setFiles((prev) => (prev.some((f) => f.name === initialFile.name && f.size === initialFile.size) ? prev : [...prev, initialFile]));
    }
  }, [initialFile]);

  const renamed = useMemo(() => {
    return files.map((file, idx) => {
      const { stem, ext } = splitNameAndExt(file.name);
      let nextStem = stem;
      if (findText) {
        nextStem = nextStem.split(findText).join(replaceText);
      }
      if (caseMode === 'lower') nextStem = nextStem.toLowerCase();
      if (caseMode === 'upper') nextStem = nextStem.toUpperCase();
      const numStr = addNumbering ? `_${String(startNumber + idx).padStart(padDigits, '0')}` : '';
      const finalName = `${prefix}${nextStem}${suffix}${numStr}${ext}`;
      return { file, original: file.name, nextName: finalName };
    });
  }, [files, prefix, suffix, findText, replaceText, addNumbering, startNumber, padDigits, caseMode]);

  const handleDownloadZip = async () => {
    if (renamed.length === 0) return;
    setBuilding(true);
    try {
      const zip = new JSZip();
      const usedNames = new Map<string, number>();
      for (const item of renamed) {
        let name = item.nextName;
        const count = usedNames.get(name) ?? 0;
        if (count > 0) {
          const { stem, ext } = splitNameAndExt(name);
          name = `${stem}-${count}${ext}`;
        }
        usedNames.set(item.nextName, count + 1);
        zip.file(name, item.file);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'renamed-files.zip';
      a.click();
      URL.revokeObjectURL(url);
      onStatusChange?.(`Downloaded ${renamed.length} renamed files in ZIP`);
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        multiple
        onFiles={(incoming) => setFiles((prev) => [...prev, ...incoming])}
        title="Drop files to batch rename"
        subtitle="Preview new filenames and download renamed copies bundled in a ZIP"
        compact={files.length > 0}
      />

      <PanelCard className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <FieldLabel>Prefix</FieldLabel>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="e.g. 2026_"
              className="w-full h-9 px-3 rounded-lg text-[13px] border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Suffix</FieldLabel>
            <input
              type="text"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              placeholder="e.g. _final"
              className="w-full h-9 px-3 rounded-lg text-[13px] border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Find</FieldLabel>
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="Text to replace"
              className="w-full h-9 px-3 rounded-lg text-[13px] border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Replace With</FieldLabel>
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Replacement"
              className="w-full h-9 px-3 rounded-lg text-[13px] border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={addNumbering}
              onChange={(e) => setAddNumbering(e.target.checked)}
            />
            <span>Append sequence number</span>
          </label>
          {addNumbering && (
            <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              <span>Start:</span>
              <input
                type="number"
                value={startNumber}
                onChange={(e) => setStartNumber(Number(e.target.value) || 0)}
                className="w-16 h-7 px-2 rounded border text-[12px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
              <span>Digits:</span>
              <input
                type="number"
                min={1}
                max={6}
                value={padDigits}
                onChange={(e) => setPadDigits(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
                className="w-14 h-7 px-2 rounded border text-[12px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
          )}
          <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            <span>Case:</span>
            <select
              value={caseMode}
              onChange={(e) => setCaseMode(e.target.value as 'none' | 'lower' | 'upper')}
              className="h-7 px-2 rounded border text-[12px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value="none">Keep original</option>
              <option value="lower">lowercase</option>
              <option value="upper">UPPERCASE</option>
            </select>
          </div>
        </div>
      </PanelCard>

      {renamed.length > 0 && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Preview ({renamed.length} files)
            </span>
            <div className="flex items-center gap-2">
              <DownloadButton
                onClick={handleDownloadZip}
                disabled={building}
                label={building ? 'Packaging...' : 'Download Renamed ZIP'}
              />
              <button
                type="button"
                onClick={() => setFiles([])}
                className="h-8 px-2.5 rounded-lg text-[12px] border cursor-pointer"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="divide-y rounded-lg border max-h-80 overflow-y-auto" style={{ borderColor: 'var(--border-hairline)' }}>
            {renamed.map((item, idx) => (
              <div
                key={`${item.original}-${idx}`}
                className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]"
                style={{ backgroundColor: 'var(--bg-raised)' }}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="truncate font-mono-code" style={{ color: 'var(--text-muted)' }}>
                    {item.original}
                  </span>
                  <ArrowRight size={13} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <span className="truncate font-mono-code font-medium" style={{ color: 'var(--accent)' }}>
                    {item.nextName}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatBytes(item.file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Remove file"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      )}
    </div>
  );
}
