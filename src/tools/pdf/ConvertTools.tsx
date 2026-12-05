import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { marked } from 'marked';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { ToolProps } from '../../types/tool';
import {
  CopyButton,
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
  downloadText,
  sanitizeWinAnsi,
  stripPdfExt,
} from './helpers';
import {
  extractAllText,
  extractEmbeddedImages,
  extractTextRunsFromContent,
  getPageContentString,
  renderPdfPageToCanvas,
  type ExtractedImage,
} from './pdfEngine';
import { PdfInput, SinglePdfShell } from './PdfShared';

/* Shared PDF -> Raster Image Converter */
function PdfToRasterTool({
  initialFile,
  onStatusChange,
  defaultFormat,
  allowFormatSelect,
  title,
}: ToolProps & {
  defaultFormat: 'png' | 'jpg' | 'webp';
  allowFormatSelect: boolean;
  title: string;
}) {
  const [format, setFormat] = useState<'png' | 'jpg' | 'webp'>(defaultFormat);
  const [scale, setScale] = useState(1.5);
  const [quality, setQuality] = useState(0.9);
  const [rendering, setRendering] = useState(false);
  const [outputs, setOutputs] = useState<Array<{ name: string; url: string; blob: Blob }>>([]);

  useEffect(() => {
    return () => {
      outputs.forEach((o) => URL.revokeObjectURL(o.url));
    };
  }, [outputs]);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle={title}
      dropSubtitle="Renders each PDF page to Canvas locally and exports images or a ZIP"
    >
      {({ file, doc, pageCount }) => {
        const mime =
          format === 'png' ? 'image/png' : format === 'jpg' ? 'image/jpeg' : 'image/webp';

        const handleRenderAll = async () => {
          setRendering(true);
          outputs.forEach((o) => URL.revokeObjectURL(o.url));
          const list: Array<{ name: string; url: string; blob: Blob }> = [];
          try {
            const base = stripPdfExt(file.name);
            for (let i = 0; i < pageCount; i++) {
              const canvas = await renderPdfPageToCanvas(doc, i, scale);
              const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, mime, quality));
              if (blob) {
                list.push({
                  name: `${base}-page-${i + 1}.${format}`,
                  url: URL.createObjectURL(blob),
                  blob,
                });
              }
            }
            setOutputs(list);
            onStatusChange?.(`Rendered ${list.length} ${format.toUpperCase()} image(s)`);
          } finally {
            setRendering(false);
          }
        };

        const handleDownloadZip = async () => {
          const zip = new JSZip();
          outputs.forEach((o) => zip.file(o.name, o.blob));
          downloadBlob(await zip.generateAsync({ type: 'blob' }), `${stripPdfExt(file.name)}-${format}.zip`);
        };

        return (
          <PanelCard className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {allowFormatSelect && (
                <div>
                  <FieldLabel>Output format</FieldLabel>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as 'png' | 'jpg' | 'webp')}
                    className="w-full h-9 px-2 rounded-lg border text-[13px]"
                    style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  >
                    <option value="png">PNG</option>
                    <option value="jpg">JPG</option>
                    <option value="webp">WebP</option>
                  </select>
                </div>
              )}
              <div>
                <FieldLabel>Scale: {scale}×</FieldLabel>
                <input type="range" min="0.75" max="3" step="0.25" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full" />
              </div>
              {format !== 'png' && (
                <div>
                  <FieldLabel>Quality: {Math.round(quality * 100)}%</FieldLabel>
                  <input type="range" min="0.3" max="1" step="0.05" value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <DownloadButton
                onClick={handleRenderAll}
                disabled={rendering}
                label={rendering ? 'Rendering...' : `Convert ${pageCount} Page(s) to ${format.toUpperCase()}`}
              />
              {outputs.length > 1 && (
                <DownloadButton onClick={handleDownloadZip} primary={false} label="Download All as ZIP" />
              )}
            </div>

            {outputs.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {outputs.map((o) => (
                  <div key={o.name} className="rounded-lg border p-2 space-y-2" style={{ borderColor: 'var(--border-hairline)' }}>
                    <img src={o.url} alt={o.name} className="w-full h-36 object-contain bg-white rounded" />
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="truncate" style={{ color: 'var(--text-secondary)' }}>{o.name}</span>
                      <button
                        type="button"
                        onClick={() => downloadBlob(o.blob, o.name)}
                        className="text-[var(--accent)] font-medium cursor-pointer shrink-0 ml-1"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

export function PdfToImages(props: ToolProps) {
  return <PdfToRasterTool {...props} defaultFormat="png" allowFormatSelect title="Drop a PDF to convert pages to images" />;
}
export function PdfToWebp(props: ToolProps) {
  return <PdfToRasterTool {...props} defaultFormat="webp" allowFormatSelect={false} title="Drop a PDF to convert to WebP" />;
}
export function PdfToJpg(props: ToolProps) {
  return <PdfToRasterTool {...props} defaultFormat="jpg" allowFormatSelect={false} title="Drop a PDF to convert to JPG" />;
}
export function PdfToPng(props: ToolProps) {
  return <PdfToRasterTool {...props} defaultFormat="png" allowFormatSelect={false} title="Drop a PDF to convert to PNG" />;
}

/* 5. Extract Embedded Images from PDF */
export function PdfImages({ initialFile, onStatusChange }: ToolProps) {
  const [images, setImages] = useState<ExtractedImage[]>([]);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.dataUrl));
    };
  }, [images]);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to extract embedded images"
      dropSubtitle="Finds and extracts JPEG and FlateDecode Image XObjects inside the PDF"
      onLoaded={async ({ doc }) => {
        setScanning(true);
        try {
          const found = await extractEmbeddedImages(doc);
          setImages(found);
          onStatusChange?.(`Found ${found.length} embedded image(s)`);
        } finally {
          setScanning(false);
        }
      }}
    >
      {({ file }) => (
        <PanelCard className="space-y-3">
          {scanning ? (
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Scanning embedded XObjects...</p>
          ) : images.length === 0 ? (
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No embedded raster Image XObjects found in this PDF. (Try PDF to Images to rasterize vector pages.)
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {images.length} embedded image(s)
                </span>
                <DownloadButton
                  onClick={async () => {
                    const zip = new JSZip();
                    images.forEach((im) => zip.file(im.name, im.blob));
                    downloadBlob(await zip.generateAsync({ type: 'blob' }), `${stripPdfExt(file.name)}-images.zip`);
                  }}
                  label="Download All (ZIP)"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((im) => (
                  <div key={im.name} className="rounded-lg border p-2 space-y-1.5" style={{ borderColor: 'var(--border-hairline)' }}>
                    <img src={im.dataUrl} alt={im.name} className="w-full h-32 object-contain bg-neutral-100 rounded" />
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-primary)' }}>{im.name}</p>
                    <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span>{im.width}×{im.height} · {formatBytes(im.size)}</span>
                      <button type="button" onClick={() => downloadBlob(im.blob, im.name)} className="text-[var(--accent)] cursor-pointer">
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </PanelCard>
      )}
    </SinglePdfShell>
  );
}

/* 6. PDF Screenshot */
export function PdfScreenshot({ initialFile, onStatusChange }: ToolProps) {
  const [pageNum, setPageNum] = useState('1');
  const [scale, setScale] = useState(2);
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [shotBlob, setShotBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to take a high-res page screenshot"
      dropSubtitle="Render any page at 1×–3× resolution and download or copy to clipboard"
    >
      {({ file, doc, pageCount }) => {
        const pIdx = Math.max(0, Math.min(pageCount - 1, (Number(pageNum) || 1) - 1));

        const capture = async () => {
          const canvas = await renderPdfPageToCanvas(doc, pIdx, scale);
          const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
          if (!blob) return;
          if (shotUrl) URL.revokeObjectURL(shotUrl);
          setShotBlob(blob);
          setShotUrl(URL.createObjectURL(blob));
          onStatusChange?.(`Captured page ${pIdx + 1} screenshot`);
        };

        const copyToClipboard = async () => {
          if (!shotBlob) return;
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': shotBlob })]);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            // clipboard image unsupported
          }
        };

        return (
          <PanelCard className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-28"><FieldLabel>Page (1–{pageCount})</FieldLabel><PdfInput type="number" value={pageNum} onChange={setPageNum} /></div>
              <div className="w-36">
                <FieldLabel>Resolution</FieldLabel>
                <select
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg border text-[13px]"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <option value={1}>1× (72 DPI)</option>
                  <option value={2}>2× (144 DPI)</option>
                  <option value={3}>3× (216 DPI)</option>
                </select>
              </div>
              <DownloadButton onClick={capture} label="Capture Screenshot" />
              {shotBlob && (
                <>
                  <DownloadButton onClick={() => downloadBlob(shotBlob, `${stripPdfExt(file.name)}-p${pIdx + 1}.png`)} primary={false} label="Download PNG" />
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  >
                    {copied ? 'Copied!' : 'Copy Image'}
                  </button>
                </>
              )}
            </div>
            {shotUrl && <img src={shotUrl} alt="PDF Screenshot" className="max-h-[540px] rounded-lg border bg-white" />}
          </PanelCard>
        );
      }}
    </SinglePdfShell>
  );
}

/* 7. PDF to Text */
export function PdfToText({ initialFile, onStatusChange }: ToolProps) {
  const [text, setText] = useState('');

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to extract text"
      dropSubtitle="Decodes FlateDecode streams and parses PDF text operators locally"
      onLoaded={({ doc }) => {
        const pages = extractAllText(doc);
        const combined = pages.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join('\n\n');
        setText(combined);
        onStatusChange?.(`Extracted ${combined.length} characters`);
      }}
    >
      {({ file }) => (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel>Extracted text</FieldLabel>
            <div className="flex gap-2">
              <CopyButton text={text} />
              <DownloadButton onClick={() => downloadText(text, `${stripPdfExt(file.name)}.txt`)} label="Download .txt" />
            </div>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={16}
            className="w-full p-3 rounded-lg border text-[13px] font-mono-code"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      )}
    </SinglePdfShell>
  );
}

/* 8. PDF to HTML */
export function PdfToHtml({ initialFile, onStatusChange }: ToolProps) {
  const [html, setHtml] = useState('');

  return (
    <SinglePdfShell
      initialFile={initialFile}
      onStatusChange={onStatusChange}
      dropTitle="Drop a PDF to convert to HTML"
      dropSubtitle="Maps PDF text runs and heading sizes into semantic HTML5"
      onLoaded={({ doc, file }) => {
        const sections: string[] = [];
        for (let i = 0; i < doc.getPageCount(); i++) {
          const runs = extractTextRunsFromContent(getPageContentString(doc, i));
          const body = runs
            .map((r) => {
              const esc = r.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
              if (r.fontSize >= 20) return `  <h1>${esc}</h1>`;
              if (r.fontSize >= 15) return `  <h2>${esc}</h2>`;
              return `  <p>${esc}</p>`;
            })
            .join('\n');
          sections.push(`<section data-page="${i + 1}">\n${body}\n</section>`);
        }
        const full = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8" />\n<title>${stripPdfExt(file.name)}</title>\n</head>\n<body>\n${sections.join('\n')}\n</body>\n</html>`;
        setHtml(full);
        onStatusChange?.(`Converted ${doc.getPageCount()} pages to HTML`);
      }}
    >
      {({ file }) => (
        <PanelCard className="space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel>Generated HTML</FieldLabel>
            <div className="flex gap-2">
              <CopyButton text={html} />
              <DownloadButton onClick={() => downloadText(html, `${stripPdfExt(file.name)}.html`, 'text/html;charset=utf-8')} label="Download .html" />
            </div>
          </div>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={16}
            className="w-full p-3 rounded-lg border text-[12px] font-mono-code"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      )}
    </SinglePdfShell>
  );
}

/* Shared helper to write structured text blocks to a multi-page PDFDocument */
async function renderBlocksToPdf(
  blocks: Array<{ text: string; size: number; bold?: boolean; mono?: boolean; indent?: number; spaceAfter?: number }>,
  presetKey = 'a4'
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const sans = await out.embedFont(StandardFonts.Helvetica);
  const sansBold = await out.embedFont(StandardFonts.HelveticaBold);
  const mono = await out.embedFont(StandardFonts.Courier);
  const preset = PAGE_PRESETS[presetKey] ?? PAGE_PRESETS.a4;
  const margin = 48;
  const maxWidth = preset.width - margin * 2;

  let page = out.addPage([preset.width, preset.height]);
  let y = preset.height - margin;

  for (const block of blocks) {
    const font = block.mono ? mono : block.bold ? sansBold : sans;
    const lineHeight = block.size * 1.4;
    const indent = block.indent ?? 0;
    const avail = Math.max(80, maxWidth - indent);
    const rawLines = sanitizeWinAnsi(block.text).split(/\r?\n/);

    for (const rawLine of rawLines) {
      const words = rawLine.split(/\s+/);
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (font.widthOfTextAtSize(test, block.size) > avail && current) {
          if (y - lineHeight < margin) {
            page = out.addPage([preset.width, preset.height]);
            y = preset.height - margin;
          }
          page.drawText(current, { x: margin + indent, y, size: block.size, font, color: rgb(0.1, 0.1, 0.1) });
          y -= lineHeight;
          current = word;
        } else {
          current = test;
        }
      }
      if (y - lineHeight < margin) {
        page = out.addPage([preset.width, preset.height]);
        y = preset.height - margin;
      }
      if (current) {
        page.drawText(current, { x: margin + indent, y, size: block.size, font, color: rgb(0.1, 0.1, 0.1) });
      }
      y -= lineHeight;
    }
    y -= block.spaceAfter ?? 6;
  }

  return out.save();
}

