import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Trash2 } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import { downloadPdfBytes, loadPdfDocument } from './helpers';

interface PdfItem {
  id: string;
  file: File;
  pageCount: number;
}

export function MergePdf({ initialFile, onStatusChange }: ToolProps) {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = async (files: File[]) => {
    setError(null);
    const added: PdfItem[] = [];
    for (const file of files) {
      try {
        const { doc } = await loadPdfDocument(file);
        added.push({
          id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
          file,
          pageCount: doc.getPageCount(),
        });
      } catch {
        setError(`Could not read "${file.name}" as a valid PDF.`);
      }
    }
    if (added.length > 0) {
      setItems((prev) => {
        const next = [...prev, ...added];
        const total = next.reduce((acc, item) => acc + item.pageCount, 0);
        onStatusChange?.(`${next.length} PDF${next.length === 1 ? '' : 's'} · ${total} pages`);
        return next;
      });
    }
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  const move = (index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const remove = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (items.length === 0) return;
    setMerging(true);
    setError(null);
    try {
      const merged = await PDFDocument.create();
      for (const item of items) {
        const { doc } = await loadPdfDocument(item.file);
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadPdfBytes(bytes, 'merged.pdf');
      onStatusChange?.(`Merged ${items.length} PDFs (${merged.getPageCount()} pages)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs');
    } finally {
      setMerging(false);
    }
  };

  const totalPages = items.reduce((acc, i) => acc + i.pageCount, 0);

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple
        compact={items.length > 0}
        onFiles={addFiles}
        title={items.length > 0 ? 'Add more PDF files' : 'Drop PDF files to merge'}
        subtitle="Reorder files up or down, then combine into a single PDF locally"
      />

      {error && (
        <p className="text-[13px]" style={{ color: 'var(--negative)' }}>
          {error}
        </p>
      )}

      {items.length > 0 && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {items.length} file{items.length === 1 ? '' : 's'} · {totalPages} total pages
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setItems([])}
                className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                Clear
              </button>
              <DownloadButton
                onClick={handleMerge}
                disabled={merging || items.length < 1}
                label={merging ? 'Merging...' : 'Merge & Download PDF'}
              />
            </div>
          </div>

          <div className="divide-y border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <FileText size={15} strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {item.file.name}
                    </p>
                    <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {item.pageCount} page{item.pageCount === 1 ? '' : 's'} · {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move up"
                    className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-30"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ArrowUp size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    aria-label="Move down"
                    className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-30"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ArrowDown size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    aria-label="Remove file"
                    className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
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
