import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  decodePDFRawStream,
} from 'pdf-lib';

/**
 * Decodes a PDFStream or PDFRawStream into a UTF-8/Latin1 string or Uint8Array.
 */
export function decodeStreamBytes(stream: PDFStream): Uint8Array {
  if (stream instanceof PDFRawStream) {
    try {
      return decodePDFRawStream(stream).decode();
    } catch {
      return stream.contents;
    }
  }
  return stream.getContents();
}

export function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return out;
}

/**
 * Collects all content stream bytes for a given PDF page index.
 */
export function getPageContentString(doc: PDFDocument, pageIndex: number): string {
  const page = doc.getPage(pageIndex);
  const contents = page.node.Contents();
  if (!contents) return '';

  const chunks: string[] = [];
  const processObj = (obj: unknown) => {
    const resolved = obj instanceof PDFRef ? doc.context.lookup(obj) : obj;
    if (resolved instanceof PDFStream) {
      chunks.push(bytesToLatin1(decodeStreamBytes(resolved)));
    } else if (resolved instanceof PDFArray) {
      for (let i = 0; i < resolved.size(); i++) {
        processObj(resolved.get(i));
      }
    }
  };
  processObj(contents);
  return chunks.join('\n');
}

function decodePdfLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === 'n') {
        out += '\n';
        i++;
      } else if (next === 'r') {
        out += '\r';
        i++;
      } else if (next === 't') {
        out += '\t';
        i++;
      } else if (next === 'b') {
        out += '\b';
        i++;
      } else if (next === 'f') {
        out += '\f';
        i++;
      } else if (next === '(' || next === ')' || next === '\\') {
        out += next;
        i++;
      } else if (/[0-7]/.test(next)) {
        const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)?.[0] ?? '';
        out += String.fromCharCode(parseInt(oct, 8));
        i += oct.length;
      } else {
        out += next;
        i++;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function decodePdfHexString(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length === 0) return '';
  const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
  // Check UTF-16BE BOM (FEFF)
  if (padded.toUpperCase().startsWith('FEFF') && padded.length >= 8) {
    let out = '';
    for (let i = 4; i + 3 < padded.length; i += 4) {
      out += String.fromCharCode(parseInt(padded.slice(i, i + 4), 16));
    }
    return out;
  }
  let out = '';
  for (let i = 0; i + 1 < padded.length; i += 2) {
    const code = parseInt(padded.slice(i, i + 2), 16);
    if (code >= 32 || code === 10 || code === 13 || code === 9) {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

export interface TextRun {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
}

/**
 * Parses BT...ET text operators and graphics state from a PDF content stream.
 */
export function extractTextRunsFromContent(content: string): TextRun[] {
  const runs: TextRun[] = [];
  let inText = false;
  let tmX = 0;
  let tmY = 0;
  let lineX = 0;
  let lineY = 0;
  let fontSize = 12;
  let leading = 14;
  let fillColor = '#000000';

  // Tokenize PDF content stream into numbers, names, strings, hex strings, arrays, and operators
  const tokens: string[] = [];
  let i = 0;
  const len = content.length;

  while (i < len) {
    const c = content[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === '%') {
      while (i < len && content[i] !== '\n' && content[i] !== '\r') i++;
      continue;
    }
    if (c === '(') {
      let depth = 1;
      let start = i + 1;
      i++;
      while (i < len && depth > 0) {
        if (content[i] === '\\') {
          i += 2;
          continue;
        }
        if (content[i] === '(') depth++;
        else if (content[i] === ')') depth--;
        i++;
      }
      tokens.push(`(${content.slice(start, i - 1)})`);
      continue;
    }
    if (c === '<' && content[i + 1] !== '<') {
      const end = content.indexOf('>', i + 1);
      if (end === -1) break;
      tokens.push(content.slice(i, end + 1));
      i = end + 1;
      continue;
    }
    if (c === '[') {
      let depth = 1;
      const start = i;
      i++;
      while (i < len && depth > 0) {
        if (content[i] === '(') {
          i++;
          let sDepth = 1;
          while (i < len && sDepth > 0) {
            if (content[i] === '\\') {
              i += 2;
              continue;
            }
            if (content[i] === '(') sDepth++;
            else if (content[i] === ')') sDepth--;
            i++;
          }
          continue;
        }
        if (content[i] === '[') depth++;
        else if (content[i] === ']') depth--;
        i++;
      }
      tokens.push(content.slice(start, i));
      continue;
    }
    if ((c === '<' && content[i + 1] === '<') || (c === '>' && content[i + 1] === '>')) {
      tokens.push(content.slice(i, i + 2));
      i += 2;
      continue;
    }
    const start = i;
    while (i < len && !/[\s()<>[\]/%]/.test(content[i])) i++;
    if (i === start) {
      if (content[i] === '/') {
        i++;
        while (i < len && !/[\s()<>[\]/%]/.test(content[i])) i++;
        tokens.push(content.slice(start, i));
      } else {
        i++;
      }
    } else {
      tokens.push(content.slice(start, i));
    }
  }

  const stack: string[] = [];
  const rgbToHex = (r: number, g: number, b: number) => {
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
    return (
      '#' +
      [clamp(r), clamp(g), clamp(b)]
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('')
    );
  };

  for (const tok of tokens) {
    if (tok === 'BT') {
      inText = true;
      tmX = 0;
      tmY = 0;
      lineX = 0;
      lineY = 0;
      stack.length = 0;
      continue;
    }
    if (tok === 'ET') {
      inText = false;
      stack.length = 0;
      continue;
    }
    if (tok === 'rg' && stack.length >= 3) {
      const b = Number(stack.pop());
      const g = Number(stack.pop());
      const r = Number(stack.pop());
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        fillColor = rgbToHex(r, g, b);
      }
      stack.length = 0;
      continue;
    }
    if (tok === 'g' && stack.length >= 1) {
      const g = Number(stack.pop());
      if (!Number.isNaN(g)) fillColor = rgbToHex(g, g, g);
      stack.length = 0;
      continue;
    }
    if (inText) {
      if (tok === 'Tf' && stack.length >= 2) {
        const sz = Number(stack.pop());
        stack.pop();
        if (!Number.isNaN(sz) && sz > 0) fontSize = sz;
        stack.length = 0;
        continue;
      }
      if (tok === 'TL' && stack.length >= 1) {
        const l = Number(stack.pop());
        if (!Number.isNaN(l)) leading = l;
        stack.length = 0;
        continue;
      }
      if (tok === 'Tm' && stack.length >= 6) {
        const f = Number(stack.pop());
        const e = Number(stack.pop());
        stack.pop();
        stack.pop();
        stack.pop();
        const a = Number(stack.pop());
        if (!Number.isNaN(e) && !Number.isNaN(f)) {
          tmX = e;
          tmY = f;
          lineX = e;
          lineY = f;
        }
        if (!Number.isNaN(a) && Math.abs(a) > 1 && fontSize === 1) {
          fontSize = Math.abs(a);
        }
        stack.length = 0;
        continue;
      }
      if ((tok === 'Td' || tok === 'TD') && stack.length >= 2) {
        const ty = Number(stack.pop());
        const tx = Number(stack.pop());
        if (!Number.isNaN(tx) && !Number.isNaN(ty)) {
          lineX += tx;
          lineY += ty;
          tmX = lineX;
          tmY = lineY;
          if (tok === 'TD') leading = -ty;
        }
        stack.length = 0;
        continue;
      }
      if (tok === 'T*') {
        lineY -= leading;
        tmX = lineX;
        tmY = lineY;
        stack.length = 0;
        continue;
      }
      if ((tok === 'Tj' || tok === "'" || tok === '"') && stack.length >= 1) {
        if (tok === "'" || tok === '"') {
          lineY -= leading;
          tmX = lineX;
          tmY = lineY;
        }
        const arg = stack.pop()!;
        let str = '';
        if (arg.startsWith('(') && arg.endsWith(')')) {
          str = decodePdfLiteralString(arg.slice(1, -1));
        } else if (arg.startsWith('<') && arg.endsWith('>')) {
          str = decodePdfHexString(arg.slice(1, -1));
        }
        if (str) {
          runs.push({ text: str, x: tmX, y: tmY, fontSize, color: fillColor });
          tmX += str.length * fontSize * 0.5;
        }
        stack.length = 0;
        continue;
      }
      if (tok === 'TJ' && stack.length >= 1) {
        const arrStr = stack.pop()!;
        let combined = '';
        const inner = arrStr.slice(1, -1);
        let j = 0;
        while (j < inner.length) {
          if (inner[j] === '(') {
            let depth = 1;
            const start = j + 1;
            j++;
            while (j < inner.length && depth > 0) {
              if (inner[j] === '\\') {
                j += 2;
                continue;
              }
              if (inner[j] === '(') depth++;
              else if (inner[j] === ')') depth--;
              j++;
            }
            combined += decodePdfLiteralString(inner.slice(start, j - 1));
          } else if (inner[j] === '<') {
            const end = inner.indexOf('>', j + 1);
            if (end === -1) break;
            combined += decodePdfHexString(inner.slice(j + 1, end));
            j = end + 1;
          } else {
            // Check large negative kerning -> space
            const numMatch = inner.slice(j).match(/^-?\d+(\.\d+)?/);
            if (numMatch) {
              const kern = Number(numMatch[0]);
              if (kern < -180 && !combined.endsWith(' ')) combined += ' ';
              j += numMatch[0].length;
            } else {
              j++;
            }
          }
        }
        if (combined) {
          runs.push({ text: combined, x: tmX, y: tmY, fontSize, color: fillColor });
          tmX += combined.length * fontSize * 0.5;
        }
        stack.length = 0;
        continue;
      }
    }
    stack.push(tok);
    if (stack.length > 32) stack.shift();
  }

  return runs;
}

export function extractPageText(doc: PDFDocument, pageIndex: number): string {
  const content = getPageContentString(doc, pageIndex);
  if (!content) return '';
  const runs = extractTextRunsFromContent(content);
  if (runs.length === 0) return '';

  // Group runs by approximate Y coordinate (descending)
  const sorted = [...runs].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 3) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: string[] = [];
  let currentY = sorted[0].y;
  let currentLine = '';

  for (const run of sorted) {
    if (Math.abs(run.y - currentY) > Math.max(4, run.fontSize * 0.5)) {
      if (currentLine.trim()) lines.push(currentLine.trimEnd());
      currentLine = run.text;
      currentY = run.y;
    } else {
      if (currentLine && !currentLine.endsWith(' ') && !run.text.startsWith(' ')) {
        currentLine += ' ';
      }
      currentLine += run.text;
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trimEnd());
  return lines.join('\n');
}

export function extractAllText(doc: PDFDocument): string[] {
  const pages: string[] = [];
  for (let i = 0; i < doc.getPageCount(); i++) {
    pages.push(extractPageText(doc, i));
  }
  return pages;
}

export interface ExtractedImage {
  name: string;
  pageIndex: number;
  width: number;
  height: number;
  mimeType: string;
  ext: string;
  dataUrl: string;
  blob: Blob;
  size: number;
}

/**
 * Extracts embedded Image XObjects from a PDFDocument.
 * Supports DCTDecode (JPEG) directly and FlateDecode (RGB/Gray/RGBA) via Canvas.
 */
export async function extractEmbeddedImages(doc: PDFDocument): Promise<ExtractedImage[]> {
  const results: ExtractedImage[] = [];
  const seenRefs = new Set<string>();

  for (let pageIdx = 0; pageIdx < doc.getPageCount(); pageIdx++) {
    const page = doc.getPage(pageIdx);
    const resources = page.node.Resources();
    if (!resources) continue;
    const xObjectDict = resources.lookup(PDFName.of('XObject'));
    if (!(xObjectDict instanceof PDFDict)) continue;

    for (const [key, val] of xObjectDict.entries()) {
      const refTag = val instanceof PDFRef ? val.toString() : `${pageIdx}-${key.asString()}`;
      if (seenRefs.has(refTag)) continue;
      seenRefs.add(refTag);

      const resolved = val instanceof PDFRef ? doc.context.lookup(val) : val;
      if (!(resolved instanceof PDFStream)) continue;
      const subtype = resolved.dict.get(PDFName.of('Subtype'));
      if (subtype !== PDFName.of('Image')) continue;

      const widthObj = resolved.dict.get(PDFName.of('Width'));
      const heightObj = resolved.dict.get(PDFName.of('Height'));
      const width = widthObj instanceof PDFNumber ? widthObj.asNumber() : 0;
      const height = heightObj instanceof PDFNumber ? heightObj.asNumber() : 0;
      if (width <= 0 || height <= 0) continue;

      const filterObj = resolved.dict.get(PDFName.of('Filter'));
      const filterName = filterObj instanceof PDFName ? filterObj.asString() : '';

      if (filterName === '/DCTDecode' && resolved instanceof PDFRawStream) {
        const raw = resolved.contents;
        const copy = new Uint8Array(raw);
        const blob = new Blob([copy.buffer], { type: 'image/jpeg' });
        const dataUrl = URL.createObjectURL(blob);
        results.push({
          name: `page-${pageIdx + 1}-${key.asString().replace('/', '')}.jpg`,
          pageIndex: pageIdx,
          width,
          height,
          mimeType: 'image/jpeg',
          ext: 'jpg',
          dataUrl,
          blob,
          size: blob.size,
        });
      } else {
        // Attempt FlateDecode / raw pixel buffer to PNG via Canvas
        try {
          const decoded = decodeStreamBytes(resolved);
          const colorSpace = resolved.dict.get(PDFName.of('ColorSpace'));
          const csName = colorSpace instanceof PDFName ? colorSpace.asString() : '/DeviceRGB';
          const channels = csName === '/DeviceGray' ? 1 : csName === '/DeviceCMYK' ? 4 : 3;
          const expected = width * height * channels;
          if (decoded.length >= expected) {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              const imgData = ctx.createImageData(width, height);
              const px = imgData.data;
              for (let p = 0; p < width * height; p++) {
                const di = p * 4;
                if (channels === 1) {
                  const v = decoded[p];
                  px[di] = v;
                  px[di + 1] = v;
                  px[di + 2] = v;
                  px[di + 3] = 255;
                } else if (channels === 3) {
                  const si = p * 3;
                  px[di] = decoded[si];
                  px[di + 1] = decoded[si + 1];
                  px[di + 2] = decoded[si + 2];
                  px[di + 3] = 255;
                } else {
                  const si = p * 4;
                  const c = decoded[si] / 255;
                  const m = decoded[si + 1] / 255;
                  const y = decoded[si + 2] / 255;
                  const k = decoded[si + 3] / 255;
                  px[di] = Math.round(255 * (1 - c) * (1 - k));
                  px[di + 1] = Math.round(255 * (1 - m) * (1 - k));
                  px[di + 2] = Math.round(255 * (1 - y) * (1 - k));
                  px[di + 3] = 255;
                }
              }
              ctx.putImageData(imgData, 0, 0);
              const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
              if (blob) {
                const dataUrl = URL.createObjectURL(blob);
                results.push({
                  name: `page-${pageIdx + 1}-${key.asString().replace('/', '')}.png`,
                  pageIndex: pageIdx,
                  width,
                  height,
                  mimeType: 'image/png',
                  ext: 'png',
                  dataUrl,
                  blob,
                  size: blob.size,
                });
              }
            }
          }
        } catch {
          // Skip unsupported image encoding
        }
      }
    }
  }
  return results;
}

/**
 * Renders a PDF page (vector paths, rectangles, text runs, and embedded images) to an HTML5 Canvas.
 */
export async function renderPdfPageToCanvas(
  doc: PDFDocument,
  pageIndex: number,
  scale = 1.5
): Promise<HTMLCanvasElement> {
  const page = doc.getPage(pageIndex);
  const { width, height } = page.getSize();
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(scale, scale);

  const content = getPageContentString(doc, pageIndex);

  // Draw any embedded images on this page as background/positioned layers if Do operator is present
  const resources = page.node.Resources();
  const xObjectMap = new Map<string, HTMLImageElement>();
  if (resources) {
    const xObjDict = resources.lookup(PDFName.of('XObject'));
    if (xObjDict instanceof PDFDict) {
      for (const [key, val] of xObjDict.entries()) {
        const resolved = val instanceof PDFRef ? doc.context.lookup(val) : val;
        if (resolved instanceof PDFStream && resolved.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) {
          const filterObj = resolved.dict.get(PDFName.of('Filter'));
          if (filterObj === PDFName.of('DCTDecode') && resolved instanceof PDFRawStream) {
            const copy = new Uint8Array(resolved.contents);
            const url = URL.createObjectURL(new Blob([copy.buffer], { type: 'image/jpeg' }));
            try {
              const img = await new Promise<HTMLImageElement>((res, rej) => {
                const el = new Image();
                el.onload = () => res(el);
                el.onerror = rej;
                el.src = url;
              });
              xObjectMap.set(key.asString(), img);
            } catch {
              // ignore
            } finally {
              URL.revokeObjectURL(url);
            }
          }
        }
      }
    }
  }

  // Parse basic graphics operators (q/Q, cm, rg/RG, re, m, l, f, S, Do)
  if (content) {
    const lines = content.split(/\r?\n/);
    const stateStack: Array<{
      fill: string;
      stroke: string;
      lineWidth: number;
      matrix: [number, number, number, number, number, number];
    }> = [];
    let fill = '#000000';
    let stroke = '#000000';
    let lineWidth = 1;
    let matrix: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0];

    const toHex = (r: number, g: number, b: number) => {
      const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
      return `#${[c(r), c(g), c(b)].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split(/\s+/);
      const op = parts[parts.length - 1];

      if (op === 'q') {
        stateStack.push({ fill, stroke, lineWidth, matrix: [...matrix] });
      } else if (op === 'Q' && stateStack.length > 0) {
        const prev = stateStack.pop()!;
        fill = prev.fill;
        stroke = prev.stroke;
        lineWidth = prev.lineWidth;
        matrix = prev.matrix;
      } else if (op === 'cm' && parts.length >= 7) {
        const nums = parts.slice(-7, -1).map(Number);
        if (nums.every((n) => !Number.isNaN(n))) {
          matrix = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]];
        }
      } else if (op === 'rg' && parts.length >= 4) {
        const [r, g, b] = parts.slice(-4, -1).map(Number);
        if (!Number.isNaN(r)) fill = toHex(r, g, b);
      } else if (op === 'RG' && parts.length >= 4) {
        const [r, g, b] = parts.slice(-4, -1).map(Number);
        if (!Number.isNaN(r)) stroke = toHex(r, g, b);
      } else if (op === 'w' && parts.length >= 2) {
        const w = Number(parts[parts.length - 2]);
        if (!Number.isNaN(w)) lineWidth = w;
      } else if (op === 're' && parts.length >= 5) {
        const [x, y, w, h] = parts.slice(-5, -1).map(Number);
        if (!Number.isNaN(x)) {
          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lineWidth;
          // PDF y is bottom-up
          const canvasY = height - (y + h);
          ctx.fillRect(x, canvasY, w, h);
        }
      } else if (op === 'Do' && parts.length >= 2) {
        const name = parts[parts.length - 2];
        const img = xObjectMap.get(name);
        if (img) {
          const [a, , , d, e, f] = matrix;
          const imgW = a || img.width;
          const imgH = d || img.height;
          const canvasY = height - (f + imgH);
          ctx.drawImage(img, e, canvasY, imgW, imgH);
        }
      }
    }
  }

  // Render extracted text runs
  const runs = extractTextRunsFromContent(content);
  for (const run of runs) {
    ctx.fillStyle = run.color || '#111111';
    ctx.font = `${Math.max(6, run.fontSize)}px sans-serif`;
    const canvasY = height - run.y;
    ctx.fillText(run.text, run.x, canvasY);
  }

  ctx.restore();
  return canvas;
}

export interface PdfInspectionReport {
  version: string;
  pageCount: number;
  objectCount: number;
  isEncrypted: boolean;
  fonts: Array<{ name: string; subtype: string; encoding: string }>;
  colorSpaces: string[];
  attachments: Array<{ name: string; size: number; data: Uint8Array }>;
  objectBreakdown: {
    pages: number;
    fonts: number;
    images: number;
    contentStreams: number;
    other: number;
    streamBytes: number;
    imageBytes: number;
    fontBytes: number;
  };
}

export function inspectPdfStructure(doc: PDFDocument, rawBytes: ArrayBuffer): PdfInspectionReport {
  const headerText = bytesToLatin1(new Uint8Array(rawBytes.slice(0, 32)));
  const versionMatch = headerText.match(/%PDF-(\d+\.\d+)/);
  const version = versionMatch ? versionMatch[1] : '1.7';

  const fontsMap = new Map<string, { name: string; subtype: string; encoding: string }>();
  const colorSpaces = new Set<string>();
  const attachments: Array<{ name: string; size: number; data: Uint8Array }> = [];

  let pages = 0;
  let fonts = 0;
  let images = 0;
  let contentStreams = 0;
  let other = 0;
  let streamBytes = 0;
  let imageBytes = 0;
  let fontBytes = 0;

  const indirectObjects = doc.context.enumerateIndirectObjects();
  for (const [, obj] of indirectObjects) {
    if (obj instanceof PDFDict) {
      const type = obj.get(PDFName.of('Type'));
      const subtype = obj.get(PDFName.of('Subtype'));

      if (type === PDFName.of('Page')) {
        pages++;
      } else if (type === PDFName.of('Font')) {
        fonts++;
        const baseFont = obj.get(PDFName.of('BaseFont'));
        const enc = obj.get(PDFName.of('Encoding'));
        const fontName = baseFont instanceof PDFName ? baseFont.asString().replace('/', '') : 'EmbeddedFont';
        const subName = subtype instanceof PDFName ? subtype.asString().replace('/', '') : 'Unknown';
        const encName = enc instanceof PDFName ? enc.asString().replace('/', '') : 'Standard';
        fontsMap.set(fontName, { name: fontName, subtype: subName, encoding: encName });
      } else if (type === PDFName.of('Filespec')) {
        const fNameObj = obj.get(PDFName.of('UF')) ?? obj.get(PDFName.of('F'));
        const ef = obj.get(PDFName.of('EF'));
        const efDict = ef instanceof PDFRef ? doc.context.lookup(ef) : ef;
        if (efDict instanceof PDFDict) {
          const fStreamRef = efDict.get(PDFName.of('F'));
          const fStream = fStreamRef instanceof PDFRef ? doc.context.lookup(fStreamRef) : fStreamRef;
          if (fStream instanceof PDFStream) {
            const data = decodeStreamBytes(fStream);
            const name =
              fNameObj instanceof PDFString || fNameObj instanceof PDFHexString
                ? fNameObj.decodeText()
                : `attachment-${attachments.length + 1}.bin`;
            attachments.push({ name, size: data.length, data });
          }
        }
      } else {
        other++;
      }

      const cs = obj.get(PDFName.of('ColorSpace'));
      if (cs instanceof PDFName) {
        colorSpaces.add(cs.asString().replace('/', ''));
      } else if (cs instanceof PDFArray && cs.size() > 0) {
        const first = cs.get(0);
        if (first instanceof PDFName) colorSpaces.add(first.asString().replace('/', ''));
      }
    } else if (obj instanceof PDFStream) {
      const len = obj instanceof PDFRawStream ? obj.contents.length : obj.getContents().length;
      streamBytes += len;
      const subtype = obj.dict.get(PDFName.of('Subtype'));
      if (subtype === PDFName.of('Image')) {
        images++;
        imageBytes += len;
        const cs = obj.dict.get(PDFName.of('ColorSpace'));
        if (cs instanceof PDFName) colorSpaces.add(cs.asString().replace('/', ''));
      } else if (subtype === PDFName.of('Type1C') || subtype === PDFName.of('CIDFontType0C')) {
        fontBytes += len;
      } else {
        contentStreams++;
      }
    } else {
      other++;
    }
  }

  // Also scan page resources for ColorSpace & Font references
  for (let i = 0; i < doc.getPageCount(); i++) {
    const res = doc.getPage(i).node.Resources();
    if (!res) continue;
    const csDict = res.lookup(PDFName.of('ColorSpace'));
    if (csDict instanceof PDFDict) {
      for (const [, v] of csDict.entries()) {
        const resolved = v instanceof PDFRef ? doc.context.lookup(v) : v;
        if (resolved instanceof PDFName) colorSpaces.add(resolved.asString().replace('/', ''));
        else if (resolved instanceof PDFArray && resolved.size() > 0) {
          const first = resolved.get(0);
          if (first instanceof PDFName) colorSpaces.add(first.asString().replace('/', ''));
        }
      }
    }
  }

  return {
    version,
    pageCount: doc.getPageCount(),
    objectCount: indirectObjects.length,
    isEncrypted: doc.isEncrypted,
    fonts: Array.from(fontsMap.values()),
    colorSpaces: colorSpaces.size > 0 ? Array.from(colorSpaces) : ['DeviceRGB'],
    attachments,
    objectBreakdown: {
      pages,
      fonts,
      images,
      contentStreams,
      other,
      streamBytes,
      imageBytes,
      fontBytes,
    },
  };
}
