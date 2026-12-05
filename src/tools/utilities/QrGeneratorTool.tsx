import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

type QrMode = 'text' | 'wifi' | 'vcard';

export function QrGeneratorTool({
  initialText,
  onStatusChange,
  defaultMode = 'text',
}: ToolProps & { defaultMode?: QrMode }) {
  const [mode, setMode] = useState<QrMode>(defaultMode);
  const [textVal, setTextVal] = useState(initialText || 'https://adyber.tools');

  // Wi-Fi
  const [ssid, setSsid] = useState('StudioWiFi');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  // vCard
  const [vcName, setVcName] = useState('Alex Rivera');
  const [vcOrg, setVcOrg] = useState('Adyber Studio');
  const [vcPhone, setVcPhone] = useState('+1 555 0142');
  const [vcEmail, setVcEmail] = useState('alex@example.com');
  const [vcUrl, setVcUrl] = useState('https://example.com');

  // Styling
  const [size, setSize] = useState(280);
  const [fgColor, setFgColor] = useState('#161618');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');

  const [pngUrl, setPngUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [error, setError] = useState<string | null>(null);

  const payload = useMemo(() => {
    if (mode === 'text') return textVal;
    if (mode === 'wifi') {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiEnc};S:${esc(ssid)};P:${wifiEnc === 'nopass' ? '' : esc(wifiPass)};;`;
    }
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${vcName}`,
      vcOrg ? `ORG:${vcOrg}` : '',
      vcPhone ? `TEL:${vcPhone}` : '',
      vcEmail ? `EMAIL:${vcEmail}` : '',
      vcUrl ? `URL:${vcUrl}` : '',
      'END:VCARD',
    ]
      .filter(Boolean)
      .join('\n');
  }, [mode, textVal, ssid, wifiPass, wifiEnc, vcName, vcOrg, vcPhone, vcEmail, vcUrl]);

  useEffect(() => {
    if (!payload.trim()) {
      setPngUrl('');
      setSvgMarkup('');
      return;
    }
    let cancelled = false;
    setError(null);

    const opts = {
      width: size,
      margin: 2,
      errorCorrectionLevel: ecLevel,
      color: { dark: fgColor, light: bgColor },
    };

    Promise.all([
      QRCode.toDataURL(payload, opts),
      QRCode.toString(payload, { ...opts, type: 'svg' }),
    ])
      .then(([dataUrl, svg]) => {
        if (cancelled) return;
        setPngUrl(dataUrl);
        setSvgMarkup(svg);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Could not encode QR code');
      });

    return () => {
      cancelled = true;
    };
  }, [payload, size, fgColor, bgColor, ecLevel]);

  const downloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = 'qrcode.png';
    a.click();
    onStatusChange?.('Downloaded qrcode.png');
  };

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrcode.svg';
    a.click();
    URL.revokeObjectURL(url);
    onStatusChange?.('Downloaded qrcode.svg');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
      <PanelCard className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'text', label: 'Text / URL' },
              { id: 'wifi', label: 'Wi-Fi' },
              { id: 'vcard', label: 'vCard Contact' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer"
              style={
                mode === t.id
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {mode === 'text' && (
          <div>
            <FieldLabel>Text or URL</FieldLabel>
            <textarea
              rows={4}
              value={textVal}
              onChange={(e) => setTextVal(e.target.value)}
              placeholder="https://example.com or any text"
              className="w-full p-3 rounded-lg text-[13px] border outline-none resize-y"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        )}

        {mode === 'wifi' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Network Name (SSID)</FieldLabel>
              <input type="text" value={ssid} onChange={(e) => setSsid(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Encryption</FieldLabel>
              <select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
            {wifiEnc !== 'nopass' && (
              <div className="sm:col-span-2">
                <FieldLabel>Password</FieldLabel>
                <input type="text" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
              </div>
            )}
          </div>
        )}

        {mode === 'vcard' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Full Name</FieldLabel>
              <input type="text" value={vcName} onChange={(e) => setVcName(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Organization</FieldLabel>
              <input type="text" value={vcOrg} onChange={(e) => setVcOrg(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Phone</FieldLabel>
              <input type="text" value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Email</FieldLabel>
              <input type="email" value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Website</FieldLabel>
              <input type="url" value={vcUrl} onChange={(e) => setVcUrl(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <FieldLabel>Size ({size}px)</FieldLabel>
            <input type="range" min={160} max={512} step={16} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <FieldLabel>Error Correction</FieldLabel>
            <select value={ecLevel} onChange={(e) => setEcLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')} className="w-full h-8 px-2 rounded-lg border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </div>
          <div>
            <FieldLabel>Foreground</FieldLabel>
            <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-full h-8 rounded cursor-pointer border" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Background</FieldLabel>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-8 rounded cursor-pointer border" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>
        </div>
      </PanelCard>

      <PanelCard className="flex flex-col items-center justify-center space-y-4">
        {error ? (
          <p className="text-[13px]" style={{ color: 'var(--negative)' }}>{error}</p>
        ) : pngUrl ? (
          <div className="p-4 rounded-xl border" style={{ backgroundColor: bgColor, borderColor: 'var(--border-hairline)' }}>
            <img src={pngUrl} alt="Generated QR Code" className="max-w-[240px] w-full h-auto block" />
          </div>
        ) : (
          <div className="py-12 flex flex-col items-center gap-2" style={{ color: 'var(--text-muted)' }}>
            <QrCode size={32} />
            <span className="text-[13px]">Enter content to generate a QR code</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2">
          <DownloadButton onClick={downloadPng} disabled={!pngUrl} label="PNG" />
          <DownloadButton onClick={downloadSvg} disabled={!svgMarkup} label="SVG" primary={false} />
          <CopyButton text={svgMarkup} label="Copy SVG" />
        </div>
      </PanelCard>
    </div>
  );
}

export function createQrGenerator(defaultMode: QrMode) {
  return function ParameterizedQrGenerator(props: ToolProps) {
    return <QrGeneratorTool {...props} defaultMode={defaultMode} />;
  };
}