/* 9. Text to PDF */
export function TextToPdf({ initialText, onStatusChange }: ToolProps) {
  const [text, setText] = useState(initialText || 'Paste or type your text here to convert it into a clean multi-page PDF.');
  const [fontSize, setFontSize] = useState('11');
  const [preset, setPreset] = useState('a4');
  const [working, setWorking] = useState(false);

  const handleBuild = async () => {
    setWorking(true);
    try {
      const sz = Math.max(7, Math.min(28, Number(fontSize) || 11));
      const bytes = await renderBlocksToPdf([{ text, size: sz }], preset);
      downloadPdfBytes(bytes, 'document.pdf');
      onStatusChange?.('Generated PDF from text');
    } finally {
      setWorking(false);
    }
  };

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 gap-3 max-w-md">
        <div>
          <FieldLabel>Page size</FieldLabel>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            className="w-full h-9 px-2 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            {Object.entries(PAGE_PRESETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <div><FieldLabel>Font size (pt)</FieldLabel><PdfInput type="number" value={fontSize} onChange={setFontSize} /></div>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={14}
        className="w-full p-3 rounded-lg border text-[13px] font-mono-code"
        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
      />
      <DownloadButton onClick={handleBuild} disabled={working || !text.trim()} label={working ? 'Generating...' : 'Convert Text to PDF'} />
    </PanelCard>
  );
}

