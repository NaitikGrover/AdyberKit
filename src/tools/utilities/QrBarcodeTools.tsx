import { useEffect, useMemo, useRef, useState } from 'react';
import { QrCode, ScanLine } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, FileDropZone, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

// ---------------- QR SCANNER ----------------
interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue: string; format: string }>>;
}

export function QrScannerTool({ initialFile, onStatusChange }: ToolProps) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [imgInfo, setImgInfo] = useState<{ w: number; h: number; name: string } | null>(null);
  const [decoded, setDecoded] = useState<Array<{ format: string; rawValue: string }>>([]);
  const [note, setNote] = useState<string>('Drop an image containing a QR code or barcode to inspect and decode.');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const processFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setDecoded([]);
    const img = new Image();
    img.onload = async () => {
      setImgInfo({ w: img.naturalWidth, h: img.naturalHeight, name: file.name });
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
      }
      const Detector = (window as unknown as { BarcodeDetector?: new (opts?: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
      if (!Detector) {
        setNote('Image loaded onto canvas. Native BarcodeDetector API is not available in this browser — try Chromium/Edge/Chrome for automatic QR decoding.');
        return;
      }
      try {
        const detector = new Detector({ formats: ['qr_code', 'ean_13', 'upc_a', 'code_128', 'code_39'] });
        const results = await detector.detect(img);
        if (results.length === 0) {
          setNote('No QR code or barcode detected in this image.');
        } else {
          setDecoded(results);
          setNote(`Detected ${results.length} code(s).`);
          onStatusChange?.(`Decoded ${results.length} code(s)`);
        }
      } catch (err) {
        setNote(err instanceof Error ? err.message : 'Failed to scan image.');
      }
    };
    img.src = url;
  };

  useEffect(() => {
    if (initialFile) processFile(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*"
        onFiles={(files) => { if (files[0]) processFile(files[0]); }}
        title="Drop QR or Barcode image here"
        subtitle="Decodes locally via browser BarcodeDetector & Canvas"
        compact
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard className="space-y-3">
          <div className="flex items-center gap-2">
            <ScanLine size={15} style={{ color: 'var(--accent)' }} />
            <h3 className="text-[14px] font-semibold">Canvas Inspector</h3>
          </div>
          {previewUrl ? (
            <div className="space-y-2">
              <img src={previewUrl} alt="Uploaded QR" className="max-h-64 rounded-lg border mx-auto object-contain" style={{ borderColor: 'var(--border-hairline)' }} />
              {imgInfo && (
                <div className="text-[12px] font-mono-code text-center" style={{ color: 'var(--text-muted)' }}>
                  {imgInfo.name} — {imgInfo.w} × {imgInfo.h} px
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 flex flex-col items-center gap-2" style={{ color: 'var(--text-muted)' }}>
              <QrCode size={28} />
              <span className="text-[12px]">No image loaded</span>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </PanelCard>

        <PanelCard className="space-y-3">
          <h3 className="text-[14px] font-semibold">Decoded Output</h3>
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>{note}</p>
          {decoded.map((item, idx) => (
            <div key={idx} className="rounded-lg p-3 border space-y-1.5" style={inputStyle}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-mono-code" style={{ color: 'var(--accent)' }}>{item.format}</span>
                <CopyButton text={item.rawValue} />
              </div>
              <div className="text-[13px] font-mono-code break-all">{item.rawValue}</div>
            </div>
          ))}
        </PanelCard>
      </div>
    </div>
  );
}

// ---------------- BARCODE GENERATOR ----------------
type BarcodeFormat = 'code128' | 'ean13' | 'upca' | 'code39';

// EAN-13 / UPC-A encoding tables (L, G, R)
const L_CODES = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G_CODES = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R_CODES = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

function computeEanCheckDigit(digits12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(digits12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return String((10 - (sum % 10)) % 10);
}

function encodeEan13(raw: string): { bits: string; text: string } {
  const clean = raw.replace(/\D/g, '');
  if (clean.length < 12) throw new Error('EAN-13 requires 12 or 13 digits');
  const base12 = clean.slice(0, 12);
  const full13 = base12 + computeEanCheckDigit(base12);
  const first = Number(full13[0]);
  const parity = EAN_PARITY[first];
  let bits = '101';
  for (let i = 1; i <= 6; i++) {
    const d = Number(full13[i]);
    bits += parity[i - 1] === 'L' ? L_CODES[d] : G_CODES[d];
  }
  bits += '01010';
  for (let i = 7; i <= 12; i++) {
    bits += R_CODES[Number(full13[i])];
  }
  bits += '101';
  return { bits, text: full13 };
}

function encodeUpcA(raw: string): { bits: string; text: string } {
  const clean = raw.replace(/\D/g, '');
  if (clean.length < 11) throw new Error('UPC-A requires 11 or 12 digits');
  const base11 = clean.slice(0, 11);
  let sumOdd = 0;
  let sumEven = 0;
  for (let i = 0; i < 11; i++) {
    if (i % 2 === 0) sumOdd += Number(base11[i]);
    else sumEven += Number(base11[i]);
  }
  const check = (10 - ((sumOdd * 3 + sumEven) % 10)) % 10;
  const full12 = base11 + String(check);
  let bits = '101';
  for (let i = 0; i < 6; i++) bits += L_CODES[Number(full12[i])];
  bits += '01010';
  for (let i = 6; i < 12; i++) bits += R_CODES[Number(full12[i])];
  bits += '101';
  return { bits, text: full12 };
}

// Code 39 table
const CODE39_MAP: Record<string, string> = {
  '0': '101001101101', '1': '110100101011', '2': '101100101011', '3': '110110010101',
  '4': '101001101011', '5': '110100110101', '6': '101100110101', '7': '101001011011',
  '8': '110100101101', '9': '101100101101', 'A': '110101001011', 'B': '101101001011',
  'C': '110110100101', 'D': '101011001011', 'E': '110101100101', 'F': '101101100101',
  'G': '101010011011', 'H': '110101001101', 'I': '101101001101', 'J': '101011001101',
  'K': '110101010011', 'L': '101101010011', 'M': '110110101001', 'N': '101011010011',
  'O': '110101101001', 'P': '101101101001', 'Q': '101010110011', 'R': '110101011001',
  'S': '101101011001', 'T': '101011011001', 'U': '110010101011', 'V': '100110101011',
  'W': '110011010101', 'X': '100101101011', 'Y': '110010110101', 'Z': '100110110101',
  '-': '100101011011', '.': '110010101101', ' ': '100110101101', '$': '100100100101',
  '/': '100100101001', '+': '100101001001', '%': '101001001001', '*': '100101101101',
};

function encodeCode39(raw: string): { bits: string; text: string } {
  const up = raw.toUpperCase();
  if (!up) throw new Error('Enter text for Code 39');
  const full = `*${up}*`;
  const parts: string[] = [];
  for (const ch of full) {
    const code = CODE39_MAP[ch];
    if (!code) throw new Error(`Unsupported character "${ch}" in Code 39`);
    parts.push(code);
  }
  return { bits: parts.join('0'), text: up };
}

// Code 128B patterns (indices 0-106)
const C128_PATTERNS = [
  '11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100',
  '10001100100','11001001000','11001000100','11000100100','10110011100','10011011100','10011001110','10111001100',
  '10011101100','10011100110','11001110010','11001011100','11001001110','11011100100','11001110100','11101101110',
  '11101001100','11100101100','11100100110','11101100100','11100110100','11100110010','11011011000','11011000110',
  '11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000',
  '11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110',
  '11101110110','11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110',
  '11100010110','11101101000','11101100010','11100011010','11101111010','11001000010','11110001010','10100110000',
  '10100001100','10010110000','10010000110','10000101100','10000100110','10110010000','10110000100','10011010000',
  '10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010',
  '10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100',
  '11110010010','11011011110','11011110110','11110110110','10101111000','10100011110','10001011110','10111101000',
  '10111100010','11110101000','11110100010','10111011110','10111101110','11101011110','11110101110','11010000100',
  '11010010000','11010011100','1100011101011',
];

function encodeCode128B(raw: string): { bits: string; text: string } {
  if (!raw) throw new Error('Enter text for Code 128');
  let checksum = 104; // Start B
  let bits = C128_PATTERNS[104];
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code < 32 || code > 126) throw new Error(`Unsupported ASCII character in Code 128B`);
    const val = code - 32;
    checksum += val * (i + 1);
    bits += C128_PATTERNS[val];
  }
  bits += C128_PATTERNS[checksum % 103];
  bits += C128_PATTERNS[106]; // Stop
  return { bits, text: raw };
}

export function BarcodeGeneratorTool({
  defaultFormat = 'code128',
  onStatusChange,
}: ToolProps & { defaultFormat?: BarcodeFormat }) {
  const [format, setFormat] = useState<BarcodeFormat>(defaultFormat);
  const [value, setValue] = useState(
    defaultFormat === 'ean13' ? '590123412345' : defaultFormat === 'upca' ? '03600029145' : 'ADYBER-2026'
  );
  const [barHeight, setBarHeight] = useState(80);
  const [showText, setShowText] = useState(true);

  const encoded = useMemo(() => {
    try {
      if (format === 'ean13') return { ...encodeEan13(value), error: null };
      if (format === 'upca') return { ...encodeUpcA(value), error: null };
      if (format === 'code39') return { ...encodeCode39(value), error: null };
      return { ...encodeCode128B(value), error: null };
    } catch (err) {
      return { bits: '', text: '', error: err instanceof Error ? err.message : 'Invalid input' };
    }
  }, [format, value]);

  const svgMarkup = useMemo(() => {
    if (!encoded.bits) return '';
    const quiet = 12;
    const barW = 2;
    const width = encoded.bits.length * barW + quiet * 2;
    const height = barHeight + (showText ? 26 : 12);
    const rects: string[] = [];
    let x = quiet;
    for (const bit of encoded.bits) {
      if (bit === '1') {
        rects.push(`<rect x="${x}" y="8" width="${barW}" height="${barHeight}" fill="#111111" />`);
      }
      x += barW;
    }
    const label = showText
      ? `<text x="${width / 2}" y="${barHeight + 22}" text-anchor="middle" font-family="monospace" font-size="13" fill="#111111">${encoded.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff"/>${rects.join('')}${label}</svg>`;
  }, [encoded, barHeight, showText]);

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode-${format}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onStatusChange?.(`Downloaded barcode-${format}.svg`);
  };

  const downloadPng = () => {
    if (!svgMarkup) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `barcode-${format}.png`;
        a.click();
        onStatusChange?.(`Downloaded barcode-${format}.png`);
      }
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-4">
      <PanelCard className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'code128', label: 'Code 128' },
              { id: 'ean13', label: 'EAN-13' },
              { id: 'upca', label: 'UPC-A' },
              { id: 'code39', label: 'Code 39' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFormat(f.id);
                if (f.id === 'ean13') setValue('590123412345');
                else if (f.id === 'upca') setValue('03600029145');
                else setValue('ADYBER-2026');
              }}
              className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer"
              style={format === f.id ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : inputStyle}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div>
          <FieldLabel>Barcode Data</FieldLabel>
          <input type="text" value={value} onChange={(e) => setValue(e.target.value)} className="w-full h-10 px-3 rounded-lg border text-[14px] font-mono-code" style={inputStyle} />
        </div>

        <div className="grid grid-cols-2 gap-3 items-center">
          <div>
            <FieldLabel>Bar Height ({barHeight}px)</FieldLabel>
            <input type="range" min={40} max={140} value={barHeight} onChange={(e) => setBarHeight(Number(e.target.value))} className="w-full" />
          </div>
          <label className="flex items-center gap-2 text-[13px] cursor-pointer mt-4">
            <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} />
            <span>Show human-readable text</span>
          </label>
        </div>
      </PanelCard>

      <PanelCard className="flex flex-col items-center justify-center space-y-4">
        {encoded.error ? (
          <p className="text-[13px]" style={{ color: 'var(--negative)' }}>{encoded.error}</p>
        ) : (
          <div className="p-4 rounded-xl border bg-white overflow-x-auto max-w-full" style={{ borderColor: 'var(--border-hairline)' }}>
            <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <DownloadButton onClick={downloadPng} disabled={!svgMarkup} label="PNG" />
          <DownloadButton onClick={downloadSvg} disabled={!svgMarkup} label="SVG" primary={false} />
          <CopyButton text={svgMarkup} label="Copy SVG" />
        </div>
      </PanelCard>
    </div>
  );
}

export function createBarcodeGenerator(defaultFormat: BarcodeFormat) {
  return function ParameterizedBarcodeGenerator(props: ToolProps) {
    return <BarcodeGeneratorTool {...props} defaultFormat={defaultFormat} />;
  };
}
