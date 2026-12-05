import { useEffect, useMemo, useRef, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FileDropZone, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

/* 1. User-Agent Parser & Browser Info */
function parseUserAgent(ua: string) {
  const browser =
    /Edg\/([\d.]+)/.exec(ua)?.[1] ? `Microsoft Edge ${/Edg\/([\d.]+)/.exec(ua)![1]}` :
    /OPR\/([\d.]+)/.exec(ua)?.[1] ? `Opera ${/OPR\/([\d.]+)/.exec(ua)![1]}` :
    /Firefox\/([\d.]+)/.exec(ua)?.[1] ? `Firefox ${/Firefox\/([\d.]+)/.exec(ua)![1]}` :
    /Chrome\/([\d.]+)/.exec(ua)?.[1] ? `Chrome ${/Chrome\/([\d.]+)/.exec(ua)![1]}` :
    /Version\/([\d.]+).*Safari/.exec(ua)?.[1] ? `Safari ${/Version\/([\d.]+).*Safari/.exec(ua)![1]}` : 'Unknown';
  const os =
    /Windows NT 10\.0/.test(ua) ? 'Windows 10/11' :
    /Windows/.test(ua) ? 'Windows' :
    /Mac OS X ([\d_]+)/.exec(ua)?.[1] ? `macOS ${/Mac OS X ([\d_]+)/.exec(ua)![1].replace(/_/g, '.')}` :
    /Android ([\d.]+)/.exec(ua)?.[1] ? `Android ${/Android ([\d.]+)/.exec(ua)![1]}` :
    /iPhone|iPad/.test(ua) ? 'iOS / iPadOS' :
    /Linux/.test(ua) ? 'Linux' : 'Unknown';
  const engine =
    /Gecko\/\d+/.test(ua) && /Firefox/.test(ua) ? 'Gecko' :
    /AppleWebKit/.test(ua) ? (/Chrome|Edg|OPR/.test(ua) ? 'Blink' : 'WebKit') : 'Unknown';
  const device = /Mobile|Android|iPhone/.test(ua) ? 'Mobile' : /iPad|Tablet/.test(ua) ? 'Tablet' : 'Desktop';
  return { browser, os, engine, device };
}

export function BrowserInfoTool({
  initialText,
  onStatusChange,
  mode = 'ua',
}: ToolProps & { mode?: 'ua' | 'browser' }) {
  const [ua, setUa] = useState(initialText || (typeof navigator !== 'undefined' ? navigator.userAgent : ''));
  const parsed = useMemo(() => parseUserAgent(ua), [ua]);
  const [viewport, setViewport] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    onStatusChange?.(`${parsed.browser} on ${parsed.os}`);
  }, [parsed, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>User-Agent String</FieldLabel>
          <CopyButton text={ua} />
        </div>
        <textarea value={ua} onChange={(e) => setUa(e.target.value)} rows={3} className="w-full rounded-lg border p-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['Browser', parsed.browser],
          ['Operating System', parsed.os],
          ['Rendering Engine', parsed.engine],
          ['Device Class', parsed.device],
          ...(mode === 'browser'
            ? [
                ['Viewport', `${viewport.w} × ${viewport.h}`],
                ['Screen', `${window.screen.width} × ${window.screen.height}`],
                ['Pixel Ratio', `${window.devicePixelRatio}x`],
                ['Timezone', Intl.DateTimeFormat().resolvedOptions().timeZone],
                ['Language', navigator.language],
                ['CPU Cores', String(navigator.hardwareConcurrency || '—')],
                ['Online', navigator.onLine ? 'Yes' : 'No'],
                ['Cookies Enabled', navigator.cookieEnabled ? 'Yes' : 'No'],
              ]
            : []),
        ].map(([k, v]) => (
          <PanelCard key={k} padding="p-3">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{k}</div>
            <div className="font-mono-code text-[13px] font-medium mt-0.5 break-all">{v}</div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}

/* 2. Keyboard Event Tester */
interface KeyLog { key: string; code: string; keyCode: number; mods: string }

export function KeyboardTesterTool({ onStatusChange }: ToolProps) {
  const [last, setLast] = useState<KeyLog | null>(null);
  const [history, setHistory] = useState<KeyLog[]>([]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      e.preventDefault();
      const mods = [e.ctrlKey && 'Ctrl', e.shiftKey && 'Shift', e.altKey && 'Alt', e.metaKey && 'Meta'].filter(Boolean).join(' + ') || 'None';
      const entry = { key: e.key === ' ' ? 'Space' : e.key, code: e.code, keyCode: e.keyCode, mods };
      setLast(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 20));
      onStatusChange?.(`Key: ${entry.key} (${entry.code})`);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="text-center py-8">
        <div className="text-[12px] uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
          Press any key on your keyboard
        </div>
        <div className="text-[32px] font-mono-code font-bold">{last ? last.key : 'Waiting…'}</div>
        {last && (
          <div className="mt-4 flex flex-wrap justify-center gap-3 text-[12px] font-mono-code">
            <span className="px-3 py-1 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>code: {last.code}</span>
            <span className="px-3 py-1 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>keyCode: {last.keyCode}</span>
            <span className="px-3 py-1 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>modifiers: {last.mods}</span>
          </div>
        )}
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Recent Key History ({history.length})</FieldLabel>
          <button type="button" onClick={() => setHistory([])} className="text-[12px] underline cursor-pointer" style={{ color: 'var(--text-muted)' }}>Clear</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {history.map((h, i) => (
            <span key={i} className="px-2 py-1 rounded border font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              {h.key} <span style={{ color: 'var(--text-muted)' }}>({h.code})</span>
            </span>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}

/* 3. ASCII Table Reference */
const CTRL_NAMES = [
  'NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','TAB','LF','VT','FF','CR','SO','SI',
  'DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US',
];

export function AsciiTableTool({ onStatusChange }: ToolProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'all' | 'printable' | 'control'>('all');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Array.from({ length: 128 }, (_, code) => {
      const char = code < 32 ? CTRL_NAMES[code] : code === 127 ? 'DEL' : code === 32 ? 'SPACE' : String.fromCharCode(code);
      const kind = code < 32 || code === 127 ? 'control' : 'printable';
      return { code, hex: `0x${code.toString(16).toUpperCase().padStart(2, '0')}`, oct: code.toString(8).padStart(3, '0'), bin: code.toString(2).padStart(7, '0'), char, kind };
    }).filter((r) => (group === 'all' || r.kind === group) && (!q || r.char.toLowerCase().includes(q) || String(r.code) === q || r.hex.toLowerCase().includes(q)));
  }, [query, group]);

  useEffect(() => {
    onStatusChange?.(`${rows.length} ASCII characters`);
  }, [rows.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center gap-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by char, decimal (65), or hex (0x41)…" className="flex-1 min-w-[200px] h-9 rounded-lg border px-3 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        <div className="flex gap-1">
          {(['all', 'printable', 'control'] as const).map((g) => (
            <button key={g} type="button" onClick={() => setGroup(g)} className="px-2.5 py-1 rounded-md text-[12px] border capitalize cursor-pointer" style={{ backgroundColor: group === g ? 'var(--accent)' : 'var(--bg-raised)', color: group === g ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {g}
            </button>
          ))}
        </div>
      </PanelCard>
      <PanelCard>
        <div className="overflow-x-auto max-h-[440px]">
          <table className="w-full text-[12px] font-mono-code border-collapse">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
                <th className="text-right py-1.5 pr-3">Dec</th>
                <th className="text-left py-1.5 pr-3">Hex</th>
                <th className="text-left py-1.5 pr-3">Oct</th>
                <th className="text-left py-1.5 pr-3">Bin</th>
                <th className="text-left py-1.5">Char</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code} className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-1 pr-3 text-right">{r.code}</td>
                  <td className="py-1 pr-3">{r.hex}</td>
                  <td className="py-1 pr-3">{r.oct}</td>
                  <td className="py-1 pr-3">{r.bin}</td>
                  <td className="py-1 font-semibold">{r.char}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </div>
  );
}

/* 4. Hex Viewer */
export function HexViewerTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const [bytes, setBytes] = useState<Uint8Array>(() => new TextEncoder().encode(initialText || 'Adyber Tools Hex Viewer — Drop any binary or text file!'));
  const [fileName, setFileName] = useState<string>('text-buffer');

  useEffect(() => {
    if (!initialFile) return;
    setFileName(initialFile.name);
    initialFile.arrayBuffer().then((buf) => setBytes(new Uint8Array(buf.slice(0, 65536)))).catch(() => {});
  }, [initialFile]);

  const rows = useMemo(() => {
    const out: { offset: string; hex: string; ascii: string }[] = [];
    const limit = Math.min(bytes.length, 4096);
    for (let i = 0; i < limit; i += 16) {
      const slice = bytes.slice(i, i + 16);
      const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const ascii = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      out.push({ offset: i.toString(16).padStart(8, '0'), hex, ascii });
    }
    return out;
  }, [bytes]);

  useEffect(() => {
    onStatusChange?.(`${fileName}: ${bytes.length} bytes`);
  }, [fileName, bytes.length, onStatusChange]);

  const dumpText = rows.map((r) => `${r.offset}  ${r.hex}  |${r.ascii}|`).join('\n');

  return (
    <div className="space-y-4">
      <PanelCard>
        <FileDropZone
          compact
          title="Drop any file to inspect hex bytes (first 64 KB)"
          onFiles={(files) => {
            setFileName(files[0].name);
            files[0].arrayBuffer().then((buf) => setBytes(new Uint8Array(buf.slice(0, 65536)))).catch(() => {});
          }}
        />
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Hex Dump — {fileName} ({bytes.length} bytes)</FieldLabel>
          <CopyButton text={dumpText} label="Copy Dump" />
        </div>
        <pre className="rounded-lg border p-3 font-mono-code text-[11px] overflow-x-auto max-h-[420px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          {dumpText}
        </pre>
      </PanelCard>
    </div>
  );
}

/* 5. Code to Image (Canvas PNG Export) */
const THEMES = {
  Midnight: { bg: 'linear-gradient(135deg, #0f172a, #1e1b4b)', card: '#0b1020', text: '#e2e8f0' },
  Sunset: { bg: 'linear-gradient(135deg, #f97316, #db2777)', card: '#18181b', text: '#f4f4f5' },
  Emerald: { bg: 'linear-gradient(135deg, #059669, #0284c7)', card: '#0f172a', text: '#ecfdf5' },
  Minimal: { bg: '#e5e7eb', card: '#ffffff', text: '#111827' },
};

export function CodeToImageTool({ initialText, onStatusChange }: ToolProps) {
  const [code, setCode] = useState(
    initialText || `function greet(name: string) {\n  return \`Hello, \${name}!\`;\n}\n\nconsole.log(greet("Adyber"));`
  );
  const [title, setTitle] = useState('greet.ts');
  const [theme, setTheme] = useState<keyof typeof THEMES>('Midnight');
  const [padding, setPadding] = useState(36);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    onStatusChange?.(`Code snippet (${code.split('\n').length} lines)`);
  }, [code, onStatusChange]);

  const downloadPng = () => {
    const canvas = canvasRef.current || document.createElement('canvas');
    const lines = code.split('\n');
    const fontSize = 14;
    const lineH = 22;
    const maxCols = Math.max(28, ...lines.map((l) => l.length));
    const cardW = Math.min(920, maxCols * 8.6 + 48);
    const cardH = lines.length * lineH + 64;
    const w = cardW + padding * 2;
    const h = cardH + padding * 2;
    const dpr = 2;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const t = THEMES[theme];
    if (t.bg.startsWith('linear')) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      if (theme === 'Midnight') { g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#312e81'); }
      else if (theme === 'Sunset') { g.addColorStop(0, '#f97316'); g.addColorStop(1, '#db2777'); }
      else { g.addColorStop(0, '#059669'); g.addColorStop(1, '#0284c7'); }
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = t.bg;
    }
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = t.card;
    ctx.beginPath();
    ctx.roundRect(padding, padding, cardW, cardH, 12);
    ctx.fill();

    // Window dots
    ['#ef4444', '#f59e0b', '#10b981'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(padding + 20 + i * 18, padding + 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = theme === 'Minimal' ? '#6b7280' : '#94a3b8';
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(title, padding + 80, padding + 24);

    ctx.fillStyle = t.text;
    ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    lines.forEach((line, i) => {
      ctx.fillText(line, padding + 24, padding + 56 + i * lineH);
    });

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.replace(/[^a-zA-Z0-9._-]/g, '_') || 'code'}.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const t = THEMES[theme];

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <FieldLabel>Theme</FieldLabel>
            <select value={theme} onChange={(e) => setTheme(e.target.value as keyof typeof THEMES)} className="h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              {Object.keys(THEMES).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Filename</FieldLabel>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Padding ({padding}px)</FieldLabel>
            <input type="range" min={16} max={64} value={padding} onChange={(e) => setPadding(Number(e.target.value))} />
          </div>
        </div>
        <DownloadButton label="Export PNG" onClick={downloadPng} />
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Code</FieldLabel>
          <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={10} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <FieldLabel>Live Preview</FieldLabel>
          <div className="rounded-xl overflow-x-auto" style={{ background: t.bg, padding }}>
            <div className="rounded-xl shadow-xl p-4 font-mono-code text-[13px]" style={{ backgroundColor: t.card, color: t.text }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="ml-2 text-[11px] opacity-60">{title}</span>
              </div>
              <pre className="whitespace-pre-wrap">{code}</pre>
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </PanelCard>
      </div>
    </div>
  );
}
