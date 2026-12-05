import { PDFDocument } from 'pdf-lib';

export function downloadPdfBytes(bytes: Uint8Array, filename: string): void {
  const copy = new Uint8Array(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  downloadBlob(blob, filename);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([text], { type: mime });
  downloadBlob(blob, filename);
}

export async function loadPdfDocument(file: File): Promise<{ doc: PDFDocument; bytes: ArrayBuffer }> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return { doc, bytes };
}

export function stripPdfExt(name: string): string {
  return name.toLowerCase().endsWith('.pdf') ? name.slice(0, -4) : name;
}

/**
 * Parses 1-based page ranges like "1-3, 5, 8-10" into sorted 0-based page indices.
 */
export function parsePageRanges(input: string, totalPages: number): number[] {
  const indices = new Set<number>();
  const parts = input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (Number.isInteger(start) && Number.isInteger(end) && start >= 1 && end >= start) {
        for (let p = start; p <= Math.min(end, totalPages); p++) {
          indices.add(p - 1);
        }
      }
    } else {
      const page = Number(part);
      if (Number.isInteger(page) && page >= 1 && page <= totalPages) {
        indices.add(page - 1);
      }
    }
  }

  return Array.from(indices).sort((a, b) => a - b);
}

/**
 * Parses 1-based page order like "3, 1, 2-4" preserving order and duplicates.
 */
export function parseOrderedPageList(input: string, totalPages: number): number[] {
  const indices: number[] = [];
  const parts = input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (Number.isInteger(start) && Number.isInteger(end) && start >= 1 && end >= 1) {
        const step = start <= end ? 1 : -1;
        for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
          if (p >= 1 && p <= totalPages) indices.push(p - 1);
        }
      }
    } else {
      const page = Number(part);
      if (Number.isInteger(page) && page >= 1 && page <= totalPages) {
        indices.push(page - 1);
      }
    }
  }
  return indices;
}

export function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export const PAGE_PRESETS: Record<string, { label: string; width: number; height: number }> = {
  a4: { label: 'A4 (595 × 842 pt)', width: 595.28, height: 841.89 },
  letter: { label: 'US Letter (612 × 792 pt)', width: 612, height: 792 },
  legal: { label: 'US Legal (612 × 1008 pt)', width: 612, height: 1008 },
  a3: { label: 'A3 (842 × 1191 pt)', width: 841.89, height: 1190.55 },
  a5: { label: 'A5 (420 × 595 pt)', width: 419.53, height: 595.28 },
  tabloid: { label: 'Tabloid (792 × 1224 pt)', width: 792, height: 1224 },
};

export function ptsToMm(pts: number): string {
  return ((pts * 25.4) / 72).toFixed(1);
}

export function ptsToInches(pts: number): string {
  return (pts / 72).toFixed(2);
}

export function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA1-\xFF\n\r\t]/g, '?');
}
