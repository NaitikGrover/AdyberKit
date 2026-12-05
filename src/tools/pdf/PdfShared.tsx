import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';
import { loadPdfDocument } from './helpers';
import { renderPdfPageToCanvas } from './pdfEngine';

export interface LoadedPdfState {
  file: File;
  doc: PDFDocument;
  rawBytes: ArrayBuffer;
  pageCount: number;
}

export function SinglePdfShell({
  initialFile,
  onStatusChange,
  dropTitle,
  dropSubtitle,
  onLoaded,
  children,
}: {
  initialFile?: File | null;
  onStatusChange?: (status: string) => void;
  dropTitle: string;
  dropSubtitle: string;
  onLoaded?: (state: LoadedPdfState) => void;
  children: (state: LoadedPdfState, reset: () => void) => React.ReactNode;
}) {
  const [state, setState] = useState<LoadedPdfState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    try {
      const { doc, bytes } = await loadPdfDocument(f);
      const next: LoadedPdfState = {
        file: f,
        doc,
        rawBytes: bytes,
        pageCount: doc.getPageCount(),
      };
      setState(next);
      onLoaded?.(next);
      onStatusChange?.(`Loaded ${f.name} (${next.pageCount} pages)`);
    } catch {
      setError(`Could not read "${f.name}" as a valid PDF.`);
    }
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  if (!state) {
    return (
      <div className="space-y-3">
        <FileDropZone
          accept="application/pdf,.pdf"
          onFiles={handleFiles}
          title={dropTitle}
          subtitle={dropSubtitle}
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
    <div className="space-y-4">
      <PanelCard className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {state.file.name}
          </p>
          <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {state.pageCount} page{state.pageCount === 1 ? '' : 's'} · {formatBytes(state.file.size)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setState(null)}
          className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          Replace
        </button>
      </PanelCard>
      {children(state, () => setState(null))}
    </div>
  );
}

export function PdfPageCanvas({
  doc,
  pageIndex,
  scale = 1,
  className = '',
}: {
  doc: PDFDocument;
  pageIndex: number;
  scale?: number;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        const canvas = await renderPdfPageToCanvas(doc, pageIndex, scale);
        if (cancelled || !hostRef.current) return;
        canvas.style.maxWidth = '100%';
        canvas.style.height = 'auto';
        canvas.style.display = 'block';
        canvas.style.borderRadius = '6px';
        hostRef.current.innerHTML = '';
        hostRef.current.appendChild(canvas);
      } catch {
        // ignore render error
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [doc, pageIndex, scale]);

  return (
    <div
      ref={hostRef}
      className={`overflow-hidden rounded-md border bg-white ${className}`}
      style={{ borderColor: 'var(--border-hairline)' }}
    />
  );
}

export function PdfInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full h-9 px-3 rounded-lg border text-[13px] ${className}`}
      style={{
        backgroundColor: 'var(--bg-raised)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-primary)',
      }}
    />
  );
}
