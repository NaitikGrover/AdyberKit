import { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import { downloadBlob, loadPdfDocument, ptsToInches, ptsToMm } from './helpers';
import {
  bytesToLatin1,
  extractAllText,
  inspectPdfStructure,
  renderPdfPageToCanvas,
  type PdfInspectionReport,
} from './pdfEngine';
import { PdfPageCanvas, SinglePdfShell } from './PdfShared';

/* 1. PDF Size Analyzer */
export function PdfSizeAnalyzer({ initialFile, onStatusChange }: ToolProps) {
  const [report, setReport] = useState<PdfInspectionReport | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to analyze file size breakdown"
      dropSubtitle="Inspect bytes used by embedded images, fonts, content streams, and structure"
      onLoaded={({ doc, rawBytes }) => setReport(inspectPdfStructure(doc, rawBytes))}
    >
      {({ file }) =>
        report && (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Total Size</div>
                <div className="text-[14px] font-semibold tabular-nums">{formatBytes(file.size)}</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Images ({report.objectBreakdown.images})</div>
                <div className="text-[14px] font-semibold tabular-nums">{formatBytes(report.objectBreakdown.imageBytes)}</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Fonts ({report.objectBreakdown.fonts})</div>
                <div className="text-[14px] font-semibold tabular-nums">{formatBytes(report.objectBreakdown.fontBytes)}</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Streams</div>
                <div className="text-[14px] font-semibold tabular-nums">{formatBytes(report.objectBreakdown.streamBytes)}</div>
              </div>
            </div>
            <div className="space-y-2 text-[12px]">
              {[
                { label: 'Embedded Images', bytes: report.objectBreakdown.imageBytes },
                { label: 'Embedded Fonts', bytes: report.objectBreakdown.fontBytes },
                {
                  label: 'Content & Other Streams',
                  bytes: Math.max(
                    0,
                    report.objectBreakdown.streamBytes - report.objectBreakdown.imageBytes - report.objectBreakdown.fontBytes
                  ),
                },
                { label: 'XRef, Catalog & Metadata', bytes: Math.max(0, file.size - report.objectBreakdown.streamBytes) },
              ].map((row) => {
                const pct = file.size > 0 ? Math.min(100, (row.bytes / file.size) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--text-primary)' }}>{row.label}</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {formatBytes(row.bytes)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)' }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </PanelCard>
        )
      }
    </SinglePdfShell>
  );
}

/* 2. PDF Compare */
export function PdfCompare({ initialFile, onStatusChange }: ToolProps) {
  const [fileA, setFileA] = useState<File | null>(initialFile ?? null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [pixelDiffPct, setPixelDiffPct] = useState<number | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    if (initialFile) setFileA(initialFile);
  }, [initialFile]);

  const handleCompare = async () => {
    if (!fileA || !fileB) return;
    setComparing(true);
    try {
      const [{ doc: docA }, { doc: docB }] = await Promise.all([loadPdfDocument(fileA), loadPdfDocument(fileB)]);
      const textA = extractAllText(docA);
      const textB = extractAllText(docB);
      const maxPages = Math.max(docA.getPageCount(), docB.getPageCount());
      const lines: string[] = [
        `File A: ${fileA.name} (${docA.getPageCount()} pages, ${formatBytes(fileA.size)})`,
        `File B: ${fileB.name} (${docB.getPageCount()} pages, ${formatBytes(fileB.size)})`,
        '',
      ];
      for (let i = 0; i < maxPages; i++) {
        const ta = (textA[i] ?? '').trim();
        const tb = (textB[i] ?? '').trim();
        if (i >= docA.getPageCount()) lines.push(`Page ${i + 1}: Only in File B`);
        else if (i >= docB.getPageCount()) lines.push(`Page ${i + 1}: Only in File A`);
        else if (ta === tb) lines.push(`Page ${i + 1}: Text identical`);
        else lines.push(`Page ${i + 1}: Text differs (${ta.length} vs ${tb.length} chars)`);
      }

      // Visual pixel diff on Page 1
      if (docA.getPageCount() > 0 && docB.getPageCount() > 0) {
        const [cA, cB] = await Promise.all([renderPdfPageToCanvas(docA, 0, 0.6), renderPdfPageToCanvas(docB, 0, 0.6)]);
        const w = Math.min(cA.width, cB.width);
        const h = Math.min(cA.height, cB.height);
        const dA = cA.getContext('2d')!.getImageData(0, 0, w, h).data;
        const dB = cB.getContext('2d')!.getImageData(0, 0, w, h).data;
        let diff = 0;
        const total = w * h;
        for (let p = 0; p < total * 4; p += 4) {
          if (Math.abs(dA[p] - dB[p]) > 15 || Math.abs(dA[p + 1] - dB[p + 1]) > 15 || Math.abs(dA[p + 2] - dB[p + 2]) > 15) {
            diff++;
          }
        }
        setPixelDiffPct((diff / total) * 100);
      }

      setSummary(lines.join('\n'));
      onStatusChange?.('Compared two PDFs');
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FileDropZone
          compact
          accept="application/pdf,.pdf"
          onFiles={(f) => setFileA(f[0])}
          title={fileA ? fileA.name : 'Drop Original PDF (A)'}
          subtitle={fileA ? formatBytes(fileA.size) : 'First document'}
        />
        <FileDropZone
          compact
          accept="application/pdf,.pdf"
          onFiles={(f) => setFileB(f[0])}
          title={fileB ? fileB.name : 'Drop Modified PDF (B)'}
          subtitle={fileB ? formatBytes(fileB.size) : 'Second document'}
        />
      </div>
      <DownloadButton onClick={handleCompare} disabled={!fileA || !fileB || comparing} label={comparing ? 'Comparing...' : 'Compare PDFs'} />
      {summary && (
        <PanelCard className="space-y-2">
          {pixelDiffPct !== null && (
            <p className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Page 1 Visual Pixel Difference: <strong>{pixelDiffPct.toFixed(2)}%</strong>
            </p>
          )}
          <pre className="text-[12px] font-mono-code whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
            {summary}
          </pre>
        </PanelCard>
      )}
    </div>
  );
}

/* 3. PDF Structure */
export function PdfStructure({ initialFile, onStatusChange }: ToolProps) {
  const [report, setReport] = useState<PdfInspectionReport | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to inspect internal structure"
      dropSubtitle="Shows indirect object counts, catalog info, fonts, images, and streams"
      onLoaded={({ doc, rawBytes }) => setReport(inspectPdfStructure(doc, rawBytes))}
    >
      {() =>
        report && (
          <PanelCard className="space-y-3 max-w-xl">
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              <div>PDF Version: <strong>{report.version}</strong></div>
              <div>Pages: <strong>{report.pageCount}</strong></div>
              <div>Total Indirect Objects: <strong>{report.objectCount}</strong></div>
              <div>Encrypted: <strong>{report.isEncrypted ? 'Yes' : 'No'}</strong></div>
              <div>Font Objects: <strong>{report.objectBreakdown.fonts}</strong></div>
              <div>Image XObjects: <strong>{report.objectBreakdown.images}</strong></div>
              <div>Content Streams: <strong>{report.objectBreakdown.contentStreams}</strong></div>
              <div>Attachments: <strong>{report.attachments.length}</strong></div>
            </div>
          </PanelCard>
        )
      }
    </SinglePdfShell>
  );
}

/* 4. PDF Page Counter (Batch) */
export function PdfPageCounter({ initialFile, onStatusChange }: ToolProps) {
  const [rows, setRows] = useState<Array<{ name: string; pages: number; size: number }>>([]);

  const addFiles = async (files: File[]) => {
    const next: Array<{ name: string; pages: number; size: number }> = [];
    for (const f of files) {
      try {
        const { doc } = await loadPdfDocument(f);
        next.push({ name: f.name, pages: doc.getPageCount(), size: f.size });
      } catch {
        // ignore invalid
      }
    }
    if (next.length > 0) {
      setRows((prev) => {
        const all = [...prev, ...next];
        const sum = all.reduce((a, b) => a + b.pages, 0);
        onStatusChange?.(`${all.length} PDF(s) · ${sum} total pages`);
        return all;
      });
    }
  };

  useEffect(() => {
    if (initialFile) void addFiles([initialFile]);
  }, [initialFile]);

  const totalPages = rows.reduce((a, b) => a + b.pages, 0);

  return (
    <div className="space-y-4 max-w-xl">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple
        compact={rows.length > 0}
        onFiles={addFiles}
        title="Drop one or more PDFs to count pages"
        subtitle="Batch-counts pages across multiple PDF files locally"
      />
      {rows.length > 0 && (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between text-[13px] font-semibold">
            <span>{rows.length} file(s) · {totalPages} total pages</span>
            <button type="button" onClick={() => setRows([])} className="text-[12px] font-normal text-[var(--text-muted)] cursor-pointer">
              Clear
            </button>
          </div>
          <div className="space-y-1.5">
            {rows.map((r, i) => (
              <div key={`${r.name}-${i}`} className="flex justify-between text-[12px] px-2.5 py-1.5 rounded border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <span className="truncate">{r.name}</span>
                <span className="tabular-nums shrink-0 ml-2">{r.pages} pages · {formatBytes(r.size)}</span>
              </div>
            ))}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

/* 5. PDF Page Dimensions */
export function PdfPageDimensions({ initialFile, onStatusChange }: ToolProps) {
  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to inspect page dimensions"
      dropSubtitle="Shows width, height (pt, mm, in), orientation, and rotation for every page"
    >
      {({ doc }) => {
        const pages = doc.getPages();
        return (
          <PanelCard className="space-y-2 max-w-2xl">
            <div className="max-h-96 overflow-y-auto space-y-1.5">
              {pages.map((p, idx) => {
                const { width, height } = p.getSize();
                const rot = p.getRotation().angle;
                const orient = Math.abs(width - height) < 1 ? 'Square' : width > height ? 'Landscape' : 'Portrait';
                return (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-[12px] tabular-nums"
                    style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}
                  >
                    <span className="font-medium">Page {idx + 1}</span>
                    <span>
                      {width.toFixed(1)} × {height.toFixed(1)} pt ({ptsToMm(width)} × {ptsToMm(height)} mm · {ptsToInches(width)} × {ptsToInches(height)} in)
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {orient} · {rot}°
                    </span>
                  </div>
                );
              })}
            </div>
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 6. PDF Version */
export function PdfVersion({ initialFile, onStatusChange }: ToolProps) {
  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to check PDF version & header"
      dropSubtitle="Inspects %PDF-x.y header, linearization, encryption, and producer"
    >
      {({ doc, rawBytes }) => {
        const head = bytesToLatin1(new Uint8Array(rawBytes.slice(0, 1024)));
        const ver = head.match(/%PDF-(\d+\.\d+)/)?.[1] ?? 'Unknown';
        const linearized = head.includes('/Linearized');

        return (
          <PanelCard className="space-y-2 max-w-xl text-[13px]">
            <div>PDF Specification Version: <strong>PDF {ver}</strong></div>
            <div>Linearized (Fast Web View): <strong>{linearized ? 'Yes' : 'No'}</strong></div>
            <div>Encrypted: <strong>{doc.isEncrypted ? 'Yes' : 'No'}</strong></div>
            <div>Creator: <strong>{doc.getCreator() || '(none)'}</strong></div>
            <div>Producer: <strong>{doc.getProducer() || '(none)'}</strong></div>
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 7. PDF Fonts */
export function PdfFonts({ initialFile, onStatusChange }: ToolProps) {
  const [report, setReport] = useState<PdfInspectionReport | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to list embedded & referenced fonts"
      dropSubtitle="Inspects BaseFont, Subtype, and Encoding across all Font objects"
      onLoaded={({ doc, rawBytes }) => setReport(inspectPdfStructure(doc, rawBytes))}
    >
      {() =>
        report && (
          <PanelCard className="space-y-2 max-w-xl">
            {report.fonts.length === 0 ? (
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>No Font dictionaries found.</p>
            ) : (
              report.fonts.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex justify-between px-3 py-2 rounded border text-[12px]" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                  <span className="font-mono-code font-medium">{f.name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{f.subtype} · {f.encoding}</span>
                </div>
              ))
            )}
          </PanelCard>
        )
      }
    </SinglePdfShell>
  );
}

/* 8. PDF Attachments */
export function PdfAttachments({ initialFile, onStatusChange }: ToolProps) {
  const [report, setReport] = useState<PdfInspectionReport | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to inspect & extract attachments"
      dropSubtitle="Finds embedded Filespec streams inside the PDF"
      onLoaded={({ doc, rawBytes }) => setReport(inspectPdfStructure(doc, rawBytes))}
    >
      {() =>
        report && (
          <PanelCard className="space-y-2 max-w-xl">
            {report.attachments.length === 0 ? (
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>No embedded file attachments found in this PDF.</p>
            ) : (
              report.attachments.map((att, i) => (
                <div key={`${att.name}-${i}`} className="flex items-center justify-between px-3 py-2 rounded border text-[12px]" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                  <span>{att.name} ({formatBytes(att.size)})</span>
                  <button
                    type="button"
                    onClick={() => {
                      const copy = new Uint8Array(att.data);
                      downloadBlob(new Blob([copy.buffer]), att.name);
                    }}
                    className="text-[var(--accent)] font-medium cursor-pointer"
                  >
                    Download
                  </button>
                </div>
              ))
            )}
          </PanelCard>
        )
      }
    </SinglePdfShell>
  );
}

/* 9. PDF Color Space */
export function PdfColorSpace({ initialFile, onStatusChange }: ToolProps) {
  const [report, setReport] = useState<PdfInspectionReport | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to inspect color spaces"
      dropSubtitle="Detects DeviceRGB, DeviceCMYK, DeviceGray, ICCBased, and Indexed color spaces"
      onLoaded={({ doc, rawBytes }) => setReport(inspectPdfStructure(doc, rawBytes))}
    >
      {() =>
        report && (
          <PanelCard className="space-y-2 max-w-xl">
            <FieldLabel>Detected Color Spaces</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {report.colorSpaces.map((cs) => (
                <span key={cs} className="px-3 py-1 rounded-full border text-[12px] font-mono-code" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                  {cs}
                </span>
              ))}
            </div>
          </PanelCard>
        )
      }
    </SinglePdfShell>
  );
}

/* 10. PDF Word Counter */
export function PdfWordCounter({ initialFile, onStatusChange }: ToolProps) {
  const [stats, setStats] = useState<{
    words: number;
    chars: number;
    charsNoSpace: number;
    lines: number;
    perPage: number[];
    fullText: string;
  } | null>(null);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to count words & characters"
      dropSubtitle="Extracts text from every page and computes word, character, and reading time stats"
      onLoaded={({ doc }) => {
        const pages = extractAllText(doc);
        const perPage = pages.map((t) => (t.trim() ? t.trim().split(/\s+/).length : 0));
        const fullText = pages.join('\n');
        const words = perPage.reduce((a, b) => a + b, 0);
        const chars = fullText.length;
        const charsNoSpace = fullText.replace(/\s/g, '').length;
        const lines = fullText ? fullText.split(/\r?\n/).length : 0;
        setStats({ words, chars, charsNoSpace, lines, perPage, fullText });
        onStatusChange?.(`${words.toLocaleString()} words across ${pages.length} pages`);
      }}
    >
      {() =>
        stats && (
          <PanelCard className="space-y-4 max-w-xl">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Words</div>
                <div className="text-[16px] font-semibold tabular-nums">{stats.words.toLocaleString()}</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Characters</div>
                <div className="text-[16px] font-semibold tabular-nums">{stats.chars.toLocaleString()}</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>No Spaces</div>
                <div className="text-[16px] font-semibold tabular-nums">{stats.charsNoSpace.toLocaleString()}</div>
              </div>
              <div className="p-2.5 rounded-lg border" style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-raised)' }}>
                <div style={{ color: 'var(--text-muted)' }}>Read Time</div>
                <div className="text-[16px] font-semibold tabular-nums">{Math.max(1, Math.ceil(stats.words / 225))} min</div>
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1 text-[12px]">
              {stats.perPage.map((cnt, i) => (
                <div key={i} className="flex justify-between px-2.5 py-1 rounded border" style={{ borderColor: 'var(--border-hairline)' }}>
                  <span>Page {i + 1}</span>
                  <span className="tabular-nums">{cnt.toLocaleString()} words</span>
                </div>
              ))}
            </div>
            <CopyButton text={stats.fullText} label="Copy Extracted Text" />
          </PanelCard>
        )
      }
    </SinglePdfShell>
  );
}

/* 11. PDF Presentation Mode */
function PdfPresentationBody({ doc, pageCount }: { doc: Awaited<ReturnType<typeof loadPdfDocument>>['doc']; pageCount: number }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const cur = Math.min(slideIdx, pageCount - 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setSlideIdx((p) => Math.min(pageCount - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pageCount]);

  return (
    <PanelCard className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={cur === 0}
            onClick={() => setSlideIdx((p) => Math.max(0, p - 1))}
            className="h-8 px-3 rounded-lg border text-[12px] disabled:opacity-40 cursor-pointer"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            Previous
          </button>
          <span className="text-[13px] tabular-nums">
            Slide {cur + 1} / {pageCount}
          </span>
          <button
            type="button"
            disabled={cur >= pageCount - 1}
            onClick={() => setSlideIdx((p) => Math.min(pageCount - 1, p + 1))}
            className="h-8 px-3 rounded-lg border text-[12px] disabled:opacity-40 cursor-pointer"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            Next
          </button>
        </div>
        <button
          type="button"
          onClick={() => stageRef.current?.requestFullscreen?.()}
          className="h-8 px-3 rounded-lg border text-[12px] inline-flex items-center gap-1.5 cursor-pointer"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <Maximize2 size={14} /> Fullscreen
        </button>
      </div>
      <div ref={stageRef} className="flex items-center justify-center bg-neutral-900 rounded-lg p-4 min-h-[420px]">
        <PdfPageCanvas doc={doc} pageIndex={cur} scale={1.5} />
      </div>
    </PanelCard>
  );
}

export function PdfPresentation({ initialFile, onStatusChange }: ToolProps) {
  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to present as a slideshow"
      dropSubtitle="Use arrow keys or buttons to navigate slides, with fullscreen support"
    >
      {({ doc, pageCount }) => <PdfPresentationBody doc={doc} pageCount={pageCount} />}
    </SinglePdfShell>
  );
}
