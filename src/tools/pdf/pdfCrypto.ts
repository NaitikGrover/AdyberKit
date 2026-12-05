import { PDFDocument, PDFHexString, PDFName, PDFRawStream, PDFRef, PDFString } from 'pdf-lib';

// Standard PDF padding string (ISO 32000-1, 7.6.3.3)
const PDF_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

// Compact pure-TS MD5 (RFC 1321)
function md5(data: Uint8Array): Uint8Array {
  const r = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const k = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  const bitLen = data.length * 8;
  const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
  const buf = new Uint8Array(data.length + 1 + padLen + 8);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(buf.length - 8, bitLen >>> 0, true);
  view.setUint32(buf.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;

  for (let offset = 0; offset < buf.length; offset += 64) {
    const w = new Uint32Array(16);
    for (let j = 0; j < 16; j++) {
      w[j] = view.getUint32(offset + j * 4, true);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;

    for (let i = 0; i < 64; i++) {
      let f = 0;
      let g = 0;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }
      const temp = d;
      d = c;
      c = b;
      const sum = (a + f + k[i] + w[g]) >>> 0;
      b = (b + ((sum << r[i]) | (sum >>> (32 - r[i])))) >>> 0;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
  }

  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, h0, true);
  ov.setUint32(4, h1, true);
  ov.setUint32(8, h2, true);
  ov.setUint32(12, h3, true);
  return out;
}

function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) s[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 0xff;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
  }
  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff;
    j = (j + s[i]) & 0xff;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
    out[k] = data[k] ^ s[(s[i] + s[j]) & 0xff];
  }
  return out;
}

function padPassword(password: string): Uint8Array {
  const bytes = new TextEncoder().encode(password);
  const out = new Uint8Array(32);
  const len = Math.min(32, bytes.length);
  out.set(bytes.subarray(0, len), 0);
  if (len < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - len), len);
  }
  return out;
}

function computeOwnerKey(ownerPwd: string, userPwd: string): Uint8Array {
  let digest = md5(padPassword(ownerPwd || userPwd));
  for (let i = 0; i < 50; i++) {
    digest = md5(digest.subarray(0, 16));
  }
  let enc = rc4(digest.subarray(0, 16), padPassword(userPwd));
  for (let i = 1; i <= 19; i++) {
    const k = new Uint8Array(16);
    for (let j = 0; j < 16; j++) k[j] = digest[j] ^ i;
    enc = rc4(k, enc);
  }
  return enc;
}

function computeEncryptionKey(
  userPwd: string,
  ownerKey: Uint8Array,
  permissions: number,
  fileId: Uint8Array
): Uint8Array {
  const padded = padPassword(userPwd);
  const permBytes = new Uint8Array(4);
  new DataView(permBytes.buffer).setInt32(0, permissions, true);

  const input = new Uint8Array(padded.length + ownerKey.length + 4 + fileId.length);
  let offset = 0;
  input.set(padded, offset);
  offset += padded.length;
  input.set(ownerKey, offset);
  offset += ownerKey.length;
  input.set(permBytes, offset);
  offset += 4;
  input.set(fileId, offset);

  let digest = md5(input);
  for (let i = 0; i < 50; i++) {
    digest = md5(digest.subarray(0, 16));
  }
  return digest.subarray(0, 16);
}

function computeUserKey(encKey: Uint8Array, fileId: Uint8Array): Uint8Array {
  const input = new Uint8Array(PDF_PADDING.length + fileId.length);
  input.set(PDF_PADDING, 0);
  input.set(fileId, PDF_PADDING.length);
  const hash = md5(input);
  let enc = rc4(encKey, hash);
  for (let i = 1; i <= 19; i++) {
    const k = new Uint8Array(16);
    for (let j = 0; j < 16; j++) k[j] = encKey[j] ^ i;
    enc = rc4(k, enc);
  }
  const out = new Uint8Array(32);
  out.set(enc, 0);
  // 16 bytes arbitrary padding
  out.set(PDF_PADDING.subarray(0, 16), 16);
  return out;
}