/* 10. Markdown to PDF */
export function MarkdownToPdf({ initialText, onStatusChange }: ToolProps) {
  const [md, setMd] = useState(
    initialText || '# Project Brief\n\nWrite **Markdown** here and export a styled PDF.\n\n- Headings\n- Lists\n- Code blocks\n\n```ts\nconst hello = "world";\n```'
  );
  const [working, setWorking] = useState(false);

  const handleBuild = async () => {
    setWorking(true);
    try {
      const tokens = marked.lexer(md);
      const blocks: Parameters<typeof renderBlocksToPdf>[0] = [];
      for (const tok of tokens) {
        if (tok.type === 'heading') {
          const sizes = [22, 18, 15, 13, 12, 11];
          blocks.push({ text: tok.text, size: sizes[(tok.depth ?? 1) - 1] ?? 12, bold: true, spaceAfter: 8 });
        } else if (tok.type === 'paragraph') {
          blocks.push({ text: tok.text, size: 11, spaceAfter: 8 });
        } else if (tok.type === 'code') {
          blocks.push({ text: tok.text, size: 9.5, mono: true, indent: 12, spaceAfter: 8 });
        } else if (tok.type === 'blockquote') {
          blocks.push({ text: tok.text, size: 11, indent: 16, spaceAfter: 8 });
        } else if (tok.type === 'list') {
          for (const item of tok.items) {
            blocks.push({ text: `• ${item.text}`, size: 11, indent: 12, spaceAfter: 3 });
          }
        }
      }
      if (blocks.length === 0) blocks.push({ text: md, size: 11 });
      downloadPdfBytes(await renderBlocksToPdf(blocks), 'markdown.pdf');
      onStatusChange?.('Generated PDF from Markdown');
    } finally {
      setWorking(false);
    }
  };

  return (
    <PanelCard className="space-y-4">
      <FieldLabel>Markdown source</FieldLabel>
      <textarea
        value={md}
        onChange={(e) => setMd(e.target.value)}
        rows={14}
        className="w-full p-3 rounded-lg border text-[13px] font-mono-code"
        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
      />
      <DownloadButton onClick={handleBuild} disabled={working || !md.trim()} label={working ? 'Generating...' : 'Convert Markdown to PDF'} />
    </PanelCard>
  );
}

