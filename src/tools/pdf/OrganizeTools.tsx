import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  FileText,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import {
  PAGE_PRESETS,
  downloadBlob,
  downloadPdfBytes,
  hexToRgbNormalized,
  loadPdfDocument,
  parseOrderedPageList,
  parsePageRanges,
  sanitizeWinAnsi,
  stripPdfExt,
} from './helpers';
import { extractPageText, getPageContentString, renderPdfPageToCanvas } from './pdfEngine';
import { PdfInput, PdfPageCanvas, SinglePdfShell } from './PdfShared';

/* 1. PDF Editor */
interface EditorOverlay {
  id: string;
  pageIndex: number;
  type: 'text' | 'rect';
  text?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  color: string;
}

export function PdfEditor({ initialFile, onStatusChange }: ToolProps) {
  const [activePage, setActivePage] = useState(0);
  const [overlays, setOverlays] = useState<EditorOverlay[]>([]);
  const [textVal, setTextVal] = useState('Edited text');
  const [xVal, setXVal] = useState('72');
  const [yVal, setYVal] = useState('700');
  const [fontSize, setFontSize] = useState('16');
  const [color, setColor] = useState('#111827');
  const [rectW, setRectW] = useState('160');
  const [rectH, setRectH] = useState('28');
  const [saving, setSaving] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to edit"
      dropSubtitle="Add text, highlight boxes, and save changes locally"
    >
      {({ file, doc, pageCount }) => {
        const current = Math.min(activePage, pageCount - 1);
        const pageOverlays = overlays.filter((o) => o.pageIndex === current);

        const addOverlay = (type: 'text' | 'rect') => {
          setOverlays((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              pageIndex: current,
              type,
              text: type === 'text' ? textVal : undefined,
              x: Number(xVal) || 72,
              y: Number(yVal) || 700,
              w: Number(rectW) || 120,
              h: Number(rectH) || 24,
              fontSize: Number(fontSize) || 16,
              color,
            },
          ]);
        };

        const handleExport = async () => {
          setSaving(true);
          try {
            const { doc: fresh } = await loadPdfDocument(file);
            const font = await fresh.embedFont(StandardFonts.Helvetica);
            for (const ov of overlays) {
              if (ov.pageIndex >= fresh.getPageCount()) continue;
              const page = fresh.getPage(ov.pageIndex);
              const { r, g, b } = hexToRgbNormalized(ov.color);
              if (ov.type === 'text' && ov.text) {
                page.drawText(sanitizeWinAnsi(ov.text), {
                  x: ov.x,
                  y: ov.y,
                  size: ov.fontSize,
                  font,
                  color: rgb(r, g, b),
                });
              } else if (ov.type === 'rect') {
                page.drawRectangle({
                  x: ov.x,
                  y: ov.y,
                  width: ov.w,
                  height: ov.h,
                  color: rgb(r, g, b),
                  opacity: 0.25,
                });
              }
            }
            const bytes = await fresh.save();
            downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-edited.pdf`);
            onStatusChange?.(`Saved edited PDF (${overlays.length} edits)`);
          } finally {
            setSaving(false);
          }
        };

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <PanelCard className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <FieldLabel>Page {current + 1} of {pageCount}</FieldLabel>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={current === 0}
                    onClick={() => setActivePage((p) => Math.max(0, p - 1))}
                    className="h-7 px-2.5 rounded border text-[12px] disabled:opacity-40 cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={current >= pageCount - 1}
                    onClick={() => setActivePage((p) => Math.min(pageCount - 1, p + 1))}
                    className="h-7 px-2.5 rounded border text-[12px] disabled:opacity-40 cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  >
                    Next
                  </button>
                </div>
              </div>

              <div>
                <FieldLabel>Text content</FieldLabel>
                <PdfInput value={textVal} onChange={setTextVal} />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <FieldLabel>X (pt)</FieldLabel>
                  <PdfInput type="number" value={xVal} onChange={setXVal} />
                </div>
                <div>
                  <FieldLabel>Y (pt)</FieldLabel>
                  <PdfInput type="number" value={yVal} onChange={setYVal} />
                </div>
                <div>
                  <FieldLabel>Size</FieldLabel>
                  <PdfInput type="number" value={fontSize} onChange={setFontSize} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <FieldLabel>Box W</FieldLabel>
                  <PdfInput type="number" value={rectW} onChange={setRectW} />
                </div>
                <div>
                  <FieldLabel>Box H</FieldLabel>
                  <PdfInput type="number" value={rectH} onChange={setRectH} />
                </div>
                <div>
                  <FieldLabel>Color</FieldLabel>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full h-9 rounded-lg border cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addOverlay('text')}
                  className="h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer inline-flex items-center gap-1"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus size={14} /> Add Text
                </button>
                <button
                  type="button"
                  onClick={() => addOverlay('rect')}
                  className="h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer inline-flex items-center gap-1"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus size={14} /> Add Highlight Box
                </button>
              </div>

              {pageOverlays.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                  <FieldLabel>Edits on page {current + 1} ({pageOverlays.length})</FieldLabel>
                  {pageOverlays.map((ov) => (
                    <div
                      key={ov.id}
                      className="flex items-center justify-between text-[12px] px-2.5 py-1.5 rounded border"
                      style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}
                    >
                      <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                        {ov.type === 'text' ? `"${ov.text}"` : `Box ${ov.w}×${ov.h}`} @ ({ov.x}, {ov.y})
                      </span>
                      <button
                        type="button"
                        onClick={() => setOverlays((p) => p.filter((x) => x.id !== ov.id))}
                        className="text-[var(--negative)] cursor-pointer ml-2"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <DownloadButton
                onClick={handleExport}
                disabled={saving}
                label={saving ? 'Saving...' : 'Export Edited PDF'}
              />
            </PanelCard>

            <PanelCard className="lg:col-span-7">
              <FieldLabel>Page {current + 1} Preview</FieldLabel>
              <PdfPageCanvas doc={doc} pageIndex={current} scale={1.1} />
            </PanelCard>
          </div>
        );
      }}
    </SinglePdfShell>
  );
}

/* 2. PDF Studio (Multi-operation Page Workspace) */
interface StudioPageItem {
  id: string;
  origIndex: number;
  rotation: number;
}

export function PdfStudio({ initialFile, onStatusChange }: ToolProps) {
  const [pages, setPages] = useState<StudioPageItem[]>([]);
  const [watermark, setWatermark] = useState('');
  const [addNumbers, setAddNumbers] = useState(false);
  const [exporting, setExporting] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to open in PDF Studio"
      dropSubtitle="Reorder, rotate, duplicate, delete pages, stamp watermark & numbers"
      onLoaded={({ pageCount }) => {
        setPages(
          Array.from({ length: pageCount }, (_, i) => ({
            id: `${i}-${crypto.randomUUID()}`,
            origIndex: i,
            rotation: 0,
          }))
        );
      }}
    >
      {({ file }) => {
        const move = (idx: number, delta: -1 | 1) => {
          setPages((prev) => {
            const target = idx + delta;
            if (target < 0 || target >= prev.length) return prev;
            const copy = [...prev];
            const [item] = copy.splice(idx, 1);
            copy.splice(target, 0, item);
            return copy;
          });
        };

        const handleExport = async () => {
          if (pages.length === 0) return;
          setExporting(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const font = await out.embedFont(StandardFonts.HelveticaBold);
            const copied = await out.copyPages(
              doc,
              pages.map((p) => p.origIndex)
            );
            copied.forEach((page, i) => {
              const rot = pages[i].rotation;
              if (rot !== 0) {
                page.setRotation(degrees((page.getRotation().angle + rot) % 360));
              }
              const { width, height } = page.getSize();
              if (watermark.trim()) {
                page.drawText(sanitizeWinAnsi(watermark.trim()), {
                  x: width * 0.18,
                  y: height * 0.45,
                  size: 42,
                  font,
                  color: rgb(0.5, 0.5, 0.5),
                  opacity: 0.25,
                  rotate: degrees(45),
                });
              }
              if (addNumbers) {
                page.drawText(`${i + 1} / ${copied.length}`, {
                  x: width / 2 - 18,
                  y: 22,
                  size: 10,
                  font,
                  color: rgb(0.3, 0.3, 0.3),
                });
              }
              out.addPage(page);
            });
            const bytes = await out.save();
            downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-studio.pdf`);
            onStatusChange?.(`Exported ${pages.length} pages from PDF Studio`);
          } finally {
            setExporting(false);
          }
        };

        return (
          <PanelCard className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <FieldLabel>Optional watermark</FieldLabel>
                <PdfInput value={watermark} onChange={setWatermark} placeholder="e.g. CONFIDENTIAL" />
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
                  <input type="checkbox" checked={addNumbers} onChange={(e) => setAddNumbers(e.target.checked)} />
                  Stamp page numbers
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
              {pages.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2 rounded-lg border text-[12px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <span style={{ color: 'var(--text-primary)' }}>
                    #{idx + 1} (orig {p.origIndex + 1}) {p.rotation ? `· ${p.rotation}°` : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => move(idx, -1)} className="p-1 cursor-pointer" title="Move up">
                      <ArrowUp size={13} />
                    </button>
                    <button type="button" onClick={() => move(idx, 1)} className="p-1 cursor-pointer" title="Move down">
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPages((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x))
                        )
                      }
                      className="p-1 cursor-pointer"
                      title="Rotate 90°"
                    >
                      <RotateCw size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPages((prev) => [
                          ...prev.slice(0, idx + 1),
                          { ...p, id: crypto.randomUUID() },
                          ...prev.slice(idx + 1),
                        ])
                      }
                      className="p-1 cursor-pointer"
                      title="Duplicate"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPages((prev) => prev.filter((x) => x.id !== p.id))}
                      className="p-1 text-[var(--negative)] cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <DownloadButton
              onClick={handleExport}
              disabled={exporting || pages.length === 0}
              label={exporting ? 'Exporting...' : `Export Studio PDF (${pages.length} pages)`}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 3. PDF Compress */
