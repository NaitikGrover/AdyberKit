import { useEffect, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import {
  DownloadButton,
  FieldLabel,
  FileDropZone,
  PanelCard,
  formatBytes,
} from '../../components/ui/ToolPrimitives';
import { downloadPdfBytes, loadPdfDocument, stripPdfExt } from './helpers';

interface PageSummary {
  page: number;
  width: number;
  height: number;
  rotation: number;
}

export function PdfInspector({ initialFile, onStatusChange }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageSummary[]>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [creator, setCreator] = useState('');
  const [saving, setSaving] = useState(false);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const { doc } = await loadPdfDocument(f);
    setFile(f);
    setTitle(doc.getTitle() ?? '');
    setAuthor(doc.getAuthor() ?? '');
    setSubject(doc.getSubject() ?? '');
    setCreator(doc.getCreator() ?? '');
    setPages(
      doc.getPages().map((p, i) => {
        const { width, height } = p.getSize();
        return {
          page: i + 1,
          width: Math.round(width),
          height: Math.round(height),
          rotation: p.getRotation().angle,
        };
      }),
    );
    onStatusChange?.(`Inspected ${f.name} (${doc.getPageCount()} pages)`);
  };

  useEffect(() => {
    if (initialFile) void handleFiles([initialFile]);
  }, [initialFile]);

  const handleSave = async () => {
    if (!file) return;
    setSaving(true);
    try {
      const { doc } = await loadPdfDocument(file);
      doc.setTitle(title);
      doc.setAuthor(author);
      doc.setSubject(subject);
      doc.setCreator(creator);
      const bytes = await doc.save();
      downloadPdfBytes(bytes, `${stripPdfExt(file.name)}-updated.pdf`);
      onStatusChange?.(`Saved updated metadata for ${file.name}`);
    } finally {
      setSaving(false);
    }
  };

  if (!file) {
    return (
      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={handleFiles}
        title="Drop a PDF to inspect pages and edit metadata"
        subtitle="View page count, dimensions, rotation, and edit title, author, subject, and creator"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PanelCard className="lg:col-span-6 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {file.name}
            </p>
            <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {pages.length} pages · {formatBytes(file.size)}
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

        {(
          [
            { label: 'Title', value: title, set: setTitle },
            { label: 'Author', value: author, set: setAuthor },
            { label: 'Subject', value: subject, set: setSubject },
            { label: 'Creator', value: creator, set: setCreator },
          ] as const
        ).map((field) => (
          <div key={field.label}>
            <FieldLabel>{field.label}</FieldLabel>
            <input
              type="text"
              value={field.value}
              onChange={(e) => field.set(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border text-[13px]"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        ))}

        <DownloadButton
          onClick={handleSave}
          disabled={saving}
          label={saving ? 'Saving...' : 'Save Metadata & Download'}
        />
      </PanelCard>

      <PanelCard className="lg:col-span-6 space-y-3">
        <span className="text-[13px] font-semibold block" style={{ color: 'var(--text-primary)' }}>
          Page dimensions ({pages.length})
        </span>
        <div className="max-h-[340px] overflow-y-auto divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {pages.map((p) => (
            <div
              key={p.page}
              className="py-2 flex items-center justify-between text-[12px] tabular-nums"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>Page {p.page}</span>
              <span style={{ color: 'var(--text-primary)' }}>
                {p.width} x {p.height} pt {p.rotation ? `· ${p.rotation}°` : ''}
              </span>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
