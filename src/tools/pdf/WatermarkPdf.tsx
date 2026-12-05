import { useEffect, useState } from 'react';
import { StandardFonts, degrees, rgb } from 'pdf-lib';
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
  hexToRgbNormalized,
  loadPdfDocument,
  stripPdfExt,
} from './helpers';

export function WatermarkPdf({ initialFile, onStatusChange }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(52);
  const [opacity, setOpacity] = useState(25);
  const [color, setColor] = useState('#dc2626');
  const [saving, setSaving] = useState(false);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const { doc } = await loadPdfDocument(f);
    setFile(f);
    setPageCount(doc.getPageCount());
    onStatusChange?.(`Loaded ${f.name} (${doc.getPageCount()} pages)`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const handleApply = async () => {
    if (!file || !text.trim()) return;
    setSaving(true);
    try {
      const { doc } = await loadPdfDocument(file);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const { r, g, b } = hexToRgbNormalized(color);

      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        page.drawText(text, {
          x: width / 2 - textWidth * 0.35,
          y: height / 2 - fontSize * 0.35,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          opacity: opacity / 100,
          rotate: degrees(45),
        });
      }

      const bytes = await doc.save();
      downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-watermarked.pdf`);
      onStatusChange?.(`Applied watermark to ${pageCount} page(s)`);
    } finally {
      setSaving(false);
    }
  };

  if (!file) {
    return (
      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={handleFiles}
        title="Drop a PDF to add a diagonal watermark"
        subtitle="Customize watermark text, font size, opacity, and color across every page"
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
        <FieldLabel>Watermark text</FieldLabel>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-9 px-3 rounded-lg border text-[13px]"
          style={{
            backgroundColor: 'var(--bg-raised)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <div className="flex justify-between">
            <FieldLabel>Size</FieldLabel>
            <span className="text-[12px] tabular-nums">{fontSize}pt</span>
          </div>
          <input
            type="range"
            min={18}
            max={120}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>
        <div>
          <div className="flex justify-between">
            <FieldLabel>Opacity</FieldLabel>
            <span className="text-[12px] tabular-nums">{opacity}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={90}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>
        <div>
          <FieldLabel>Color</FieldLabel>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-full h-8 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-hairline)' }}
          />
        </div>
      </div>

      <DownloadButton
        onClick={handleApply}
        disabled={saving || !text.trim()}
        label={saving ? 'Applying...' : 'Watermark & Download PDF'}
      />
    </PanelCard>
  );
}
