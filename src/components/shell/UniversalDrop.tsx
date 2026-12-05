import { useRef, useState } from 'react';
import { Clipboard, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';

function detectToolForFile(file: File): string {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (type === 'image/svg+xml' || name.endsWith('.svg')) return 'svg-tools';
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif|ico)$/.test(name)) {
    return 'image-compress';
  }
  if (type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf-merge';
  if (type === 'application/json' || name.endsWith('.json')) return 'json-formatter';
  if (type === 'text/csv' || name.endsWith('.csv') || name.endsWith('.tsv')) return 'csv-studio';
  if (type === 'text/markdown' || /\.(md|markdown)$/.test(name)) return 'markdown-editor';
  if (
    type === 'application/zip' ||
    type === 'application/x-zip-compressed' ||
    name.endsWith('.zip')
  ) {
    return 'zip-studio';
  }
  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/.test(name)) {
    return 'audio-trimmer';
  }
  if (type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/.test(name)) {
    return 'video-frames';
  }
  return 'text-cleaner';
}

function detectToolForText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return 'text-cleaner';
  if (trimmed.startsWith('<svg') && trimmed.includes('</svg>')) return 'svg-tools';
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      JSON.parse(trimmed);
      return 'json-formatter';
    } catch {
      // fall through
    }
  }
  const lines = trimmed.split(/\r?\n/);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    return 'csv-studio';
  }
  if (/^#{1,6}\s|^\*\*|^-\s|\n#{1,6}\s/m.test(trimmed)) {
    return 'markdown-editor';
  }
  return 'text-cleaner';
}

export function UniversalDrop() {
  const { openTool, showToast } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const slug = detectToolForFile(file);
    openTool(slug, file, null);
  };

  const handlePasteAction = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        showToast('Clipboard is empty');
        return;
      }
      const slug = detectToolForText(text);
      openTool(slug, null, text);
    } catch {
      showToast('Press Ctrl+V to paste directly');
    }
  };

  const handlePasteEvent = (e: React.ClipboardEvent) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      handleFiles(files);
      return;
    }
    const text = e.clipboardData?.getData('text/plain');
    if (text && text.trim()) {
      e.preventDefault();
      const slug = detectToolForText(text);
      openTool(slug, null, text);
    }
  };

  return (
    <div
      tabIndex={0}
      onPaste={handlePasteEvent}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className="brutal-card rounded-md p-5 outline-none flex-1 flex flex-col"
      style={{
        backgroundColor: dragging ? 'var(--accent-soft)' : 'var(--bg-card)',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        className="rounded-xl border border-dashed p-6 flex-1 flex flex-col items-center justify-center text-center transition-colors"
        style={{
          backgroundColor: dragging ? 'var(--accent-soft)' : 'var(--bg-raised)',
          borderColor: dragging ? 'var(--accent)' : 'var(--border-strong)',
        }}
      >
        <div
          className="w-10 h-10 rounded-lg border flex items-center justify-center mb-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <Upload size={18} strokeWidth={1.75} />
        </div>
        <p className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Drop anything
        </p>
        <p className="text-[12px] mt-0.5 mb-3.5" style={{ color: 'var(--text-muted)' }}>
          We&apos;ll figure out what it is and open the right local tool.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="brutal-btn inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-page)',
            }}
          >
            <Upload size={14} strokeWidth={1.75} />
            <span>Choose file</span>
          </button>

          <button
            type="button"
            onClick={handlePasteAction}
            className="brutal-btn inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
            }}
          >
            <Clipboard size={14} strokeWidth={1.75} />
            <span>Paste (Ctrl+V)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
