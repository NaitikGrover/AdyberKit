import { useEffect, useState } from 'react';
import { degrees } from 'pdf-lib';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import {
  downloadPdfBytes,
  loadPdfDocument,
  parsePageRanges,
  stripPdfExt,
} from './helpers';

export function RotatePdf({ initialFile, onStatusChange }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [scope, setScope] = useState<'all' | 'custom'>('all');
  const [rangeInput, setRangeInput] = useState('1');
  const [saving, setSaving] = useState(false);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const { doc } = await loadPdfDocument(f);
    const count = doc.getPageCount();
    setFile(f);
    setPageCount(count);
    setRangeInput(`1-${count}`);
    onStatusChange?.(`Loaded ${f.name} (${count} pages)`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const handleRotate = async () => {
    if (!file) return;
    setSaving(true);
    try {
      const { doc } = await loadPdfDocument(file);
      const targets =
        scope === 'all' ? doc.getPageIndices() : parsePageRanges(rangeInput, pageCount);
      for (const idx of targets) {
        const page = doc.getPage(idx);
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + angle) % 360));
      }
      const bytes = await doc.save();
      downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-rotated.pdf`);
      onStatusChange?.(`Rotated ${targets.length} page(s) by ${angle}°`);
    } finally {
      setSaving(false);
    }
  };

  if (!file) {
    return (
      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={handleFiles}
        title="Drop a PDF to rotate pages"
        subtitle="Rotate all pages or specific page ranges by 90, 180, or 270 degrees"
      />
    );
  }

  return (
    <PanelCard className="space-y-4 max-w-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {file.name}
          </p>
          <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {pageCount} pages · {formatBytes(file.size)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFile(null)}
          className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          Replace
        </button>
      </div>

      <div>
        <FieldLabel>Rotation angle (clockwise)</FieldLabel>
        <div className="grid grid-cols-3 gap-2">
          {([90, 180, 270] as const).map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => setAngle(deg)}
              className="h-8 rounded-lg border text-[13px] font-medium tabular-nums cursor-pointer"
              style={{
                backgroundColor: angle === deg ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: angle === deg ? 'var(--accent)' : 'var(--border-hairline)',
                color: angle === deg ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {deg}°
            </button>
          ))}
        </div>
      </div>

      <div>
        <FieldLabel>Apply to</FieldLabel>
        <div className="grid grid-cols-2 gap-2 mb-2">
          {(['all', 'custom'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className="h-8 rounded-lg border text-[12px] font-medium cursor-pointer"
              style={{
                backgroundColor: scope === s ? 'var(--accent-soft)' : 'var(--bg-raised)',
                borderColor: scope === s ? 'var(--accent)' : 'var(--border-hairline)',
                color: scope === s ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              {s === 'all' ? `All pages (${pageCount})` : 'Specific pages'}
            </button>
          ))}
        </div>
        {scope === 'custom' && (
          <input
            type="text"
            value={rangeInput}
            onChange={(e) => setRangeInput(e.target.value)}
            placeholder="1-3, 5"
            className="w-full h-9 px-3 rounded-lg border text-[13px] font-mono-code"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        )}
      </div>

      <DownloadButton
        onClick={handleRotate}
        disabled={saving}
        label={saving ? 'Rotating...' : 'Rotate & Download PDF'}
      />
    </PanelCard>
  );
}
