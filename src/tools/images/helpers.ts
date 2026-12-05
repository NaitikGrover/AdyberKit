import type { CSSProperties } from 'react';
import JSZip from 'jszip';

export interface LoadedImage {
  file: File;
  url: string;
  width: number;
  height: number;
  element: HTMLImageElement;
}

export function loadImageFile(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        file,
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
        element: img,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image: ${file.name}`));
    };
    img.src = url;
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode image canvas'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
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

export async function downloadZip(
  entries: { name: string; blob: Blob }[],
  zipName: string,
): Promise<void> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.name, entry.blob);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, zipName);
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function extForMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'image/bmp':
      return 'bmp';
    case 'image/gif':
      return 'gif';
    case 'image/x-icon':
      return 'ico';
    default:
      return 'png';
  }
}

export function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function drawContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  bgColor?: string,
) {
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, targetW, targetH);
  }
  const scale = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const x = (targetW - w) / 2;
  const y = (targetH - h) / 2;
  ctx.drawImage(img, x, y, w, h);
}

export async function encodeIco(
  source: HTMLImageElement | HTMLCanvasElement,
  sizes: number[] = [16, 32, 48, 256],
): Promise<Blob> {
  const pngBuffers: { size: number; data: Uint8Array }[] = [];
  for (const size of sizes) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(source, 0, 0, size, size);
    const blob = await canvasToBlob(c, 'image/png');
    const buf = new Uint8Array(await blob.arrayBuffer());
    pngBuffers.push({ size, data: buf });
  }

  const count = pngBuffers.length;
  const headerSize = 6 + count * 16;
  const totalBytes = headerSize + pngBuffers.reduce((sum, p) => sum + p.data.length, 0);
  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);

  // ICONDIR
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type 1 = ICO
  view.setUint16(4, count, true);

  let offset = headerSize;
  for (let i = 0; i < count; i++) {
    const { size, data } = pngBuffers[i];
    const entryOffset = 6 + i * 16;
    out[entryOffset] = size >= 256 ? 0 : size;
    out[entryOffset + 1] = size >= 256 ? 0 : size;
    out[entryOffset + 2] = 0; // palette
    out[entryOffset + 3] = 0; // reserved
    view.setUint16(entryOffset + 4, 1, true); // planes
    view.setUint16(entryOffset + 6, 32, true); // bpp
    view.setUint32(entryOffset + 8, data.length, true);
    view.setUint32(entryOffset + 12, offset, true);
    out.set(data, offset);
    offset += data.length;
  }

  return new Blob([out], { type: 'image/x-icon' });
}

/**
 * Pure-JS GIF89a animated GIF encoder using a 6x6x6 + grayscale 256-color palette
 * and standard variable-length LZW compression.
 */
export function encodeGif(
  frames: ImageData[],
  width: number,
  height: number,
  delayCs = 20,
  loopCount = 0,
): Blob {
  // Build 256-color palette: 216 web-safe (6x6x6) + 40 grayscale steps
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx++] = Math.round((r * 255) / 5);
        palette[idx++] = Math.round((g * 255) / 5);
        palette[idx++] = Math.round((b * 255) / 5);
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i * 255) / 39);
    palette[idx++] = v;
    palette[idx++] = v;
    palette[idx++] = v;
  }

  const out: number[] = [];
  const writeBytes = (...bytes: number[]) => {
    for (const b of bytes) out.push(b & 0xff);
  };
  const writeStr = (s: string) => {
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
  };
  const writeU16 = (v: number) => {
    out.push(v & 0xff, (v >> 8) & 0xff);
  };

  // Header
  writeStr('GIF89a');
  // Logical Screen Descriptor
  writeU16(width);
  writeU16(height);
  writeBytes(0xf7, 0, 0); // Global Color Table flag=1, color res=7, sort=0, size=7 (256)
  for (let i = 0; i < palette.length; i++) out.push(palette[i]);

  // Netscape 2.0 looping extension
  writeBytes(0x21, 0xff, 11);
  writeStr('NETSCAPE2.0');
  writeBytes(3, 1);
  writeU16(loopCount);
  writeBytes(0);

  const mapPixel = (r: number, g: number, b: number): number => {
    // Check if near-grayscale
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max - min < 12) {
      const grayIdx = Math.round(((r + g + b) / 3 / 255) * 39);
      return 216 + grayIdx;
    }
    const ri = Math.round((r / 255) * 5);
    const gi = Math.round((g / 255) * 5);
    const bi = Math.round((b / 255) * 5);
    return ri * 36 + gi * 6 + bi;
  };

  for (const frame of frames) {
    // Graphic Control Extension
    writeBytes(0x21, 0xf9, 4, 0x04); // dispose = 1 (do not dispose)
    writeU16(Math.max(2, delayCs));
    writeBytes(0, 0);

    // Image Descriptor
    writeBytes(0x2c);
    writeU16(0);
    writeU16(0);
    writeU16(width);
    writeU16(height);
    writeBytes(0);

    // Quantize pixels
    const pixels = new Uint8Array(width * height);
    const d = frame.data;
    for (let i = 0, p = 0; i < pixels.length; i++, p += 4) {
      const a = d[p + 3];
      if (a < 128) {
        pixels[i] = 255; // white fallback
      } else {
        pixels[i] = mapPixel(d[p], d[p + 1], d[p + 2]);
      }
    }

    // LZW compress
    const minCodeSize = 8;
    writeBytes(minCodeSize);
    const compressed = lzwEncodeGif(pixels, minCodeSize);
    for (let i = 0; i < compressed.length; i += 255) {
      const chunk = compressed.slice(i, i + 255);
      writeBytes(chunk.length);
      for (let j = 0; j < chunk.length; j++) out.push(chunk[j]);
    }
    writeBytes(0); // block terminator
  }

  // Trailer
  writeBytes(0x3b);
  return new Blob([new Uint8Array(out)], { type: 'image/gif' });
}

function lzwEncodeGif(pixels: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  const maxTableSize = 4096;

  let dict = new Map<number, number>();
  const resetDict = () => {
    dict = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  const bytes: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;

  const emit = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  emit(clearCode);
  let prefix = pixels[0] ?? 0;

  for (let i = 1; i < pixels.length; i++) {
    const c = pixels[i];
    const key = (prefix << 8) | c;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      emit(prefix);
      if (nextCode < maxTableSize) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        emit(clearCode);
        resetDict();
      }
      prefix = c;
    }
  }

  emit(prefix);
  emit(eoiCode);
  if (bitCount > 0) bytes.push(bitBuf & 0xff);
  return bytes;
}

export async function extractGifFrames(
  file: File,
): Promise<{ blob: Blob; url: string; width: number; height: number; durationMs: number }[]> {
  // Prefer browser's native ImageDecoder API when available
  const Win = window as unknown as {
    ImageDecoder?: new (init: { data: BufferSource; type: string }) => {
      tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
      decode: (opts: { frameIndex: number }) => Promise<{
        image: CanvasImageSource & {
          displayWidth: number;
          displayHeight: number;
          duration?: number;
          close: () => void;
        };
      }>;
      close: () => void;
    };
  };

  if (typeof Win.ImageDecoder === 'function') {
    try {
      const buf = await file.arrayBuffer();
      const decoder = new Win.ImageDecoder({ data: buf, type: 'image/gif' });
      await decoder.tracks.ready;
      const count = decoder.tracks.selectedTrack?.frameCount ?? 1;
      const results: { blob: Blob; url: string; width: number; height: number; durationMs: number }[] = [];
      for (let i = 0; i < count; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        const canvas = document.createElement('canvas');
        canvas.width = image.displayWidth;
        canvas.height = image.displayHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(image, 0, 0);
          const blob = await canvasToBlob(canvas, 'image/png');
          results.push({
            blob,
            url: URL.createObjectURL(blob),
            width: canvas.width,
            height: canvas.height,
            durationMs: Math.round((image.duration ?? 100000) / 1000),
          });
        }
        image.close();
      }
      decoder.close();
      if (results.length > 0) return results;
    } catch {
      // Fall back to single frame load
    }
  }

  // Fallback: render first frame via <img>
  const loaded = await loadImageFile(file);
  const canvas = document.createElement('canvas');
  canvas.width = loaded.width;
  canvas.height = loaded.height;
  const ctx = canvas.getContext('2d');
  ctx?.drawImage(loaded.element, 0, 0);
  const blob = await canvasToBlob(canvas, 'image/png');
  URL.revokeObjectURL(loaded.url);
  return [
    {
      blob,
      url: URL.createObjectURL(blob),
      width: loaded.width,
      height: loaded.height,
      durationMs: 100,
    },
  ];
}

export async function inspectBinaryMetadata(file: File): Promise<{ key: string; value: string }[]> {
  const info: { key: string; value: string }[] = [];
  const buf = await file.slice(0, 128 * 1024).arrayBuffer();
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  // PNG chunks
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    info.push({ key: 'Container', value: 'PNG (Portable Network Graphics)' });
    let pos = 8;
    const decoder = new TextDecoder();
    while (pos + 12 <= bytes.length) {
      const len = view.getUint32(pos, false);
      const type = decoder.decode(bytes.slice(pos + 4, pos + 8));
      if (type === 'IHDR' && pos + 8 + 13 <= bytes.length) {
        const bitDepth = bytes[pos + 16];
        const colorType = bytes[pos + 17];
        const colorNames: Record<number, string> = {
          0: 'Grayscale',
          2: 'RGB',
          3: 'Indexed',
          4: 'Grayscale + Alpha',
          6: 'RGBA',
        };
        info.push({ key: 'Bit Depth', value: `${bitDepth}-bit` });
        info.push({ key: 'Color Type', value: colorNames[colorType] ?? `Type ${colorType}` });
      } else if (type === 'tEXt' && pos + 8 + len <= bytes.length) {
        const raw = decoder.decode(bytes.slice(pos + 8, pos + 8 + len));
        const nul = raw.indexOf('\0');
        if (nul > 0) {
          info.push({ key: `PNG tEXt (${raw.slice(0, nul)})`, value: raw.slice(nul + 1) });
        }
      }
      if (type === 'IEND' || len > 10_000_000) break;
      pos += 12 + len;
    }
  } else if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    info.push({ key: 'Container', value: 'JPEG (JFIF/Exif)' });
    let pos = 2;
    let hasExif = false;
    let hasIcc = false;
    while (pos + 4 < bytes.length) {
      if (bytes[pos] !== 0xff) break;
      const marker = bytes[pos + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const segLen = view.getUint16(pos + 2, false);
      if (marker === 0xe1) hasExif = true;
      if (marker === 0xe2) hasIcc = true;
      pos += 2 + segLen;
    }
    info.push({ key: 'EXIF Segment (APP1)', value: hasExif ? 'Present (may contain camera/GPS tags)' : 'None detected' });
    info.push({ key: 'ICC Profile (APP2)', value: hasIcc ? 'Present' : 'None detected' });
  } else if (bytes.length > 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57 && bytes[9] === 0x45) {
    info.push({ key: 'Container', value: 'WebP (RIFF)' });
  } else if (bytes.length > 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    info.push({ key: 'Container', value: String.fromCharCode(...bytes.slice(0, 6)) });
  }

  return info;
}

export const CHECKERBOARD_STYLE: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, var(--bg-raised) 25%, transparent 25%), linear-gradient(-45deg, var(--bg-raised) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--bg-raised) 75%), linear-gradient(-45deg, transparent 75%, var(--bg-raised) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
};