export function PdfCompress({ initialFile, onStatusChange }: ToolProps) {
  const [mode, setMode] = useState<'lossless' | 'raster'>('lossless');
  const [quality, setQuality] = useState(0.72);
  const [scale, setScale] = useState(1.0);
  const [compressing, setCompressing] = useState(false);
  const [resultInfo, setResultInfo] = useState<{ before: number; after: number } | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to compress"
      dropSubtitle="Optimize object streams losslessly or re-encode pages as compressed JPEG"
    >
      {({ file }) => {
        const handleCompress = async () => {
          setCompressing(true);
          setResultInfo(null);
          try {
            const { doc } = await loadPdfDocument(file);
            let outBytes: Uint8Array;
            if (mode === 'lossless') {
              // Strip heavy metadata & enable object stream compression
              doc.setTitle('');
              doc.setAuthor('');
              doc.setSubject('');
              doc.setKeywords([]);
              outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
            } else {
              const out = await PDFDocument.create();
              for (let i = 0; i < doc.getPageCount(); i++) {
                const origPage = doc.getPage(i);
                const { width, height } = origPage.getSize();
                const canvas = await renderPdfPageToCanvas(doc, i, scale);
                const blob = await new Promise<Blob | null>((res) =>
                  canvas.toBlob(res, 'image/jpeg', quality)
                );
                if (!blob) continue;
                const jpgBytes = new Uint8Array(await blob.arrayBuffer());
                const img = await out.embedJpg(jpgBytes);
                const page = out.addPage([width, height]);
                page.drawImage(img, { x: 0, y: 0, width, height });
              }
              outBytes = await out.save({ useObjectStreams: true });
            }
            setResultInfo({ before: file.size, after: outBytes.length });
            downloadPdfBytes(outBytes, `${stripPdfExt(file.name)}-compressed.pdf`);
            onStatusChange?.(`Compressed ${formatBytes(file.size)} → ${formatBytes(outBytes.length)}`);
          } finally {
            setCompressing(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('lossless')}
                className="flex-1 h-9 rounded-lg border text-[13px] font-medium cursor-pointer"
                style={{
                  backgroundColor: mode === 'lossless' ? 'var(--accent-soft)' : 'var(--bg-raised)',
                  borderColor: mode === 'lossless' ? 'var(--accent)' : 'var(--border-hairline)',
                  color: mode === 'lossless' ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                Lossless Stream Optimization
              </button>
              <button
                type="button"
                onClick={() => setMode('raster')}
                className="flex-1 h-9 rounded-lg border text-[13px] font-medium cursor-pointer"
                style={{
                  backgroundColor: mode === 'raster' ? 'var(--accent-soft)' : 'var(--bg-raised)',
                  borderColor: mode === 'raster' ? 'var(--accent)' : 'var(--border-hairline)',
                  color: mode === 'raster' ? 'var(--accent)' : 'var(--text-primary)',
                }}
              >
                Raster JPEG Compression
              </button>
            </div>

            {mode === 'raster' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FieldLabel>JPEG Quality: {Math.round(quality * 100)}%</FieldLabel>
                  <input
                    type="range"
                    min="0.25"
                    max="0.95"
                    step="0.05"
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <FieldLabel>Render Scale: {scale.toFixed(2)}×</FieldLabel>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.25"
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {resultInfo && (
              <div
                className="p-3 rounded-lg border text-[13px] tabular-nums"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
              >
                Original: <strong>{formatBytes(resultInfo.before)}</strong> → Compressed:{' '}
                <strong>{formatBytes(resultInfo.after)}</strong> (
                {(((resultInfo.before - resultInfo.after) / resultInfo.before) * 100).toFixed(1)}%{' '}
                {resultInfo.after <= resultInfo.before ? 'saved' : 'larger'})
              </div>
            )}

            <DownloadButton
              onClick={handleCompress}
              disabled={compressing}
              label={compressing ? 'Compressing...' : 'Compress & Download PDF'}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 4. PDF Viewer */
function PdfViewerBody({ file, doc, pageCount }: { file: File; doc: PDFDocument; pageCount: number }) {
  const [viewMode, setViewMode] = useState<'native' | 'canvas'>('native');
  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState(1.25);
  const blobUrl = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(blobUrl), [blobUrl]);
  const cur = Math.min(pageIdx, pageCount - 1);

  return (
    <PanelCard className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewMode('native')}
            className="h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer inline-flex items-center gap-1.5"
            style={{
              backgroundColor: viewMode === 'native' ? 'var(--accent-soft)' : 'var(--bg-raised)',
              borderColor: viewMode === 'native' ? 'var(--accent)' : 'var(--border-hairline)',
              color: viewMode === 'native' ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            <Eye size={14} /> Native Viewer
          </button>
          <button
            type="button"
            onClick={() => setViewMode('canvas')}
            className="h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer"
            style={{
              backgroundColor: viewMode === 'canvas' ? 'var(--accent-soft)' : 'var(--bg-raised)',
              borderColor: viewMode === 'canvas' ? 'var(--accent)' : 'var(--border-hairline)',
              color: viewMode === 'canvas' ? 'var(--accent)' : 'var(--text-primary)',
            }}
          >
            Canvas Renderer
          </button>
        </div>
        {viewMode === 'canvas' && (
          <div className="flex items-center gap-2 text-[12px]">
            <button
              type="button"
              disabled={cur === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              className="h-7 px-2.5 rounded border disabled:opacity-40 cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              Prev
            </button>
            <span className="tabular-nums">
              Page {cur + 1} / {pageCount}
            </span>
            <button
              type="button"
              disabled={cur >= pageCount - 1}
              onClick={() => setPageIdx((p) => Math.min(pageCount - 1, p + 1))}
              className="h-7 px-2.5 rounded border disabled:opacity-40 cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              Next
            </button>
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-7 px-2 rounded border text-[12px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              <option value={0.75}>75%</option>
              <option value={1}>100%</option>
              <option value={1.25}>125%</option>
              <option value={1.75}>175%</option>
            </select>
          </div>
        )}
      </div>

      {viewMode === 'native' ? (
        <iframe
          src={blobUrl}
          title={file.name}
          className="w-full h-[640px] rounded-lg border"
          style={{ borderColor: 'var(--border-hairline)' }}
        />
      ) : (
        <div className="max-h-[640px] overflow-auto flex justify-center p-2 bg-neutral-100 rounded-lg">
          <PdfPageCanvas doc={doc} pageIndex={cur} scale={zoom} />
        </div>
      )}
    </PanelCard>
  );
}

export function PdfViewer({ initialFile, onStatusChange }: ToolProps) {
  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to view"
      dropSubtitle="Read pages in native browser viewer or Canvas page inspector"
    >
      {({ file, doc, pageCount }) => <PdfViewerBody file={file} doc={doc} pageCount={pageCount} />}
    </SinglePdfShell>
  );
}

/* 5. PDF Extract (Single PDF or ZIP of individual pages) */
export function PdfExtract({ initialFile, onStatusChange }: ToolProps) {
  const [range, setRange] = useState('1');
  const [asZip, setAsZip] = useState(false);
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to extract pages"
      dropSubtitle="Export selected pages as one PDF or individual PDFs in a ZIP archive"
      onLoaded={({ pageCount }) => setRange(pageCount > 1 ? `1-${pageCount}` : '1')}
    >
      {({ file, pageCount }) => {
        const indices = parsePageRanges(range, pageCount);

        const handleExtract = async () => {
          if (indices.length === 0) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            if (!asZip) {
              const out = await PDFDocument.create();
              const copied = await out.copyPages(doc, indices);
              copied.forEach((p) => out.addPage(p));
              downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-extracted.pdf`);
            } else {
              const zip = new JSZip();
              for (const idx of indices) {
                const single = await PDFDocument.create();
                const [copied] = await single.copyPages(doc, [idx]);
                single.addPage(copied);
                zip.file(`${stripPdfExt(file.name)}-page-${idx + 1}.pdf`, await single.save());
              }
              const blob = await zip.generateAsync({ type: 'blob' });
              downloadBlob(blob, `${stripPdfExt(file.name)}-pages.zip`);
            }
            onStatusChange?.(`Extracted ${indices.length} page(s)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <FieldLabel>Pages to extract (e.g. 1-3, 5)</FieldLabel>
              <PdfInput value={range} onChange={setRange} />
            </div>
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
              <input type="checkbox" checked={asZip} onChange={(e) => setAsZip(e.target.checked)} />
              Export each page as a separate PDF inside a .zip
            </label>
            <div>
              <DownloadButton
                onClick={handleExtract}
                disabled={working || indices.length === 0}
                label={working ? 'Extracting...' : `Extract ${indices.length} Page(s)`}
              />
            </div>
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 6. PDF Delete Pages */
export function PdfDeletePages({ initialFile, onStatusChange }: ToolProps) {
  const [toDelete, setToDelete] = useState('1');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to remove pages"
      dropSubtitle="Specify page numbers or ranges to delete from the document"
    >
      {({ file, pageCount }) => {
        const delSet = new Set(parsePageRanges(toDelete, pageCount));
        const keep = Array.from({ length: pageCount }, (_, i) => i).filter((i) => !delSet.has(i));

        const handleDelete = async () => {
          if (keep.length === 0) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const copied = await out.copyPages(doc, keep);
            copied.forEach((p) => out.addPage(p));
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-trimmed.pdf`);
            onStatusChange?.(`Deleted ${delSet.size} page(s), kept ${keep.length}`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <FieldLabel>Pages to delete (e.g. 1, 3-5)</FieldLabel>
              <PdfInput value={toDelete} onChange={setToDelete} />
              <p className="text-[12px] mt-1" style={{ color: 'var(--text-muted)' }}>
                Deleting {delSet.size} page(s) · {keep.length} page(s) will remain
              </p>
            </div>
            <DownloadButton
              onClick={handleDelete}
              disabled={working || keep.length === 0}
              label={working ? 'Saving...' : 'Remove Pages & Download'}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 7. PDF Reorder */
export function PdfReorder({ initialFile, onStatusChange }: ToolProps) {
  const [order, setOrder] = useState<number[]>([]);
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to reorder pages"
      dropSubtitle="Move pages up or down to change their sequence"
      onLoaded={({ pageCount }) => setOrder(Array.from({ length: pageCount }, (_, i) => i))}
    >
      {({ file }) => {
        const move = (idx: number, delta: -1 | 1) => {
          setOrder((prev) => {
            const t = idx + delta;
            if (t < 0 || t >= prev.length) return prev;
            const copy = [...prev];
            const [item] = copy.splice(idx, 1);
            copy.splice(t, 0, item);
            return copy;
          });
        };

        const handleSave = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const copied = await out.copyPages(doc, order);
            copied.forEach((p) => out.addPage(p));
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-reordered.pdf`);
            onStatusChange?.(`Reordered ${order.length} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-3 max-w-xl">
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {order.map((origIdx, pos) => (
                <div
                  key={`${origIdx}-${pos}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <span style={{ color: 'var(--text-primary)' }}>
                    Position {pos + 1} ← Original Page {origIdx + 1}
                  </span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(pos, -1)} className="p-1 cursor-pointer">
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" onClick={() => move(pos, 1)} className="p-1 cursor-pointer">
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <DownloadButton onClick={handleSave} disabled={working} label={working ? 'Saving...' : 'Save Reordered PDF'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 8. PDF Duplicate */
export function PdfDuplicate({ initialFile, onStatusChange }: ToolProps) {
  const [range, setRange] = useState('1');
  const [copies, setCopies] = useState('2');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to duplicate pages"
      dropSubtitle="Repeat selected pages multiple times in a new PDF"
      onLoaded={({ pageCount }) => setRange(pageCount > 1 ? `1-${pageCount}` : '1')}
    >
      {({ file, pageCount }) => {
        const indices = parsePageRanges(range, pageCount);
        const count = Math.max(1, Math.min(50, Number(copies) || 1));

        const handleRun = async () => {
          if (indices.length === 0) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            for (const idx of indices) {
              for (let c = 0; c < count; c++) {
                const [copied] = await out.copyPages(doc, [idx]);
                out.addPage(copied);
              }
            }
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-duplicated.pdf`);
            onStatusChange?.(`Duplicated ${indices.length} page(s) × ${count}`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Pages to duplicate</FieldLabel>
                <PdfInput value={range} onChange={setRange} />
              </div>
              <div>
                <FieldLabel>Copies per page</FieldLabel>
                <PdfInput type="number" value={copies} onChange={setCopies} />
              </div>
            </div>
            <DownloadButton
              onClick={handleRun}
              disabled={working || indices.length === 0}
              label={working ? 'Duplicating...' : `Export ${indices.length * count} Pages`}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 9. PDF Reverse */
export function PdfReverse({ initialFile, onStatusChange }: ToolProps) {
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to reverse page order"
      dropSubtitle="Flip the document so the last page becomes first"
    >
      {({ file, pageCount }) => {
        const handleReverse = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const indices = Array.from({ length: pageCount }, (_, i) => pageCount - 1 - i);
            const copied = await out.copyPages(doc, indices);
            copied.forEach((p) => out.addPage(p));
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-reversed.pdf`);
            onStatusChange?.(`Reversed ${pageCount} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-3 max-w-xl">
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              New order will be: Page {pageCount} → Page 1.
            </p>
            <DownloadButton onClick={handleReverse} disabled={working} label={working ? 'Reversing...' : 'Reverse & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 10. PDF Organizer (Multi-file page-level organizer) */
interface OrgPage {
  id: string;
  fileIndex: number;
  fileName: string;
  pageIndex: number;
  rotation: number;
}

export function PdfOrganizer({ initialFile, onStatusChange }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<OrgPage[]>([]);
  const [working, setWorking] = useState(false);

  const addFiles = async (incoming: File[]) => {
    const newFiles: File[] = [];
    const newPages: OrgPage[] = [];
    const baseIdx = files.length;
    for (let i = 0; i < incoming.length; i++) {
      const f = incoming[i];
      try {
        const { doc } = await loadPdfDocument(f);
        const fIdx = baseIdx + newFiles.length;
        newFiles.push(f);
        for (let p = 0; p < doc.getPageCount(); p++) {
          newPages.push({
            id: crypto.randomUUID(),
            fileIndex: fIdx,
            fileName: f.name,
            pageIndex: p,
            rotation: 0,
          });
        }
      } catch {
        // skip invalid
      }
    }
    if (newFiles.length > 0) {
      setFiles((prev) => [...prev, ...newFiles]);
      setPages((prev) => [...prev, ...newPages]);
      onStatusChange?.(`Organizer: ${pages.length + newPages.length} pages loaded`);
    }
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  const handleExport = async () => {
    if (pages.length === 0) return;
    setWorking(true);
    try {
      const loadedDocs = await Promise.all(files.map((f) => loadPdfDocument(f).then((r) => r.doc)));
      const out = await PDFDocument.create();
      for (const p of pages) {
        const [copied] = await out.copyPages(loadedDocs[p.fileIndex], [p.pageIndex]);
        if (p.rotation !== 0) {
          copied.setRotation(degrees((copied.getRotation().angle + p.rotation) % 360));
        }
        out.addPage(copied);
      }
      downloadPdfBytes(await out.save(), 'organized.pdf');
      onStatusChange?.(`Exported ${pages.length} organized pages`);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple
        compact={pages.length > 0}
        onFiles={addFiles}
        title="Drop one or more PDFs to organize pages"
        subtitle="Reorder, rotate, or delete individual pages across multiple PDFs"
      />
      {pages.length > 0 && (
        <PanelCard className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-80 overflow-y-auto">
            {pages.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-2 rounded-lg border text-[12px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
              >
                <span className="truncate pr-2" style={{ color: 'var(--text-primary)' }}>
                  <FileText size={12} className="inline mr-1" />
                  {p.fileName} · p.{p.pageIndex + 1} {p.rotation ? `(${p.rotation}°)` : ''}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (idx === 0) return;
                      setPages((prev) => {
                        const c = [...prev];
                        const [it] = c.splice(idx, 1);
                        c.splice(idx - 1, 0, it);
                        return c;
                      });
                    }}
                    className="p-1 cursor-pointer"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (idx >= pages.length - 1) return;
                      setPages((prev) => {
                        const c = [...prev];
                        const [it] = c.splice(idx, 1);
                        c.splice(idx + 1, 0, it);
                        return c;
                      });
                    }}
                    className="p-1 cursor-pointer"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPages((prev) =>
                        prev.map((x) => (x.id === p.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x))
                      )
                    }
                    className="p-1 cursor-pointer"
                  >
                    <RotateCw size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPages((prev) => prev.filter((x) => x.id !== p.id))}
                    className="p-1 text-[var(--negative)] cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <DownloadButton onClick={handleExport} disabled={working} label={working ? 'Exporting...' : `Export ${pages.length} Pages`} />
        </PanelCard>
      )}
    </div>
  );
}

/* 11. PDF Delete Blank Pages */
export function PdfDeleteBlank({ initialFile, onStatusChange }: ToolProps) {
  const [blankPages, setBlankPages] = useState<number[]>([]);
  const [scanning, setScanning] = useState(false);
  const [working, setWorking] = useState(false);

  const scan = async (doc: PDFDocument) => {
    setScanning(true);
    const detected: number[] = [];
    for (let i = 0; i < doc.getPageCount(); i++) {
      const content = getPageContentString(doc, i).trim();
      const text = extractPageText(doc, i).trim();
      if (content.length < 16 && text.length === 0) {
        detected.push(i);
        continue;
      }
      // Check rendered canvas pixel variance
      const canvas = await renderPdfPageToCanvas(doc, i, 0.35);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let nonWhite = 0;
        for (let p = 0; p < data.length; p += 16) {
          if (data[p] < 245 || data[p + 1] < 245 || data[p + 2] < 245) nonWhite++;
        }
        if (nonWhite <= 2) detected.push(i);
      }
    }
    setBlankPages(detected);
    setScanning(false);
  };

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to detect & delete blank pages"
      dropSubtitle="Analyzes content streams and rendered pixels to find empty pages"
      onLoaded={({ doc }) => void scan(doc)}
    >
      {({ file, pageCount }) => {
        const blankSet = new Set(blankPages);
        const keep = Array.from({ length: pageCount }, (_, i) => i).filter((i) => !blankSet.has(i));

        const handleRemove = async () => {
          if (keep.length === 0) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const copied = await out.copyPages(doc, keep);
            copied.forEach((p) => out.addPage(p));
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-no-blanks.pdf`);
            onStatusChange?.(`Removed ${blankSet.size} blank page(s)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <p className="text-[13px]" style={{ color: 'var(--text-primary)' }}>
              {scanning
                ? 'Scanning pages...'
                : blankPages.length === 0
                  ? 'No blank pages detected.'
                  : `Detected ${blankPages.length} blank page(s): ${blankPages.map((p) => p + 1).join(', ')}`}
            </p>
            <DownloadButton
              onClick={handleRemove}
              disabled={working || scanning || keep.length === 0}
              label={working ? 'Saving...' : `Export ${keep.length} Non-Blank Pages`}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 12. PDF Extract Odd/Even */
export function PdfExtractOddEven({ initialFile, onStatusChange }: ToolProps) {
  const [mode, setMode] = useState<'odd' | 'even' | 'both'>('odd');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to extract odd or even pages"
      dropSubtitle="Useful for single-sided duplex scanning or alternating layouts"
    >
      {({ file, pageCount }) => {
        const handleExport = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const oddIdx = Array.from({ length: pageCount }, (_, i) => i).filter((i) => (i + 1) % 2 === 1);
            const evenIdx = Array.from({ length: pageCount }, (_, i) => i).filter((i) => (i + 1) % 2 === 0);

            const buildSubset = async (indices: number[]) => {
              const out = await PDFDocument.create();
              const copied = await out.copyPages(doc, indices);
              copied.forEach((p) => out.addPage(p));
              return out.save();
            };

            if (mode === 'odd' && oddIdx.length > 0) {
              downloadPdfBytes(await buildSubset(oddIdx), `${stripPdfExt(file.name)}-odd.pdf`);
            } else if (mode === 'even' && evenIdx.length > 0) {
              downloadPdfBytes(await buildSubset(evenIdx), `${stripPdfExt(file.name)}-even.pdf`);
            } else if (mode === 'both') {
              const zip = new JSZip();
              if (oddIdx.length > 0) zip.file(`${stripPdfExt(file.name)}-odd.pdf`, await buildSubset(oddIdx));
              if (evenIdx.length > 0) zip.file(`${stripPdfExt(file.name)}-even.pdf`, await buildSubset(evenIdx));
              downloadBlob(await zip.generateAsync({ type: 'blob' }), `${stripPdfExt(file.name)}-odd-even.zip`);
            }
            onStatusChange?.(`Extracted ${mode} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="flex gap-2">
              {(['odd', 'even', 'both'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="flex-1 h-9 rounded-lg border text-[13px] font-medium capitalize cursor-pointer"
                  style={{
                    backgroundColor: mode === m ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    borderColor: mode === m ? 'var(--accent)' : 'var(--border-hairline)',
                    color: mode === m ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {m === 'both' ? 'Both (ZIP)' : `${m} Pages`}
                </button>
              ))}
            </div>
            <DownloadButton onClick={handleExport} disabled={working} label={working ? 'Exporting...' : 'Extract & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 13. PDF Interleave */
export function PdfInterleave({ initialFile, onStatusChange }: ToolProps) {
  const [fileA, setFileA] = useState<File | null>(initialFile ?? null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [reverseB, setReverseB] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialFile) setFileA(initialFile);
  }, [initialFile]);

  const handleInterleave = async () => {
    if (!fileA || !fileB) return;
    setWorking(true);
    setError(null);
    try {
      const [{ doc: docA }, { doc: docB }] = await Promise.all([loadPdfDocument(fileA), loadPdfDocument(fileB)]);
      const out = await PDFDocument.create();
      const countA = docA.getPageCount();
      const countB = docB.getPageCount();
      const max = Math.max(countA, countB);
      for (let i = 0; i < max; i++) {
        if (i < countA) {
          const [pA] = await out.copyPages(docA, [i]);
          out.addPage(pA);
        }
        const bIdx = reverseB ? countB - 1 - i : i;
        if (bIdx >= 0 && bIdx < countB) {
          const [pB] = await out.copyPages(docB, [bIdx]);
          out.addPage(pB);
        }
      }
      downloadPdfBytes(await out.save(), 'interleaved.pdf');
      onStatusChange?.(`Interleaved ${out.getPageCount()} pages`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to interleave PDFs');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FileDropZone
          compact
          accept="application/pdf,.pdf"
          onFiles={(f) => setFileA(f[0])}
          title={fileA ? fileA.name : 'Drop PDF A (Odd pages)'}
          subtitle={fileA ? formatBytes(fileA.size) : 'First document'}
        />
        <FileDropZone
          compact
          accept="application/pdf,.pdf"
          onFiles={(f) => setFileB(f[0])}
          title={fileB ? fileB.name : 'Drop PDF B (Even pages)'}
          subtitle={fileB ? formatBytes(fileB.size) : 'Second document'}
        />
      </div>
      {error && <p className="text-[13px] text-[var(--negative)]">{error}</p>}
      <PanelCard className="space-y-3">
        <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
          <input type="checkbox" checked={reverseB} onChange={(e) => setReverseB(e.target.checked)} />
          Reverse PDF B order (ideal for duplex scanner stacks)
        </label>
        <div>
          <DownloadButton
            onClick={handleInterleave}
            disabled={!fileA || !fileB || working}
            label={working ? 'Interleaving...' : 'Interleave & Download'}
          />
        </div>
      </PanelCard>
    </div>
  );
}

/* 14. PDF N-Up */
export function PdfNUp({ initialFile, onStatusChange }: ToolProps) {
  const [nUp, setNUp] = useState<2 | 4 | 6 | 9>(2);
  const [preset, setPreset] = useState('a4');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF for N-Up imposition"
      dropSubtitle="Place 2, 4, 6, or 9 pages per sheet on A4 or Letter"
    >
      {({ file }) => {
        const handleRun = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const base = PAGE_PRESETS[preset] ?? PAGE_PRESETS.a4;
            const sheetW = nUp === 2 || nUp === 6 ? base.height : base.width;
            const sheetH = nUp === 2 || nUp === 6 ? base.width : base.height;
            const cols = nUp === 2 ? 2 : nUp === 4 ? 2 : nUp === 6 ? 3 : 3;
            const rows = nUp === 2 ? 1 : nUp === 4 ? 2 : nUp === 6 ? 2 : 3;
            const margin = 16;
            const cellW = (sheetW - margin * (cols + 1)) / cols;
            const cellH = (sheetH - margin * (rows + 1)) / rows;

            const embedded = await out.embedPages(doc.getPages());
            for (let i = 0; i < embedded.length; i += nUp) {
              const sheet = out.addPage([sheetW, sheetH]);
              for (let j = 0; j < nUp && i + j < embedded.length; j++) {
                const ep = embedded[i + j];
                const col = j % cols;
                const row = Math.floor(j / cols);
                const scale = Math.min(cellW / ep.width, cellH / ep.height);
                const drawW = ep.width * scale;
                const drawH = ep.height * scale;
                const x = margin + col * (cellW + margin) + (cellW - drawW) / 2;
                const y = sheetH - margin - (row + 1) * cellH - row * margin + (cellH - drawH) / 2;
                sheet.drawPage(ep, { x, y, width: drawW, height: drawH });
              }
            }
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-${nUp}up.pdf`);
            onStatusChange?.(`Created ${nUp}-up PDF (${out.getPageCount()} sheets)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Pages per sheet</FieldLabel>
                <div className="flex gap-1.5">
                  {([2, 4, 6, 9] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNUp(n)}
                      className="flex-1 h-9 rounded-lg border text-[13px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: nUp === n ? 'var(--accent-soft)' : 'var(--bg-raised)',
                        borderColor: nUp === n ? 'var(--accent)' : 'var(--border-hairline)',
                        color: nUp === n ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      {n}-up
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <FieldLabel>Sheet size</FieldLabel>
                <select
                  value={preset}
                  onChange={(e) => setPreset(e.target.value)}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  {Object.entries(PAGE_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <DownloadButton onClick={handleRun} disabled={working} label={working ? 'Building...' : `Export ${nUp}-Up PDF`} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 15. PDF Booklet */
export function PdfBooklet({ initialFile, onStatusChange }: ToolProps) {
  const [preset, setPreset] = useState('a4');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to create a saddle-stitch booklet"
      dropSubtitle="Imposes pages 2-up in booklet order ready for double-sided printing"
    >
      {({ file, pageCount }) => {
        const padded = Math.ceil(pageCount / 4) * 4;

        const handleRun = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const base = PAGE_PRESETS[preset] ?? PAGE_PRESETS.a4;
            const sheetW = base.height;
            const sheetH = base.width;
            const halfW = sheetW / 2;
            const embedded = await out.embedPages(doc.getPages());

            // Booklet order for 0..padded-1
            for (let i = 0; i < padded / 2; i++) {
              const leftIdx = i % 2 === 0 ? padded - 1 - i : i;
              const rightIdx = i % 2 === 0 ? i : padded - 1 - i;
              const sheet = out.addPage([sheetW, sheetH]);
              const drawSlot = (idx: number, slotX: number) => {
                if (idx >= embedded.length) return;
                const ep = embedded[idx];
                const scale = Math.min((halfW - 24) / ep.width, (sheetH - 24) / ep.height);
                const w = ep.width * scale;
                const h = ep.height * scale;
                sheet.drawPage(ep, {
                  x: slotX + (halfW - w) / 2,
                  y: (sheetH - h) / 2,
                  width: w,
                  height: h,
                });
              };
              drawSlot(leftIdx, 0);
              drawSlot(rightIdx, halfW);
            }
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-booklet.pdf`);
            onStatusChange?.(`Created booklet (${out.getPageCount()} sheets)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              {pageCount} pages → padded to {padded} pages ({padded / 2} landscape sheets).
            </p>
            <div>
              <FieldLabel>Sheet size</FieldLabel>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                {Object.entries(PAGE_PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <DownloadButton onClick={handleRun} disabled={working} label={working ? 'Imposing...' : 'Export Booklet PDF'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 16. PDF Crop */
export function PdfCrop({ initialFile, onStatusChange }: ToolProps) {
  const [top, setTop] = useState('20');
  const [right, setRight] = useState('20');
  const [bottom, setBottom] = useState('20');
  const [left, setLeft] = useState('20');
  const [range, setRange] = useState('');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to crop pages"
      dropSubtitle="Trim page edges by setting top, right, bottom, and left crop insets (pt)"
    >
      {({ file, pageCount }) => {
        const handleCrop = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const indices = range.trim()
              ? parseOrderedPageList(range, pageCount)
              : Array.from({ length: pageCount }, (_, i) => i);
            const t = Number(top) || 0;
            const r = Number(right) || 0;
            const b = Number(bottom) || 0;
            const l = Number(left) || 0;

            for (const idx of indices) {
              const page = doc.getPage(idx);
              const { width, height } = page.getSize();
              const newW = Math.max(20, width - l - r);
              const newH = Math.max(20, height - t - b);
              page.setCropBox(l, b, newW, newH);
              page.setMediaBox(l, b, newW, newH);
            }
            downloadPdfBytes(await doc.save(), `${stripPdfExt(file.name)}-cropped.pdf`);
            onStatusChange?.(`Cropped ${indices.length} page(s)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div><FieldLabel>Top (pt)</FieldLabel><PdfInput type="number" value={top} onChange={setTop} /></div>
              <div><FieldLabel>Right (pt)</FieldLabel><PdfInput type="number" value={right} onChange={setRight} /></div>
              <div><FieldLabel>Bottom (pt)</FieldLabel><PdfInput type="number" value={bottom} onChange={setBottom} /></div>
              <div><FieldLabel>Left (pt)</FieldLabel><PdfInput type="number" value={left} onChange={setLeft} /></div>
            </div>
            <div>
              <FieldLabel>Page range (blank = all pages)</FieldLabel>
              <PdfInput value={range} onChange={setRange} placeholder={`1-${pageCount}`} />
            </div>
            <DownloadButton onClick={handleCrop} disabled={working} label={working ? 'Cropping...' : 'Crop & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 17. PDF Resize */
export function PdfResize({ initialFile, onStatusChange }: ToolProps) {
  const [preset, setPreset] = useState('a4');
  const [fitMode, setFitMode] = useState<'contain' | 'stretch'>('contain');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to resize pages"
      dropSubtitle="Scale pages to A4, Letter, Legal, A3, or A5 dimensions"
    >
      {({ file }) => {
        const handleResize = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const target = PAGE_PRESETS[preset] ?? PAGE_PRESETS.a4;
            const embedded = await out.embedPages(doc.getPages());
            for (const ep of embedded) {
              const page = out.addPage([target.width, target.height]);
              if (fitMode === 'stretch') {
                page.drawPage(ep, { x: 0, y: 0, width: target.width, height: target.height });
              } else {
                const scale = Math.min(target.width / ep.width, target.height / ep.height);
                const w = ep.width * scale;
                const h = ep.height * scale;
                page.drawPage(ep, {
                  x: (target.width - w) / 2,
                  y: (target.height - h) / 2,
                  width: w,
                  height: h,
                });
              }
            }
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-${preset}.pdf`);
            onStatusChange?.(`Resized ${embedded.length} pages to ${preset.toUpperCase()}`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Target page size</FieldLabel>
                <select
                  value={preset}
                  onChange={(e) => setPreset(e.target.value)}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  {Object.entries(PAGE_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel>Scaling mode</FieldLabel>
                <select
                  value={fitMode}
                  onChange={(e) => setFitMode(e.target.value as 'contain' | 'stretch')}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="contain">Fit proportionally (centered)</option>
                  <option value="stretch">Stretch to fill</option>
                </select>
              </div>
            </div>
            <DownloadButton onClick={handleResize} disabled={working} label={working ? 'Resizing...' : 'Resize & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 18. PDF Margins */
export function PdfMargins({ initialFile, onStatusChange }: ToolProps) {
  const [top, setTop] = useState('36');
  const [right, setRight] = useState('36');
  const [bottom, setBottom] = useState('36');
  const [left, setLeft] = useState('36');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to add page margins"
      dropSubtitle="Expand canvas around every page by custom margin values (pt)"
    >
      {({ file }) => {
        const handleApply = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const out = await PDFDocument.create();
            const t = Number(top) || 0;
            const r = Number(right) || 0;
            const b = Number(bottom) || 0;
            const l = Number(left) || 0;
            const embedded = await out.embedPages(doc.getPages());
            for (const ep of embedded) {
              const page = out.addPage([ep.width + l + r, ep.height + t + b]);
              page.drawPage(ep, { x: l, y: b, width: ep.width, height: ep.height });
            }
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-margins.pdf`);
            onStatusChange?.(`Added margins to ${embedded.length} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div><FieldLabel>Top (pt)</FieldLabel><PdfInput type="number" value={top} onChange={setTop} /></div>
              <div><FieldLabel>Right (pt)</FieldLabel><PdfInput type="number" value={right} onChange={setRight} /></div>
              <div><FieldLabel>Bottom (pt)</FieldLabel><PdfInput type="number" value={bottom} onChange={setBottom} /></div>
              <div><FieldLabel>Left (pt)</FieldLabel><PdfInput type="number" value={left} onChange={setLeft} /></div>
            </div>
            <DownloadButton onClick={handleApply} disabled={working} label={working ? 'Applying...' : 'Add Margins & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}