function computeObjectKey(encKey: Uint8Array, objNum: number, genNum: number): Uint8Array {
  const buf = new Uint8Array(encKey.length + 5);
  buf.set(encKey, 0);
  buf[encKey.length] = objNum & 0xff;
  buf[encKey.length + 1] = (objNum >> 8) & 0xff;
  buf[encKey.length + 2] = (objNum >> 16) & 0xff;
  buf[encKey.length + 3] = genNum & 0xff;
  buf[encKey.length + 4] = (genNum >> 8) & 0xff;
  return md5(buf).subarray(0, 16);
}

export interface PdfPermissions {
  print?: boolean;
  modify?: boolean;
  copy?: boolean;
  annotate?: boolean;
  fillForms?: boolean;
  accessibility?: boolean;
  assemble?: boolean;
  printHighRes?: boolean;
}

export function buildPermissionFlags(perms: PdfPermissions): number {
  // Base bits (bits 1-2 must be 0, bits 7-8 and 13-32 must be 1 -> -3904)
  let p = -3904;
  if (perms.print !== false) p |= 1 << 2;
  if (perms.modify !== false) p |= 1 << 3;
  if (perms.copy !== false) p |= 1 << 4;
  if (perms.annotate !== false) p |= 1 << 5;
  if (perms.fillForms !== false) p |= 1 << 8;
  if (perms.accessibility !== false) p |= 1 << 9;
  if (perms.assemble !== false) p |= 1 << 10;
  if (perms.printHighRes !== false) p |= 1 << 11;
  return p | 0;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Encrypts a PDFDocument using ISO 32000-1 RC4-128 Standard Security Handler (V=2, R=3).
 */
export async function encryptPdfDocument(
  doc: PDFDocument,
  userPassword: string,
  ownerPassword: string,
  permissions: PdfPermissions = {}
): Promise<Uint8Array> {
  const fileId = crypto.getRandomValues(new Uint8Array(16));
  const permInt = buildPermissionFlags(permissions);
  const ownerKey = computeOwnerKey(ownerPassword || userPassword, userPassword);
  const encKey = computeEncryptionKey(userPassword, ownerKey, permInt, fileId);
  const userKey = computeUserKey(encKey, fileId);

  // Encrypt all indirect strings and streams inside the PDF context
  const encryptValue = (val: unknown, objKey: Uint8Array): void => {
    if (val instanceof PDFString) {
      const raw = new TextEncoder().encode(val.decodeText());
      const enc = rc4(objKey, raw);
      (val as unknown as { value: string }).value = String.fromCharCode(...enc);
    } else if (val instanceof PDFHexString) {
      const hex = val.asString().replace(/[^0-9a-fA-F]/g, '');
      const raw = new Uint8Array(hex.length / 2);
      for (let i = 0; i < raw.length; i++) {
        raw[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      }
      const enc = rc4(objKey, raw);
      (val as unknown as { value: string }).value = toHex(enc);
    }
  };

  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(ref instanceof PDFRef)) continue;
    const objKey = computeObjectKey(encKey, ref.objectNumber, ref.generationNumber);
    if (obj instanceof PDFRawStream) {
      const enc = rc4(objKey, obj.contents);
      (obj as unknown as { contents: Uint8Array }).contents = enc;
    } else {
      encryptValue(obj, objKey);
    }
  }

  const encryptDict = doc.context.obj({
    Filter: PDFName.of('Standard'),
    V: 2,
    R: 3,
    Length: 128,
    P: permInt,
    O: PDFHexString.of(toHex(ownerKey)),
    U: PDFHexString.of(toHex(userKey)),
  });
  const encryptRef = doc.context.register(encryptDict);
  doc.context.trailerInfo.Encrypt = encryptRef;
  doc.context.trailerInfo.ID = doc.context.obj([
    PDFHexString.of(toHex(fileId)),
    PDFHexString.of(toHex(fileId)),
  ]);

  return doc.save({ useObjectStreams: false });
}
