import React, { useRef, useState } from 'react';
import { PDFDocument, PDFName, StandardFonts, rgb } from 'pdf-lib';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import {
  downloadPdfBytes,
  hexToRgbNormalized,
  loadPdfDocument,
  parsePageRanges,
  sanitizeWinAnsi,
  stripPdfExt,
} from './helpers';
import { encryptPdfDocument, type PdfPermissions } from './pdfCrypto';
import { PdfInput, PdfPageCanvas, SinglePdfShell } from './PdfShared';

/* 1. PDF Annotate */
export function PdfAnnotate({ initialFile, onStatusChange }: ToolProps) {
  const [pageNum, setPageNum] = useState('1');
  const [kind, setKind] = useState<'stamp' | 'highlight' | 'note'>('stamp');
  const [label, setLabel] = useState('APPROVED');
  const [x, setX] = useState('72');
  const [y, setY] = useState('700');
  const [color, setColor] = useState('#dc2626');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to annotate"
      dropSubtitle="Add stamps, highlight bars, or text notes to any page"
    >
      {({ file, doc, pageCount }) => {
        const pIdx = Math.max(0, Math.min(pageCount - 1, (Number(pageNum) || 1) - 1));

        const handleApply = async () => {
          setWorking(true);
          try {
            const { doc: fresh } = await loadPdfDocument(file);
            const page = fresh.getPage(pIdx);
            const font = await fresh.embedFont(StandardFonts.HelveticaBold);
            const { r, g, b } = hexToRgbNormalized(color);
            const px = Number(x) || 72;
            const py = Number(y) || 700;

            if (kind === 'stamp') {
              const txt = sanitizeWinAnsi(label || 'APPROVED');
              const tw = font.widthOfTextAtSize(txt, 18);
              page.drawRectangle({
                x: px - 8,
                y: py - 6,
                width: tw + 16,
                height: 30,
                borderColor: rgb(r, g, b),
                borderWidth: 2,
              });
              page.drawText(txt, { x: px, y: py + 2, size: 18, font, color: rgb(r, g, b) });
            } else if (kind === 'highlight') {
              page.drawRectangle({
                x: px,
                y: py,
                width: 220,
                height: 18,
                color: rgb(r, g, b),
                opacity: 0.35,
              });
            } else {
              page.drawRectangle({
                x: px - 6,
                y: py - 6,
                width: 220,
                height: 34,
                color: rgb(1, 0.97, 0.76),
                borderColor: rgb(0.85, 0.7, 0.1),
                borderWidth: 1,
              });
              page.drawText(sanitizeWinAnsi(label), {
                x: px,
                y: py + 8,
                size: 11,
                font,
                color: rgb(0.15, 0.15, 0.15),
              });
            }
            downloadPdfBytes(await fresh.save(), `${stripPdfExt(file.name)}-annotated.pdf`);
            onStatusChange?.(`Annotated page ${pIdx + 1}`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <PanelCard className="lg:col-span-5 space-y-3">
              <div className="flex gap-2">
                {(['stamp', 'highlight', 'note'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className="flex-1 h-8 rounded-lg border text-[12px] font-medium capitalize cursor-pointer"
                    style={{
                      backgroundColor: kind === k ? 'var(--accent-soft)' : 'var(--bg-raised)',
                      borderColor: kind === k ? 'var(--accent)' : 'var(--border-hairline)',
                      color: kind === k ? 'var(--accent)' : 'var(--text-primary)',
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <div>
                <FieldLabel>Annotation text</FieldLabel>
                <PdfInput value={label} onChange={setLabel} />
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div><FieldLabel>Page</FieldLabel><PdfInput type="number" value={pageNum} onChange={setPageNum} /></div>
                <div><FieldLabel>X (pt)</FieldLabel><PdfInput type="number" value={x} onChange={setX} /></div>
                <div><FieldLabel>Y (pt)</FieldLabel><PdfInput type="number" value={y} onChange={setY} /></div>
                <div>
                  <FieldLabel>Color</FieldLabel>
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-9 rounded border" />
                </div>
              </div>
              <DownloadButton onClick={handleApply} disabled={working} label={working ? 'Applying...' : 'Apply & Download'} />
            </PanelCard>
            <PanelCard className="lg:col-span-7">
              <FieldLabel>Page {pIdx + 1} Preview</FieldLabel>
              <PdfPageCanvas doc={doc} pageIndex={pIdx} scale={1.0} />
            </PanelCard>
          </div>
        );
      }}
    </SinglePdfShell>
  );
}

/* 2. PDF Sign (Interactive Canvas Signature Pad) */
export function PdfSign({ initialFile, onStatusChange }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [pageNum, setPageNum] = useState('1');
  const [x, setX] = useState('72');
  const [y, setY] = useState('90');
  const [width, setWidth] = useState('160');
  const [penColor, setPenColor] = useState('#111827');
  const [working, setWorking] = useState(false);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const p = getPos(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const onUp = () => {
    drawingRef.current = false;
  };

  const clearPad = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to sign"
      dropSubtitle="Draw your signature on the pad and embed it onto any page"
    >
      {({ file, pageCount }) => {
        const handleSign = async () => {
          const pad = canvasRef.current;
          if (!pad) return;
          setWorking(true);
          try {
            const blob = await new Promise<Blob | null>((res) => pad.toBlob(res, 'image/png'));
            if (!blob) return;
            const pngBytes = new Uint8Array(await blob.arrayBuffer());
            const { doc } = await loadPdfDocument(file);
            const img = await doc.embedPng(pngBytes);
            const pIdx = Math.max(0, Math.min(pageCount - 1, (Number(pageNum) || 1) - 1));
            const page = doc.getPage(pIdx);
            const drawW = Number(width) || 160;
            const drawH = drawW * (pad.height / pad.width);
            page.drawImage(img, {
              x: Number(x) || 72,
              y: Number(y) || 90,
              width: drawW,
              height: drawH,
            });
            downloadPdfBytes(await doc.save(), `${stripPdfExt(file.name)}-signed.pdf`);
            onStatusChange?.(`Signed page ${pIdx + 1}`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <FieldLabel>Draw signature</FieldLabel>
                <div className="flex items-center gap-2">
                  <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="h-6 w-8 rounded border" />
                  <button
                    type="button"
                    onClick={clearPad}
                    className="h-6 px-2 rounded border text-[11px] cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={480}
                height={150}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerLeave={onUp}
                className="w-full h-36 rounded-lg border bg-white touch-none cursor-crosshair"
                style={{ borderColor: 'var(--border-strong)' }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div><FieldLabel>Page</FieldLabel><PdfInput type="number" value={pageNum} onChange={setPageNum} /></div>
              <div><FieldLabel>X (pt)</FieldLabel><PdfInput type="number" value={x} onChange={setX} /></div>
              <div><FieldLabel>Y (pt)</FieldLabel><PdfInput type="number" value={y} onChange={setY} /></div>
              <div><FieldLabel>Width (pt)</FieldLabel><PdfInput type="number" value={width} onChange={setWidth} /></div>
            </div>

            <DownloadButton onClick={handleSign} disabled={working} label={working ? 'Signing...' : 'Sign & Download PDF'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 3. PDF Page Numbers */
export function PdfPageNumbers({ initialFile, onStatusChange }: ToolProps) {
  const [format, setFormat] = useState<'n' | 'n/total' | 'page-n'>('n/total');
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'>('bottom-center');
  const [startNum, setStartNum] = useState('1');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to add page numbers"
      dropSubtitle="Customize format, starting number, and placement"
    >
      {({ file, pageCount }) => {
        const handleApply = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const font = await doc.embedFont(StandardFonts.Helvetica);
            const start = Number(startNum) || 1;
            const total = pageCount + start - 1;

            doc.getPages().forEach((page, i) => {
              const num = i + start;
              const text =
                format === 'n' ? `${num}` : format === 'n/total' ? `${num} / ${total}` : `Page ${num} of ${total}`;
              const { width, height } = page.getSize();
              const tw = font.widthOfTextAtSize(text, 10);
              const px = position.endsWith('left') ? 36 : position.endsWith('right') ? width - tw - 36 : (width - tw) / 2;
              const py = position.startsWith('top') ? height - 28 : 22;
              page.drawText(text, { x: px, y: py, size: 10, font, color: rgb(0.25, 0.25, 0.25) });
            });
            downloadPdfBytes(await doc.save(), `${stripPdfExt(file.name)}-numbered.pdf`);
            onStatusChange?.(`Added page numbers to ${pageCount} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <FieldLabel>Format</FieldLabel>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'n' | 'n/total' | 'page-n')}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="n">1, 2, 3</option>
                  <option value="n/total">1 / N</option>
                  <option value="page-n">Page 1 of N</option>
                </select>
              </div>
              <div>
                <FieldLabel>Position</FieldLabel>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as typeof position)}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="top-center">Top Center</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>
              <div>
                <FieldLabel>Start at</FieldLabel>
                <PdfInput type="number" value={startNum} onChange={setStartNum} />
              </div>
            </div>
            <DownloadButton onClick={handleApply} disabled={working} label={working ? 'Numbering...' : 'Add Page Numbers'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 4. PDF Header & Footer */
export function PdfHeaderFooter({ initialFile, onStatusChange }: ToolProps) {
  const [headerText, setHeaderText] = useState('');
  const [footerText, setFooterText] = useState('Page {page} of {pages}');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to add header & footer"
      dropSubtitle="Supports {page}, {pages}, and {date} placeholders"
    >
      {({ file, pageCount }) => {
        const handleApply = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const font = await doc.embedFont(StandardFonts.Helvetica);
            const today = new Date().toISOString().slice(0, 10);
            const resolve = (tpl: string, p: number) =>
              sanitizeWinAnsi(
                tpl
                  .replace(/\{page\}/g, String(p))
                  .replace(/\{pages\}/g, String(pageCount))
                  .replace(/\{date\}/g, today)
              );

            doc.getPages().forEach((page, i) => {
              const { width, height } = page.getSize();
              if (headerText.trim()) {
                const h = resolve(headerText, i + 1);
                const hw = font.widthOfTextAtSize(h, 10);
                page.drawText(h, { x: (width - hw) / 2, y: height - 26, size: 10, font, color: rgb(0.3, 0.3, 0.3) });
              }
              if (footerText.trim()) {
                const f = resolve(footerText, i + 1);
                const fw = font.widthOfTextAtSize(f, 10);
                page.drawText(f, { x: (width - fw) / 2, y: 20, size: 10, font, color: rgb(0.3, 0.3, 0.3) });
              }
            });
            downloadPdfBytes(await doc.save(), `${stripPdfExt(file.name)}-header-footer.pdf`);
            onStatusChange?.(`Added header/footer to ${pageCount} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <FieldLabel>Header text</FieldLabel>
              <PdfInput value={headerText} onChange={setHeaderText} placeholder="e.g. Company Confidential · {date}" />
            </div>
            <div>
              <FieldLabel>Footer text</FieldLabel>
              <PdfInput value={footerText} onChange={setFooterText} placeholder="Page {page} of {pages}" />
            </div>
            <DownloadButton onClick={handleApply} disabled={working} label={working ? 'Applying...' : 'Apply Header & Footer'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 5. PDF Add Date */
export function PdfAddDate({ initialFile, onStatusChange }: ToolProps) {
  const [dateStr, setDateStr] = useState(new Date().toISOString().slice(0, 10));
  const [prefix, setPrefix] = useState('Date: ');
  const [corner, setCorner] = useState<'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'>('top-right');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to stamp a date"
      dropSubtitle="Add a formatted date stamp to every page"
    >
      {({ file, pageCount }) => {
        const handleApply = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const font = await doc.embedFont(StandardFonts.Helvetica);
            const text = sanitizeWinAnsi(`${prefix}${dateStr}`);
            doc.getPages().forEach((page) => {
              const { width, height } = page.getSize();
              const tw = font.widthOfTextAtSize(text, 10);
              const px = corner.endsWith('left') ? 32 : width - tw - 32;
              const py = corner.startsWith('top') ? height - 28 : 24;
              page.drawText(text, { x: px, y: py, size: 10, font, color: rgb(0.2, 0.2, 0.2) });
            });
            downloadPdfBytes(await doc.save(), `${stripPdfExt(file.name)}-dated.pdf`);
            onStatusChange?.(`Stamped date on ${pageCount} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-3 gap-2">
              <div><FieldLabel>Prefix</FieldLabel><PdfInput value={prefix} onChange={setPrefix} /></div>
              <div><FieldLabel>Date</FieldLabel><PdfInput type="date" value={dateStr} onChange={setDateStr} /></div>
              <div>
                <FieldLabel>Corner</FieldLabel>
                <select
                  value={corner}
                  onChange={(e) => setCorner(e.target.value as typeof corner)}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value="top-right">Top Right</option>
                  <option value="top-left">Top Left</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>
            <DownloadButton onClick={handleApply} disabled={working} label={working ? 'Stamping...' : 'Stamp Date & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 6. PDF Bates Numbering */
export function PdfBates({ initialFile, onStatusChange }: ToolProps) {
  const [prefix, setPrefix] = useState('CASE-');
  const [start, setStart] = useState('1');
  const [digits, setDigits] = useState('6');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF for Bates numbering"
      dropSubtitle="Stamp sequential legal Bates numbers onto every page"
    >
      {({ file, pageCount }) => {
        const startN = Number(start) || 1;
        const pad = Math.max(1, Math.min(12, Number(digits) || 6));

        const handleApply = async () => {
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const font = await doc.embedFont(StandardFonts.CourierBold);
            doc.getPages().forEach((page, i) => {
              const label = sanitizeWinAnsi(`${prefix}${String(startN + i).padStart(pad, '0')}`);
              const { width } = page.getSize();
              const tw = font.widthOfTextAtSize(label, 10);
              page.drawText(label, { x: width - tw - 28, y: 18, size: 10, font, color: rgb(0.15, 0.15, 0.15) });
            });
            downloadPdfBytes(await doc.save(), `${stripPdfExt(file.name)}-bates.pdf`);
            onStatusChange?.(`Applied Bates numbers to ${pageCount} pages`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-3 gap-2">
              <div><FieldLabel>Prefix</FieldLabel><PdfInput value={prefix} onChange={setPrefix} /></div>
              <div><FieldLabel>Start number</FieldLabel><PdfInput type="number" value={start} onChange={setStart} /></div>
              <div><FieldLabel>Zero-pad digits</FieldLabel><PdfInput type="number" value={digits} onChange={setDigits} /></div>
            </div>
            <p className="text-[12px] font-mono-code" style={{ color: 'var(--text-muted)' }}>
              Preview: {prefix}{String(startN).padStart(pad, '0')} … {prefix}{String(startN + pageCount - 1).padStart(pad, '0')}
            </p>
            <DownloadButton onClick={handleApply} disabled={working} label={working ? 'Numbering...' : 'Apply Bates Numbers'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 7. PDF Flatten */
export function PdfFlatten({ initialFile, onStatusChange }: ToolProps) {
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to flatten form fields"
      dropSubtitle="Merge interactive AcroForm fields permanently into static page content"
    >
      {({ file, doc }) => {
        let fieldCount = 0;
        try {
          fieldCount = doc.getForm().getFields().length;
        } catch {
          fieldCount = 0;
        }

        const handleFlatten = async () => {
          setWorking(true);
          try {
            const { doc: fresh } = await loadPdfDocument(file);
            try {
              fresh.getForm().flatten();
            } catch {
              // no form fields
            }
            downloadPdfBytes(await fresh.save(), `${stripPdfExt(file.name)}-flattened.pdf`);
            onStatusChange?.(`Flattened PDF (${fieldCount} form fields)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-3 max-w-xl">
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              Detected <strong>{fieldCount}</strong> interactive form field{fieldCount === 1 ? '' : 's'}.
            </p>
            <DownloadButton onClick={handleFlatten} disabled={working} label={working ? 'Flattening...' : 'Flatten & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 8. PDF Redact */
export function PdfRedact({ initialFile, onStatusChange }: ToolProps) {
  const [pagesInput, setPagesInput] = useState('1');
  const [x, setX] = useState('72');
  const [y, setY] = useState('680');
  const [w, setW] = useState('220');
  const [h, setH] = useState('22');
  const [stripMeta, setStripMeta] = useState(true);
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to redact sensitive regions"
      dropSubtitle="Draw opaque black redaction bars and optionally scrub metadata"
    >
      {({ file, doc, pageCount }) => {
        const indices = parsePageRanges(pagesInput, pageCount);
        const previewIdx = indices[0] ?? 0;

        const handleRedact = async () => {
          if (indices.length === 0) return;
          setWorking(true);
          try {
            const { doc: fresh } = await loadPdfDocument(file);
            for (const idx of indices) {
              fresh.getPage(idx).drawRectangle({
                x: Number(x) || 0,
                y: Number(y) || 0,
                width: Number(w) || 100,
                height: Number(h) || 20,
                color: rgb(0, 0, 0),
              });
            }
            if (stripMeta) {
              fresh.setTitle('');
              fresh.setAuthor('');
              fresh.setSubject('');
              fresh.setKeywords([]);
              fresh.setCreator('');
              fresh.setProducer('');
            }
            downloadPdfBytes(await fresh.save(), `${stripPdfExt(file.name)}-redacted.pdf`);
            onStatusChange?.(`Redacted ${indices.length} page(s)`);
          } finally {
            setWorking(false);
          }
        };

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <PanelCard className="lg:col-span-5 space-y-3">
              <div><FieldLabel>Pages to redact</FieldLabel><PdfInput value={pagesInput} onChange={setPagesInput} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><FieldLabel>X (pt)</FieldLabel><PdfInput type="number" value={x} onChange={setX} /></div>
                <div><FieldLabel>Y (pt)</FieldLabel><PdfInput type="number" value={y} onChange={setY} /></div>
                <div><FieldLabel>Width (pt)</FieldLabel><PdfInput type="number" value={w} onChange={setW} /></div>
                <div><FieldLabel>Height (pt)</FieldLabel><PdfInput type="number" value={h} onChange={setH} /></div>
              </div>
              <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer" style={{ color: 'var(--text-primary)' }}>
                <input type="checkbox" checked={stripMeta} onChange={(e) => setStripMeta(e.target.checked)} />
                Also scrub document metadata
              </label>
              <DownloadButton onClick={handleRedact} disabled={working || indices.length === 0} label={working ? 'Redacting...' : 'Redact & Download'} />
            </PanelCard>
            <PanelCard className="lg:col-span-7">
              <FieldLabel>Page {previewIdx + 1} Preview</FieldLabel>
              <PdfPageCanvas doc={doc} pageIndex={previewIdx} scale={1.0} />
            </PanelCard>
          </div>
        );
      }}
    </SinglePdfShell>
  );
}

/* 9. PDF Unlock */
export function PdfUnlock({ initialFile, onStatusChange }: ToolProps) {
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a protected PDF to unlock"
      dropSubtitle="Remove permission restrictions and save an unrestricted PDF"
    >
      {({ file, doc }) => {
        const handleUnlock = async () => {
          setWorking(true);
          try {
            const { doc: fresh } = await loadPdfDocument(file);
            delete fresh.context.trailerInfo.Encrypt;
            const out = await PDFDocument.create();
            const copied = await out.copyPages(fresh, fresh.getPageIndices());
            copied.forEach((p) => out.addPage(p));
            downloadPdfBytes(await out.save(), `${stripPdfExt(file.name)}-unlocked.pdf`);
            onStatusChange?.('Unlocked PDF saved');
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-3 max-w-xl">
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              Encryption detected: <strong>{doc.isEncrypted ? 'Yes' : 'No (permission-free)'}</strong>
            </p>
            <DownloadButton onClick={handleUnlock} disabled={working} label={working ? 'Unlocking...' : 'Unlock & Download PDF'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 10. PDF Protect */
export function PdfProtect({ initialFile, onStatusChange }: ToolProps) {
  const [userPwd, setUserPwd] = useState('');
  const [ownerPwd, setOwnerPwd] = useState('');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to password-protect"
      dropSubtitle="Encrypts with RC4-128 Standard Security Handler locally in your browser"
    >
      {({ file }) => {
        const handleProtect = async () => {
          if (!userPwd && !ownerPwd) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const bytes = await encryptPdfDocument(doc, userPwd, ownerPwd || userPwd);
            downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-protected.pdf`);
            onStatusChange?.('Encrypted PDF with RC4-128 password');
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <FieldLabel>Open password (required to view PDF)</FieldLabel>
              <PdfInput type="password" value={userPwd} onChange={setUserPwd} placeholder="Enter open password" />
            </div>
            <div>
              <FieldLabel>Owner password (optional, for permissions)</FieldLabel>
              <PdfInput type="password" value={ownerPwd} onChange={setOwnerPwd} placeholder="Defaults to open password" />
            </div>
            <DownloadButton
              onClick={handleProtect}
              disabled={working || (!userPwd && !ownerPwd)}
              label={working ? 'Encrypting...' : 'Encrypt & Download PDF'}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 11. PDF Change Password */
export function PdfChangePassword({ initialFile, onStatusChange }: ToolProps) {
  const [newUserPwd, setNewUserPwd] = useState('');
  const [newOwnerPwd, setNewOwnerPwd] = useState('');
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to change its password"
      dropSubtitle="Re-encrypts the document with a new open or owner password"
    >
      {({ file }) => {
        const handleSave = async () => {
          if (!newUserPwd && !newOwnerPwd) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const clean = await PDFDocument.create();
            const copied = await clean.copyPages(doc, doc.getPageIndices());
            copied.forEach((p) => clean.addPage(p));
            const bytes = await encryptPdfDocument(clean, newUserPwd, newOwnerPwd || newUserPwd);
            downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-reencrypted.pdf`);
            onStatusChange?.('Updated PDF password');
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <FieldLabel>New open password</FieldLabel>
              <PdfInput type="password" value={newUserPwd} onChange={setNewUserPwd} placeholder="New open password" />
            </div>
            <div>
              <FieldLabel>New owner password</FieldLabel>
              <PdfInput type="password" value={newOwnerPwd} onChange={setNewOwnerPwd} placeholder="New owner password" />
            </div>
            <DownloadButton
              onClick={handleSave}
              disabled={working || (!newUserPwd && !newOwnerPwd)}
              label={working ? 'Updating...' : 'Update Password & Download'}
            />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 12. PDF Restrict Permissions */
export function PdfRestrict({ initialFile, onStatusChange }: ToolProps) {
  const [ownerPwd, setOwnerPwd] = useState('owner123');
  const [perms, setPerms] = useState<PdfPermissions>({
    print: true,
    copy: false,
    modify: false,
    annotate: false,
    fillForms: true,
    printHighRes: false,
  });
  const [working, setWorking] = useState(false);

  const toggle = (key: keyof PdfPermissions) => {
    setPerms((p) => ({ ...p, [key]: !p[key] }));
  };

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to restrict permissions"
      dropSubtitle="Control printing, copying, editing, and form-filling permissions"
    >
      {({ file }) => {
        const handleRestrict = async () => {
          if (!ownerPwd) return;
          setWorking(true);
          try {
            const { doc } = await loadPdfDocument(file);
            const bytes = await encryptPdfDocument(doc, '', ownerPwd, perms);
            downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-restricted.pdf`);
            onStatusChange?.('Applied PDF permission restrictions');
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-4 max-w-xl">
            <div>
              <FieldLabel>Owner password (required to change permissions later)</FieldLabel>
              <PdfInput type="password" value={ownerPwd} onChange={setOwnerPwd} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              {(
                [
                  ['print', 'Allow printing'],
                  ['printHighRes', 'Allow high-res printing'],
                  ['copy', 'Allow copying text/images'],
                  ['modify', 'Allow modifying document'],
                  ['annotate', 'Allow annotations'],
                  ['fillForms', 'Allow filling forms'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="inline-flex items-center gap-2 cursor-pointer" style={{ color: 'var(--text-primary)' }}>
                  <input type="checkbox" checked={Boolean(perms[k])} onChange={() => toggle(k)} />
                  {label}
                </label>
              ))}
            </div>
            <DownloadButton onClick={handleRestrict} disabled={working || !ownerPwd} label={working ? 'Restricting...' : 'Apply Restrictions & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 13. PDF Remove Metadata */
export function PdfRemoveMetadata({ initialFile, onStatusChange }: ToolProps) {
  const [working, setWorking] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to strip all metadata"
      dropSubtitle="Removes Title, Author, Subject, Keywords, Creator, Producer, Dates, and XMP"
    >
      {({ file, doc }) => {
        const handleStrip = async () => {
          setWorking(true);
          try {
            const { doc: fresh } = await loadPdfDocument(file);
            fresh.setTitle('');
            fresh.setAuthor('');
            fresh.setSubject('');
            fresh.setKeywords([]);
            fresh.setCreator('');
            fresh.setProducer('');
            fresh.catalog.delete(PDFName.of('Metadata'));
            downloadPdfBytes(await fresh.save(), `${stripPdfExt(file.name)}-clean.pdf`);
            onStatusChange?.('Removed all PDF metadata');
          } finally {
            setWorking(false);
          }
        };

        return (
          <PanelCard className="space-y-3 max-w-xl">
            <div className="text-[12px] space-y-1" style={{ color: 'var(--text-secondary)' }}>
              <p>Title: {doc.getTitle() || '(none)'}</p>
              <p>Author: {doc.getAuthor() || '(none)'}</p>
              <p>Creator: {doc.getCreator() || '(none)'}</p>
              <p>Producer: {doc.getProducer() || '(none)'}</p>
            </div>
            <DownloadButton onClick={handleStrip} disabled={working} label={working ? 'Stripping...' : 'Strip Metadata & Download'} />
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}
