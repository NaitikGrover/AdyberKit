import { useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTcxNjIzOTAyMiwiZXhwIjoxODkzNDU2MDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

function decodeBase64Url(segment: string): string {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(segment.length / 4) * 4, '=');
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function JwtInspectTool({ initialText }: ToolProps) {
  const [token, setToken] = useState(initialText || SAMPLE_JWT);

  const parsed = useMemo(() => {
    const parts = token.trim().split('.');
    if (parts.length !== 3) return { error: 'JWT must have 3 dot-separated parts (header.payload.signature).' };
    try {
      const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
      const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
      const exp = typeof payload.exp === 'number' ? payload.exp : null;
      const iat = typeof payload.iat === 'number' ? payload.iat : null;
      const expired = exp !== null ? Date.now() / 1000 > exp : null;
      return { header, payload, signature: parts[2], exp, iat, expired, error: null };
    } catch {
      return { error: 'Unable to decode JWT Base64URL JSON segments.' };
    }
  }, [token]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-2">
        <FieldLabel>JWT Token</FieldLabel>
        <textarea
          rows={3}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste a JWT (eyJ...)..."
          className="w-full p-3 rounded-lg border font-mono text-[12px]"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </PanelCard>

      {parsed.error ? (
        <PanelCard>
          <p className="text-[13px] text-[#ef4444]">{parsed.error}</p>
        </PanelCard>
      ) : (
        <>
          {typeof parsed.exp === 'number' && (
            <PanelCard className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {parsed.expired ? <ShieldAlert size={16} className="text-[#ef4444]" /> : <ShieldCheck size={16} className="text-[var(--positive)]" />}
                <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {parsed.expired ? 'Token Expired' : 'Token Not Expired'}
                </span>
              </div>
              <div className="text-[12px] font-mono" style={{ color: 'var(--text-secondary)' }}>
                {parsed.iat && `Issued: ${new Date(parsed.iat * 1000).toLocaleString()} · `}
                Expires: {new Date(parsed.exp * 1000).toLocaleString()}
              </div>
            </PanelCard>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PanelCard className="space-y-2">
              <div className="flex items-center justify-between">
                <FieldLabel>Header</FieldLabel>
                <CopyButton text={JSON.stringify(parsed.header, null, 2)} label="Copy" />
              </div>
              <pre className="p-3 rounded-lg border font-mono text-[12px] overflow-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                {JSON.stringify(parsed.header, null, 2)}
              </pre>
            </PanelCard>
            <PanelCard className="space-y-2">
              <div className="flex items-center justify-between">
                <FieldLabel>Payload</FieldLabel>
                <CopyButton text={JSON.stringify(parsed.payload, null, 2)} label="Copy" />
              </div>
              <pre className="p-3 rounded-lg border font-mono text-[12px] overflow-auto" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                {JSON.stringify(parsed.payload, null, 2)}
              </pre>
            </PanelCard>
          </div>
        </>
      )}
    </div>
  );
}
