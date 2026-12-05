import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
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

export function SplitPdf({ initialFile, onStatusChange }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeInput, setRangeInput] = useState('1');
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    try {
      const { doc } = await loadPdfDocument(f);
      const count = doc.getPageCount();
      setFile(f);
      setPageCount(count);
      setRangeInput(count > 1 ? `1-${Math.min(3, count)}` : '1');
      onStatusChange?.(`Loaded ${f.name} (${count} pages)`);
    } catch {
      setError('Could not read PDF file.');
    }
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const selectedIndices = parsePageRanges(rangeInput, pageCount);

  const handleExtract = async () => {
    if (!file || selectedIndices.length === 0) return;
    setExtracting(true);
    setError(null);
    try {
      const { doc } = await loadPdfDocument(file);
      const out = await PDFDocument.create();
      const copied = await out.copyPages(doc, selectedIndices);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-extracted.pdf`);
      onStatusChange?.(`Extracted ${selectedIndices.length} page(s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract pages');
    } finally {
      setExtracting(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-3">
        <FileDropZone
          accept="application/pdf,.pdf"
          onFiles={handleFiles}
          title="Drop a PDF to split or extract pages"
          subtitle="Select page ranges like 1-3, 5, 8-10 and export a new PDF"
        />
        {error && (
          <p className="text-[13px]" style={{ color: 'var(--negative)' }}>
            {error}
          </p>
        )}
      </div>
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
        <FieldLabel>Pages to extract (e.g. 1-3, 5, 7-9)</FieldLabel>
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
        <p className="text-[12px] mt-1.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {selectedIndices.length > 0
            ? `Selected ${selectedIndices.length} page${selectedIndices.length === 1 ? '' : 's'}: ${selectedIndices
                .map((i) => i + 1)
                .join(', ')}`
            : `Enter valid page numbers between 1 and ${pageCount}`}
        </p>
      </div>

      {error && (
        <p className="text-[12px]" style={{ color: 'var(--negative)' }}>
          {error}
        </p>
      )}

      <DownloadButton
        onClick={handleExtract}
        disabled={extracting || selectedIndices.length === 0}
        label={extracting ? 'Extracting...' : `Extract ${selectedIndices.length} page(s)`}
      />
    </PanelCard>
  );
}
