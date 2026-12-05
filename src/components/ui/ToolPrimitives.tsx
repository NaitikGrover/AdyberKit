import React, { useRef, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(i > 1 ? 2 : 1))} ${sizes[i]}`;
}

export function CopyButton({
  text,
  label = 'Copy',
  className = '',
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-primary)',
      }}
    >
      {copied ? <Check size={14} strokeWidth={1.75} className="text-[var(--positive)]" /> : <Copy size={14} strokeWidth={1.5} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function DownloadButton({
  onClick,
  label = 'Download',
  disabled = false,
  primary = true,
}: {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      style={
        primary
          ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }
          : {
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
              borderWidth: '1px',
            }
      }
    >
      <Download size={14} strokeWidth={1.5} />
      <span>{label}</span>
    </button>
  );
}

export function FileDropZone({
  accept,
  multiple = false,
  onFiles,
  title = 'Drop file here or click to browse',
  subtitle = 'Processed locally in your browser',
  compact = false,
}: {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onFiles(multiple ? files : [files[0]]);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`rounded-xl border border-dashed flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
        compact ? 'p-5' : 'p-10'
      }`}
      style={{
        backgroundColor: dragging ? 'var(--accent-soft)' : 'var(--bg-raised)',
        borderColor: dragging ? 'var(--accent)' : 'var(--border-strong)',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) onFiles(files);
          e.target.value = '';
        }}
      />
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 border"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-secondary)',
        }}
      >
        <Upload size={18} strokeWidth={1.5} />
      </div>
      <p className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
        {title}
      </p>
      <p className="text-[12px] mt-1" style={{ color: 'var(--text-muted)' }}>
        {subtitle}
      </p>
    </div>
  );
}

export function PanelCard({
  children,
  className = '',
  padding = 'p-4',
}: {
  children: React.ReactNode;
  className?: string;
  padding?: string;
}) {
  return (
    <div
      className={`rounded-md border-2 ${padding} ${className}`}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-hairline)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {children}
    </div>
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
      {children}
    </label>
  );
}
