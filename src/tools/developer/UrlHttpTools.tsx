import { useEffect, useMemo, useState } from 'react';
import { Plus, Send, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

/* 1. URL Parser */
export function UrlParserTool({ initialText, onStatusChange }: ToolProps) {
  const [urlStr, setUrlStr] = useState(initialText || 'https://api.adyber.dev:8443/v2/tools/search?q=csv+chart&limit=20&sort=asc#results');

  const parsed = useMemo(() => {
    try {
      const u = new URL(urlStr.trim());
      return {
        valid: true as const,
        protocol: u.protocol,
        username: u.username,
        password: u.password,
        host: u.host,
        hostname: u.hostname,
        port: u.port || '(default)',
        pathname: u.pathname,
        search: u.search,
        hash: u.hash,
        origin: u.origin,
        params: Array.from(u.searchParams.entries()),
      };
    } catch {
      return { valid: false as const };
    }
  }, [urlStr]);

  useEffect(() => {
    onStatusChange?.(parsed.valid ? `${parsed.hostname} (${parsed.params.length} params)` : 'Invalid URL');
  }, [parsed, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>URL to Parse</FieldLabel>
        <input value={urlStr} onChange={(e) => setUrlStr(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      {parsed.valid ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              ['Origin', parsed.origin],
              ['Protocol', parsed.protocol],
              ['Hostname', parsed.hostname],
              ['Port', parsed.port],
              ['Pathname', parsed.pathname],
              ['Hash', parsed.hash || '—'],
            ].map(([k, v]) => (
              <PanelCard key={k} padding="p-3">
                <div className="flex items-center justify-between mb-1"><FieldLabel>{k}</FieldLabel><CopyButton text={v} /></div>
                <div className="font-mono-code text-[12px] break-all">{v}</div>
              </PanelCard>
            ))}
          </div>
          <PanelCard>
            <FieldLabel>Query Parameters ({parsed.params.length})</FieldLabel>
            {parsed.params.length === 0 ? (
              <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>No query parameters.</div>
            ) : (
              <table className="w-full text-[12px] font-mono-code border-collapse">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
                    <th className="text-left py-1.5 pr-3">Key</th>
                    <th className="text-left py-1.5">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.params.map(([k, v], i) => (
                    <tr key={i} className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                      <td className="py-1.5 pr-3 font-medium">{k}</td>
                      <td className="py-1.5 break-all">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </PanelCard>
        </>
      ) : (
        <PanelCard><div className="text-[13px]" style={{ color: 'var(--negative)' }}>Invalid URL (include http:// or https://).</div></PanelCard>
      )}
    </div>
  );
}

/* 2. URL & UTM Cleaner */
const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'fbclid', 'gclid', 'dclid', 'msclkid', 'mc_cid', 'mc_eid', 'igshid', 'ref', 'ref_src', 'si', 'feature',
]);

export function UrlCleanerTool({ initialText, onStatusChange, utmOnly = false }: ToolProps & { utmOnly?: boolean }) {
  const [input, setInput] = useState(
    initialText ||
      'https://example.com/article?id=42&utm_source=twitter&utm_medium=social&utm_campaign=launch&fbclid=IwAR3xyz&gclid=12345'
  );
  const [stripAllParams, setStripAllParams] = useState(false);

  const { cleaned, removedCount } = useMemo(() => {
    let removed = 0;
    const lines = input.split('\n').map((line) => {
      const t = line.trim();
      if (!t) return '';
      try {
        const u = new URL(t);
        for (const key of Array.from(u.searchParams.keys())) {
          const isUtm = key.toLowerCase().startsWith('utm_');
          const isTracker = utmOnly ? isUtm : TRACKING_PARAMS.has(key.toLowerCase()) || isUtm;
          if (stripAllParams || isTracker) {
            u.searchParams.delete(key);
            removed++;
          }
        }
        return u.toString();
      } catch {
        return line;
      }
    });
    return { cleaned: lines.join('\n'), removedCount: removed };
  }, [input, stripAllParams, utmOnly]);

  useEffect(() => {
    onStatusChange?.(`Removed ${removedCount} tracking parameter(s)`);
  }, [removedCount, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
          <input type="checkbox" checked={stripAllParams} onChange={(e) => setStripAllParams(e.target.checked)} />
          <span>Strip ALL query parameters (not just tracking/UTM)</span>
        </label>
        <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Removed: {removedCount}</span>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Dirty URL(s) (one per line)</FieldLabel>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Cleaned URL(s)</FieldLabel>
            <CopyButton text={cleaned} />
          </div>
          <textarea readOnly value={cleaned} rows={6} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
    </div>
  );
}

/* 3. Query String Builder & Parser */
export function QueryStringTool({ initialText, onStatusChange, defaultMode = 'builder' }: ToolProps & { defaultMode?: 'builder' | 'parser' }) {
  const [baseUrl, setBaseUrl] = useState('https://api.example.com/v1/items');
  const [rawQuery, setRawQuery] = useState(initialText || '?page=1&limit=25&tag=dev&tag=tools');
  const [pairs, setPairs] = useState<{ k: string; v: string }[]>([
    { k: 'page', v: '1' },
    { k: 'limit', v: '25' },
    { k: 'tag', v: 'dev' },
  ]);

  const builtQuery = useMemo(() => {
    const sp = new URLSearchParams();
    pairs.forEach((p) => { if (p.k.trim()) sp.append(p.k.trim(), p.v); });
    const qs = sp.toString();
    return qs ? `${baseUrl.replace(/\?.*$/, '')}?${qs}` : baseUrl.replace(/\?.*$/, '');
  }, [baseUrl, pairs]);

  const parsedEntries = useMemo(() => {
    const q = rawQuery.trim().includes('?') ? rawQuery.trim().split('?')[1] : rawQuery.trim().replace(/^\?/, '');
    return Array.from(new URLSearchParams(q).entries());
  }, [rawQuery]);

  useEffect(() => {
    onStatusChange?.(defaultMode === 'builder' ? `${pairs.length} parameter(s)` : `Parsed ${parsedEntries.length} parameter(s)`);
  }, [defaultMode, pairs.length, parsedEntries.length, onStatusChange]);

  return (
    <div className="space-y-4">
      {defaultMode === 'parser' ? (
        <>
          <PanelCard>
            <FieldLabel>Query String or Full URL</FieldLabel>
            <input value={rawQuery} onChange={(e) => setRawQuery(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </PanelCard>
          <PanelCard>
            <div className="flex items-center justify-between mb-2">
              <FieldLabel>Parsed Parameters ({parsedEntries.length})</FieldLabel>
              <CopyButton text={JSON.stringify(Object.fromEntries(parsedEntries), null, 2)} label="Copy JSON" />
            </div>
            <div className="space-y-1.5 font-mono-code text-[12px]">
              {parsedEntries.map(([k, v], i) => (
                <div key={i} className="flex justify-between p-2 rounded" style={{ backgroundColor: 'var(--bg-raised)' }}>
                  <span className="font-semibold">{k}</span>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </PanelCard>
        </>
      ) : (
        <>
          <PanelCard>
            <FieldLabel>Base URL</FieldLabel>
            <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px] mb-3" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
            <div className="space-y-2">
              {pairs.map((p, i) => (
                <div key={i} className="flex gap-2">
                  <input value={p.k} onChange={(e) => setPairs((prev) => prev.map((x, idx) => idx === i ? { ...x, k: e.target.value } : x))} placeholder="key" className="flex-1 h-8 rounded border px-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
                  <input value={p.v} onChange={(e) => setPairs((prev) => prev.map((x, idx) => idx === i ? { ...x, v: e.target.value } : x))} placeholder="value" className="flex-1 h-8 rounded border px-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
                  <button type="button" onClick={() => setPairs((prev) => prev.filter((_, idx) => idx !== i))} className="px-2 rounded border cursor-pointer" style={{ borderColor: 'var(--border-hairline)' }}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setPairs((prev) => [...prev, { k: '', v: '' }])} className="mt-2 inline-flex items-center gap-1 text-[12px] px-2.5 py-1 rounded border cursor-pointer" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <Plus size={13} /> Add Parameter
            </button>
          </PanelCard>
          <PanelCard>
            <div className="flex items-center justify-between mb-1"><FieldLabel>Built URL</FieldLabel><CopyButton text={builtQuery} /></div>
            <div className="font-mono-code text-[12px] break-all p-2.5 rounded" style={{ backgroundColor: 'var(--bg-raised)' }}>{builtQuery}</div>
          </PanelCard>
        </>
      )}
    </div>
  );
}

/* 4. HTTP Client */
export function HttpClientTool({ initialText, onStatusChange }: ToolProps) {
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>('GET');
  const [url, setUrl] = useState(initialText || 'https://jsonplaceholder.typicode.com/todos/1');
  const [headersRaw, setHeadersRaw] = useState('{\n  "Accept": "application/json",\n  "Content-Type": "application/json"\n}');
  const [body, setBody] = useState('{\n  "title": "Adyber test",\n  "completed": false\n}');
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<{ status: number; timeMs: number; headers: string; body: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const sendRequest = async () => {
    setLoading(true);
    setErr(null);
    const t0 = performance.now();
    try {
      const hdrs = headersRaw.trim() ? JSON.parse(headersRaw) : {};
      const r = await fetch(url, {
        method,
        headers: hdrs,
        body: method !== 'GET' && method !== 'DELETE' ? body : undefined,
      });
      const text = await r.text();
      let formatted = text;
      try { formatted = JSON.stringify(JSON.parse(text), null, 2); } catch { /* plain text */ }
      const resHeaders = Array.from(r.headers.entries()).map(([k, v]) => `${k}: ${v}`).join('\n');
      const timeMs = Math.round(performance.now() - t0);
      setRes({ status: r.status, timeMs, headers: resHeaders, body: formatted });
      onStatusChange?.(`${r.status} (${timeMs} ms)`);
    } catch (e) {
      setErr(e instanceof Error ? `${e.message} (Note: browser CORS policies may block cross-origin requests without Access-Control-Allow-Origin)` : 'Request failed');
      onStatusChange?.('Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap gap-2">
        <select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="h-9 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <input value={url} onChange={(e) => setUrl(e.target.value)} className="flex-1 min-w-[220px] h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        <button type="button" onClick={sendRequest} disabled={loading} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <Send size={14} /> {loading ? 'Sending…' : 'Send'}
        </button>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Headers (JSON)</FieldLabel>
          <textarea value={headersRaw} onChange={(e) => setHeadersRaw(e.target.value)} rows={5} className="w-full rounded-lg border p-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <FieldLabel>Request Body</FieldLabel>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} className="w-full rounded-lg border p-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
      {err && <PanelCard><div className="text-[12px]" style={{ color: 'var(--negative)' }}>{err}</div></PanelCard>}
      {res && (
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Response — HTTP {res.status} ({res.timeMs} ms)</FieldLabel>
            <CopyButton text={res.body} />
          </div>
          <textarea readOnly value={res.body} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      )}
    </div>
  );
}

/* 5. cURL Converter */
export function CurlConverterTool({ initialText, onStatusChange }: ToolProps) {
  const [curl, setCurl] = useState(
    initialText || `curl -X POST https://api.example.com/v1/users \\\n  -H "Authorization: Bearer token123" \\\n  -H "Content-Type: application/json" \\\n  -d '{"name":"Ada","role":"admin"}'`
  );
  const [target, setTarget] = useState<'fetch' | 'axios' | 'httpie' | 'python'>('fetch');

  const code = useMemo(() => {
    const flat = curl.replace(/\\\r?\n/g, ' ').trim();
    const urlMatch = flat.match(/https?:\/\/[^\s'"]+/);
    const url = urlMatch ? urlMatch[0] : 'https://api.example.com';
    const methodMatch = flat.match(/(?:-X|--request)\s+['"]?([A-Z]+)['"]?/i);
    const dataMatch = flat.match(/(?:-d|--data|--data-raw)\s+(['"])([\s\S]*?)\1/);
    const method = (methodMatch ? methodMatch[1] : dataMatch ? 'POST' : 'GET').toUpperCase();
    const headers: Record<string, string> = {};
    const hRegex = /(?:-H|--header)\s+(['"])(.*?)\1/g;
    let m: RegExpExecArray | null;
    while ((m = hRegex.exec(flat)) !== null) {
      const idx = m[2].indexOf(':');
      if (idx > 0) headers[m[2].slice(0, idx).trim()] = m[2].slice(idx + 1).trim();
    }
    const body = dataMatch ? dataMatch[2] : '';

    if (target === 'fetch') {
      return `const res = await fetch(${JSON.stringify(url)}, {\n  method: ${JSON.stringify(method)},\n  headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, '\n  ')}${body ? `,\n  body: ${JSON.stringify(body)}` : ''}\n});\nconst data = await res.json();`;
    }
    if (target === 'axios') {
      return `const { data } = await axios({\n  method: ${JSON.stringify(method.toLowerCase())},\n  url: ${JSON.stringify(url)},\n  headers: ${JSON.stringify(headers, null, 2).replace(/\n/g, '\n  ')}${body ? `,\n  data: ${body}` : ''}\n});`;
    }
    if (target === 'httpie') {
      const hStr = Object.entries(headers).map(([k, v]) => `  "${k}:${v}"`).join(' \\\n');
      return `http ${method} ${url}${hStr ? ` \\\n${hStr}` : ''}${body ? ` \\\n  <<< '${body}'` : ''}`;
    }
    return `import requests\n\nres = requests.${method.toLowerCase()}(\n    ${JSON.stringify(url)},\n    headers=${JSON.stringify(headers)}${body ? `,\n    data=${JSON.stringify(body)}` : ''}\n)\nprint(res.json())`;
  }, [curl, target]);

  useEffect(() => {
    onStatusChange?.(`Converted cURL to ${target}`);
  }, [target, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex gap-2">
        {(['fetch', 'axios', 'httpie', 'python'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTarget(t)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer" style={{ backgroundColor: target === t ? 'var(--accent)' : 'var(--bg-raised)', color: target === t ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
            {t}
          </button>
        ))}
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>cURL Command</FieldLabel>
          <textarea value={curl} onChange={(e) => setCurl(e.target.value)} rows={10} spellCheck={false} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2"><FieldLabel>Generated {target}</FieldLabel><CopyButton text={code} /></div>
          <textarea readOnly value={code} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
    </div>
  );
}

/* 6. Request Snippet Generators (cURL / Fetch / Axios / HTTPie) */
export function RequestGeneratorTool({
  onStatusChange,
  defaultTarget = 'curl',
}: ToolProps & { defaultTarget?: 'curl' | 'fetch' | 'axios' | 'httpie' }) {
  const [target, setTarget] = useState<'curl' | 'fetch' | 'axios' | 'httpie'>(defaultTarget);
  const [method, setMethod] = useState('POST');
  const [url, setUrl] = useState('https://api.example.com/v1/items');
  const [headers, setHeaders] = useState('Authorization: Bearer YOUR_TOKEN\nContent-Type: application/json');
  const [body, setBody] = useState('{"name":"Widget","price":29.99}');

  const snippet = useMemo(() => {
    const hdrObj: Record<string, string> = {};
    headers.split('\n').forEach((line) => {
      const idx = line.indexOf(':');
      if (idx > 0) hdrObj[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    });
    const hasBody = method !== 'GET' && method !== 'DELETE' && body.trim().length > 0;
    if (target === 'curl') {
      const h = Object.entries(hdrObj).map(([k, v]) => `  -H "${k}: ${v}"`).join(' \\\n');
      return `curl -X ${method} "${url}"${h ? ` \\\n${h}` : ''}${hasBody ? ` \\\n  -d '${body}'` : ''}`;
    }
    if (target === 'fetch') {
      return `const response = await fetch("${url}", {\n  method: "${method}",\n  headers: ${JSON.stringify(hdrObj, null, 2).replace(/\n/g, '\n  ')}${hasBody ? `,\n  body: ${JSON.stringify(body)}` : ''}\n});\nconst data = await response.json();`;
    }
    if (target === 'axios') {
      return `import axios from 'axios';\n\nconst { data } = await axios({\n  method: '${method.toLowerCase()}',\n  url: '${url}',\n  headers: ${JSON.stringify(hdrObj, null, 2).replace(/\n/g, '\n  ')}${hasBody ? `,\n  data: ${body}` : ''}\n});`;
    }
    const h = Object.entries(hdrObj).map(([k, v]) => `  "${k}:${v}"`).join(' \\\n');
    return `http ${method} "${url}"${h ? ` \\\n${h}` : ''}${hasBody ? ` \\\n  <<< '${body}'` : ''}`;
  }, [target, method, url, headers, body]);

  useEffect(() => {
    onStatusChange?.(`Generated ${target} snippet`);
  }, [target, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap gap-2">
        {(['curl', 'fetch', 'axios', 'httpie'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTarget(t)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border uppercase cursor-pointer" style={{ backgroundColor: target === t ? 'var(--accent)' : 'var(--bg-raised)', color: target === t ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
            {t}
          </button>
        ))}
      </PanelCard>
      <PanelCard className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <FieldLabel>Method</FieldLabel>
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="sm:col-span-3">
          <FieldLabel>Endpoint URL</FieldLabel>
          <input value={url} onChange={(e) => setUrl(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
      </PanelCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <FieldLabel>Headers (Key: Value per line)</FieldLabel>
          <textarea value={headers} onChange={(e) => setHeaders(e.target.value)} rows={4} className="w-full rounded-lg border p-2.5 font-mono-code text-[12px] mb-3" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          <FieldLabel>Body</FieldLabel>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="w-full rounded-lg border p-2.5 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
        <PanelCard>
          <div className="flex items-center justify-between mb-2"><FieldLabel>Generated Code</FieldLabel><CopyButton text={snippet} /></div>
          <textarea readOnly value={snippet} rows={10} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </PanelCard>
      </div>
    </div>
  );
}

/* 7. HTTP Status / HTTP Headers / MIME Lookup Reference */
const HTTP_STATUSES = [
  ['200', 'OK', 'Request succeeded'],
  ['201', 'Created', 'Resource created'],
  ['204', 'No Content', 'Success with empty body'],
  ['301', 'Moved Permanently', 'Permanent redirect'],
  ['302', 'Found', 'Temporary redirect'],
  ['304', 'Not Modified', 'Cached version is still valid'],
  ['400', 'Bad Request', 'Malformed syntax or invalid parameters'],
  ['401', 'Unauthorized', 'Authentication required or failed'],
  ['403', 'Forbidden', 'Authenticated but lacking permission'],
  ['404', 'Not Found', 'Resource does not exist'],
  ['409', 'Conflict', 'State conflict (e.g. duplicate key)'],
  ['422', 'Unprocessable Content', 'Semantic validation error'],
  ['429', 'Too Many Requests', 'Rate limit exceeded'],
  ['500', 'Internal Server Error', 'Unexpected server failure'],
  ['502', 'Bad Gateway', 'Invalid upstream response'],
  ['503', 'Service Unavailable', 'Overloaded or under maintenance'],
  ['504', 'Gateway Timeout', 'Upstream timed out'],
];

const HTTP_HEADERS = [
  ['Authorization', 'Request', 'Credentials for authentication (e.g. Bearer <token>)'],
  ['Content-Type', 'Both', 'Media type of the resource (e.g. application/json)'],
  ['Accept', 'Request', 'Media types the client is able to understand'],
  ['Cache-Control', 'Both', 'Caching directives (max-age, no-store, public)'],
  ['Access-Control-Allow-Origin', 'Response', 'CORS allowed origins'],
  ['Content-Security-Policy', 'Response', 'Restricts allowed script/style/media sources'],
  ['Strict-Transport-Security', 'Response', 'Enforces HTTPS (HSTS)'],
  ['ETag', 'Response', 'Identifier for specific version of a resource'],
  ['Location', 'Response', 'URL to redirect a page to (3xx) or created resource (201)'],
  ['Set-Cookie', 'Response', 'Send cookie from server to user agent'],
  ['User-Agent', 'Request', 'Application/OS/vendor of requesting user agent'],
  ['X-Request-Id', 'Both', 'Correlation ID for distributed tracing'],
];

const MIME_TYPES = [
  ['.json', 'application/json', 'JSON data'],
  ['.csv', 'text/csv', 'Comma-separated values'],
  ['.html', 'text/html', 'HTML document'],
  ['.css', 'text/css', 'Cascading Style Sheets'],
  ['.js', 'application/javascript', 'JavaScript'],
  ['.ts', 'application/typescript', 'TypeScript'],
  ['.xml', 'application/xml', 'XML document'],
  ['.svg', 'image/svg+xml', 'Scalable Vector Graphics'],
  ['.png', 'image/png', 'Portable Network Graphics'],
  ['.jpg', 'image/jpeg', 'JPEG image'],
  ['.webp', 'image/webp', 'WebP image'],
  ['.pdf', 'application/pdf', 'PDF document'],
  ['.zip', 'application/zip', 'ZIP archive'],
  ['.mp3', 'audio/mpeg', 'MP3 audio'],
  ['.mp4', 'video/mp4', 'MP4 video'],
  ['.woff2', 'font/woff2', 'Web Open Font Format 2'],
  ['.wasm', 'application/wasm', 'WebAssembly binary'],
];

export function HttpReferenceTool({
  onStatusChange,
  kind = 'status',
}: ToolProps & { kind?: 'status' | 'headers' | 'mime' }) {
  const [query, setQuery] = useState('');
  const rows = kind === 'status' ? HTTP_STATUSES : kind === 'headers' ? HTTP_HEADERS : MIME_TYPES;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => !q || r.some((c) => c.toLowerCase().includes(q)));
  }, [rows, query]);

  useEffect(() => {
    onStatusChange?.(`${filtered.length} entries`);
  }, [filtered.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${kind === 'status' ? 'status code or reason' : kind === 'headers' ? 'header name' : 'extension or MIME type'}…`} className="w-full h-9 rounded-lg border px-3 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      <div className="space-y-2">
        {filtered.map(([col1, col2, col3]) => (
          <PanelCard key={col1 + col2} padding="p-3" className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-code text-[13px] font-semibold">{col1}</span>
              <span className="font-mono-code text-[12px]" style={{ color: 'var(--accent)' }}>{col2}</span>
              <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>{col3}</span>
            </div>
            <CopyButton text={kind === 'mime' ? col2 : col1} />
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
