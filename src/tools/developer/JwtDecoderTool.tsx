import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

// Sample HS256 JWT (non-secret demo payload)
const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfNDJhYmMiLCJuYW1lIjoiQWRhIExvdmVsYWNlIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjE5MDAwMDAwMDB9.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

function decodeBase64Url(str: string): string {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(str.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function JwtDecoderTool({ initialText, onStatusChange }: ToolProps) {
  const [token, setToken] = useState(initialText || SAMPLE_JWT);

  useEffect(() => {
    if (initialText) setToken(initialText.trim());
  }, [initialText]);

  const decoded = useMemo(() => {
    const trimmed = token.trim();
    if (!trimmed) return { ok: false as const, error: 'Paste a JWT token' };
    const parts = trimmed.split('.');
    if (parts.length !== 3) {
      return { ok: false as const, error: `Expected 3 dot-separated segments, found ${parts.length}` };
    }
    try {
      const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
      const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
      const signature = parts[2];
      return { ok: true as const, header, payload, signature };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Failed to decode Base64URL JSON' };
    }
  }, [token]);

  const claimsInfo = useMemo(() => {
    if (!decoded.ok) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    const exp = typeof decoded.payload.exp === 'number' ? decoded.payload.exp : null;
    const iat = typeof decoded.payload.iat === 'number' ? decoded.payload.iat : null;
    const nbf = typeof decoded.payload.nbf === 'number' ? decoded.payload.nbf : null;
    const isExpired = exp !== null ? exp < nowSec : null;
    return { exp, iat, nbf, isExpired };
  }, [decoded]);

  useEffect(() => {
    if (!decoded.ok) {
      onStatusChange?.('Invalid JWT');
    } else if (claimsInfo?.isExpired === true) {
      onStatusChange?.('JWT decoded (Expired)');
    } else if (claimsInfo?.isExpired === false) {
      onStatusChange?.('JWT decoded (Valid time window)');
    } else {
      onStatusChange?.('JWT decoded');
    }
  }, [decoded.ok, claimsInfo, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-2">
        <div className="flex items-center justify-between">
          <FieldLabel>Encoded JWT</FieldLabel>
          <button
            type="button"
            onClick={() => setToken(SAMPLE_JWT)}
            className="text-[12px] font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--accent)' }}
          >
            Load Sample
          </button>
        </div>
        <textarea
          value={token}
          onChange={(e) => setToken(e.target.value)}
          spellCheck={false}
          placeholder="eyJhbGciOi..."
          className="w-full h-28 p-3 rounded-lg border font-mono-code text-[12px] break-all resize-y focus:outline-none"
          style={{
            backgroundColor: 'var(--bg-raised)',
            borderColor: decoded.ok ? 'var(--border-hairline)' : 'var(--negative)',
            color: 'var(--text-primary)',
          }}
        />
        {!decoded.ok && (
          <div className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--negative)' }}>
            <AlertCircle size={14} /> {decoded.error}
          </div>
        )}
      </PanelCard>

      {decoded.ok && (
        <>
          {claimsInfo && (claimsInfo.exp !== null || claimsInfo.iat !== null || claimsInfo.nbf !== null) && (
            <PanelCard className="flex flex-wrap items-center gap-4">
              {claimsInfo.exp !== null && (
                <div className="flex items-center gap-2 text-[12px]">
                  {claimsInfo.isExpired ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--negative-soft)', color: 'var(--negative)' }}>
                      <AlertCircle size={13} /> Expired
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--positive-soft)', color: 'var(--positive)' }}>
                      <CheckCircle2 size={13} /> Not Expired
                    </span>
                  )}
                  <span style={{ color: 'var(--text-secondary)' }}>
                    <strong>exp:</strong> {new Date(claimsInfo.exp * 1000).toLocaleString()}
                  </span>
                </div>
              )}
              {claimsInfo.iat !== null && (
                <div className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  <Clock size={13} />
                  <span>
                    <strong>iat:</strong> {new Date(claimsInfo.iat * 1000).toLocaleString()}
                  </span>
                </div>
              )}
              {claimsInfo.nbf !== null && (
                <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  <strong>nbf:</strong> {new Date(claimsInfo.nbf * 1000).toLocaleString()}
                </div>
              )}
            </PanelCard>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <PanelCard className="space-y-2">
              <div className="flex items-center justify-between">
                <FieldLabel>Header (Algorithm & Type)</FieldLabel>
                <CopyButton text={JSON.stringify(decoded.header, null, 2)} />
              </div>
              <pre
                className="p-3 rounded-lg border font-mono-code text-[12px] overflow-auto max-h-64"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                {JSON.stringify(decoded.header, null, 2)}
              </pre>
            </PanelCard>

            <PanelCard className="space-y-2">
              <div className="flex items-center justify-between">
                <FieldLabel>Payload (Claims)</FieldLabel>
                <CopyButton text={JSON.stringify(decoded.payload, null, 2)} />
              </div>
              <pre
                className="p-3 rounded-lg border font-mono-code text-[12px] overflow-auto max-h-64"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                {JSON.stringify(decoded.payload, null, 2)}
              </pre>
            </PanelCard>
          </div>

          <PanelCard className="space-y-2">
            <div className="flex items-center justify-between">
              <FieldLabel>Signature (Base64URL)</FieldLabel>
              <CopyButton text={decoded.signature} />
            </div>
            <div
              className="p-3 rounded-lg border font-mono-code text-[12px] break-all"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              {decoded.signature}
            </div>
          </PanelCard>
        </>
      )}
    </div>
  );
}
