/**
 * Minimal self-contained GIF89a encoder (LZW + 216-color web-safe palette quantization)
 * for client-side animated GIF creation from Canvas frames.
 */
function buildWebSafePalette(): Uint8Array {
  const pal = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        pal[idx++] = r * 51;
        pal[idx++] = g * 51;
        pal[idx++] = b * 51;
      }
    }
  }
  return pal;
}

function quantizeRgbaToPalette(rgba: Uint8ClampedArray): Uint8Array {
  const n = rgba.length / 4;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = Math.round((rgba[i * 4] / 255) * 5);
    const g = Math.round((rgba[i * 4 + 1] / 255) * 5);
    const b = Math.round((rgba[i * 4 + 2] / 255) * 5);
    out[i] = r * 36 + g * 6 + b;
  }
  return out;
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<string, number>();

  const resetDict = () => {
    dict = new Map<string, number>();
    for (let i = 0; i < clearCode; i++) dict.set(String(i), i);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  const bytes: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;

  const writeBits = (code: number, size: number) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      bytes.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  resetDict();
  writeBits(clearCode, codeSize);

  let prefix = String(indices[0] ?? 0);
  for (let i = 1; i < indices.length; i++) {
    const c = indices[i];
    const combined = `${prefix},${c}`;
    if (dict.has(combined)) {
      prefix = combined;
    } else {
      writeBits(dict.get(prefix)!, codeSize);
      if (nextCode < 4096) {
        dict.set(combined, nextCode++);
        if (nextCode > 1 << codeSize && codeSize < 12) codeSize++;
      } else {
        writeBits(clearCode, codeSize);
        resetDict();
      }
      prefix = String(c);
    }
  }
  writeBits(dict.get(prefix)!, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitCount > 0) bytes.push(bitBuf & 0xff);

  // Split into 255-byte sub-blocks
  const blocks: number[] = [minCodeSize];
  for (let i = 0; i < bytes.length; i += 255) {
    const slice = bytes.slice(i, i + 255);
    blocks.push(slice.length, ...slice);
  }
  blocks.push(0);
  return new Uint8Array(blocks);
}

export function encodeAnimatedGif(
  frames: { data: Uint8ClampedArray; width: number; height: number }[],
  delayCs = 10
): Blob {
  if (frames.length === 0) throw new Error('No frames to encode.');
  const { width, height } = frames[0];
  const palette = buildWebSafePalette();
  const out: number[] = [];

  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
  };
  const pushU16 = (v: number) => {
    out.push(v & 0xff, (v >> 8) & 0xff);
  };

  // Header + Logical Screen Descriptor
  pushStr('GIF89a');
  pushU16(width);
  pushU16(height);
  out.push(0xf7, 0, 0); // Global Color Table flag (256 colors)
  for (let i = 0; i < palette.length; i++) out.push(palette[i]);

  // Netscape 2.0 loop extension
  out.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  out.push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of frames) {
    // Graphic Control Extension
    out.push(0x21, 0xf9, 0x04, 0x00);
    pushU16(delayCs);
    out.push(0x00, 0x00);

    // Image Descriptor
    out.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    out.push(0x00);

    const indexed = quantizeRgbaToPalette(frame.data);
    const lzw = lzwEncode(indexed, 8);
    for (let i = 0; i < lzw.length; i++) out.push(lzw[i]);
  }

  out.push(0x3b); // Trailer
  return new Blob([new Uint8Array(out)], { type: 'image/gif' });
}