/* 11. HTML to PDF */
export function HtmlToPdf({ initialText, onStatusChange }: ToolProps) {
  const [html, setHtml] = useState(
    initialText || '<h1>Invoice #1024</h1>\n<p>Thank you for your business.</p>\n<ul><li>Web Design — $1,200</li><li>Hosting — $120</li></ul>'
  );
  const [working, setWorking] = useState(false);

  const handleBuild = async () => {
    setWorking(true);
    try {
      const parser = new DOMParser();
      const dom = parser.parseFromString(html, 'text/html');
      const blocks: Parameters<typeof renderBlocksToPdf>[0] = [];
      const walk = (el: Element) => {
        const tag = el.tagName.toLowerCase();
        if (/^h[1-6]$/.test(tag)) {
          const lvl = Number(tag[1]);
          blocks.push({ text: el.textContent?.trim() || '', size: Math.max(11, 24 - lvl * 2), bold: true, spaceAfter: 8 });
        } else if (tag === 'p') {
          const t = el.textContent?.trim();
          if (t) blocks.push({ text: t, size: 11, spaceAfter: 8 });
        } else if (tag === 'li') {
          const t = el.textContent?.trim();
          if (t) blocks.push({ text: `• ${t}`, size: 11, indent: 14, spaceAfter: 3 });
        } else if (tag === 'pre' || tag === 'code') {
          const t = el.textContent?.trim();
          if (t) blocks.push({ text: t, size: 9.5, mono: true, indent: 12, spaceAfter: 8 });
        } else {
          Array.from(el.children).forEach(walk);
        }
      };
      Array.from(dom.body.children).forEach(walk);
      if (blocks.length === 0 && dom.body.textContent?.trim()) {
        blocks.push({ text: dom.body.textContent.trim(), size: 11 });
      }
      downloadPdfBytes(await renderBlocksToPdf(blocks), 'html-export.pdf');
      onStatusChange?.('Generated PDF from HTML');
    } finally {
      setWorking(false);
    }
  };

  return (
    <PanelCard className="space-y-4">
      <FieldLabel>HTML source</FieldLabel>
      <textarea
        value={html}
        onChange={(e) => setHtml(e.target.value)}
        rows={14}
        className="w-full p-3 rounded-lg border text-[13px] font-mono-code"
        style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
      />
      <DownloadButton onClick={handleBuild} disabled={working || !html.trim()} label={working ? 'Generating...' : 'Convert HTML to PDF'} />
    </PanelCard>
  );
}

/* 12. DOCX to PDF (via JSZip + word/document.xml -> pdf-lib) */
export function DocxToPdf({ initialFile, onStatusChange }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [preview, setPreview] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocx = async (f: File) => {
    setError(null);
    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (!docXml) throw new Error('Missing word/document.xml in DOCX archive');
      const xml = new DOMParser().parseFromString(docXml, 'application/xml');
      const paras = Array.from(xml.getElementsByTagName('w:p')).map((p) =>
        Array.from(p.getElementsByTagName('w:t'))
          .map((t) => t.textContent ?? '')
          .join('')
      );
      setFile(f);
      setPreview(paras.filter((p) => p.trim().length > 0));
      onStatusChange?.(`Loaded ${f.name} (${paras.length} paragraphs)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid DOCX file');
    }
  };

  useEffect(() => {
    if (initialFile) void loadDocx(initialFile);
  }, [initialFile]);

  const handleConvert = async () => {
    if (!file) return;
    setWorking(true);
    try {
      const blocks = preview.map((p, idx) => ({
        text: p,
        size: idx === 0 && p.length < 80 ? 16 : 11,
        bold: idx === 0 && p.length < 80,
        spaceAfter: 7,
      }));
      downloadPdfBytes(await renderBlocksToPdf(blocks), `${file.name.replace(/\.docx$/i, '')}.pdf`);
      onStatusChange?.('Converted DOCX to PDF');
    } finally {
      setWorking(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-3">
        <FileDropZone
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onFiles={(f) => loadDocx(f[0])}
          title="Drop a .docx Word document"
          subtitle="Parses word/document.xml locally via JSZip and exports a PDF"
        />
        {error && <p className="text-[13px] text-[var(--negative)]">{error}</p>}
      </div>
    );
  }

  return (
    <PanelCard className="space-y-4 max-w-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>{file.name}</p>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{preview.length} paragraphs · {formatBytes(file.size)}</p>
        </div>
        <button type="button" onClick={() => setFile(null)} className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer">
          Replace
        </button>
      </div>
      <div className="max-h-48 overflow-y-auto p-3 rounded-lg border text-[12px] space-y-1.5" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
        {preview.slice(0, 12).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <DownloadButton onClick={handleConvert} disabled={working} label={working ? 'Converting...' : 'Convert DOCX to PDF'} />
    </PanelCard>
  );
}

/* 13. PPTX to PDF (via JSZip + ppt/slides/slide*.xml -> pdf-lib) */
export function PptxToPdf({ initialFile, onStatusChange }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [slides, setSlides] = useState<string[][]>([]);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPptx = async (f: File) => {
    setError(null);
    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const slideNames = Object.keys(zip.files)
        .filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
        .sort((a, b) => {
          const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          return na - nb;
        });
      if (slideNames.length === 0) throw new Error('No slides found in PPTX archive');
      const parsed: string[][] = [];
      const parser = new DOMParser();
      for (const name of slideNames) {
        const xmlStr = await zip.file(name)!.async('string');
        const xml = parser.parseFromString(xmlStr, 'application/xml');
        const paras = Array.from(xml.getElementsByTagName('a:p'))
          .map((p) =>
            Array.from(p.getElementsByTagName('a:t'))
              .map((t) => t.textContent ?? '')
              .join('')
              .trim()
          )
          .filter(Boolean);
        parsed.push(paras);
      }
      setFile(f);
      setSlides(parsed);
      onStatusChange?.(`Loaded ${f.name} (${parsed.length} slides)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid PPTX file');
    }
  };

  useEffect(() => {
    if (initialFile) void loadPptx(initialFile);
  }, [initialFile]);

  const handleConvert = async () => {
    if (!file) return;
    setWorking(true);
    try {
      const out = await PDFDocument.create();
      const font = await out.embedFont(StandardFonts.Helvetica);
      const bold = await out.embedFont(StandardFonts.HelveticaBold);
      const slideW = 960;
      const slideH = 540;

      for (let i = 0; i < slides.length; i++) {
        const page = out.addPage([slideW, slideH]);
        const lines = slides[i];
        let y = slideH - 64;
        lines.forEach((line, idx) => {
          if (y < 40) return;
          const isTitle = idx === 0;
          const sz = isTitle ? 26 : 15;
          page.drawText(sanitizeWinAnsi(line).slice(0, 95), {
            x: 56,
            y,
            size: sz,
            font: isTitle ? bold : font,
            color: rgb(0.1, 0.1, 0.12),
          });
          y -= isTitle ? 44 : 26;
        });
        page.drawText(`${i + 1}`, { x: slideW - 40, y: 24, size: 10, font, color: rgb(0.5, 0.5, 0.5) });
      }
      downloadPdfBytes(await out.save(), `${file.name.replace(/\.pptx$/i, '')}.pdf`);
      onStatusChange?.(`Converted ${slides.length} slides to PDF`);
    } finally {
      setWorking(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-3">
        <FileDropZone
          accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onFiles={(f) => loadPptx(f[0])}
          title="Drop a .pptx PowerPoint deck"
          subtitle="Parses ppt/slides/slide*.xml locally via JSZip and exports a 16:9 PDF"
        />
        {error && <p className="text-[13px] text-[var(--negative)]">{error}</p>}
      </div>
    );
  }

  return (
    <PanelCard className="space-y-4 max-w-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>{file.name}</p>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{slides.length} slides · {formatBytes(file.size)}</p>
        </div>
        <button type="button" onClick={() => setFile(null)} className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer">
          Replace
        </button>
      </div>
      <DownloadButton onClick={handleConvert} disabled={working} label={working ? 'Converting...' : `Convert ${slides.length} Slides to PDF`} />
    </PanelCard>
  );
}
