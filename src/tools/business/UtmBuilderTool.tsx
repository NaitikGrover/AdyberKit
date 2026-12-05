import { useMemo, useState } from 'react';
import { Link2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

export function UtmBuilderTool({ initialText }: ToolProps) {
  const [baseUrl, setBaseUrl] = useState(initialText || 'https://adyber.tools/launch');
  const [source, setSource] = useState('newsletter');
  const [medium, setMedium] = useState('email');
  const [campaign, setCampaign] = useState('spring_release');
  const [term, setTerm] = useState('');
  const [content, setContent] = useState('');

  const builtUrl = useMemo(() => {
    const raw = baseUrl.trim();
    if (!raw) return '';
    try {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const url = new URL(normalized);
      if (source.trim()) url.searchParams.set('utm_source', source.trim());
      if (medium.trim()) url.searchParams.set('utm_medium', medium.trim());
      if (campaign.trim()) url.searchParams.set('utm_campaign', campaign.trim());
      if (term.trim()) url.searchParams.set('utm_term', term.trim());
      if (content.trim()) url.searchParams.set('utm_content', content.trim());
      return url.toString();
    } catch {
      return '';
    }
  }, [baseUrl, source, medium, campaign, term, content]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-4">
        <div>
          <FieldLabel>Destination URL</FieldLabel>
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://example.com/landing-page"
            className="w-full h-9 px-3 rounded-lg border text-[13px]"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <FieldLabel>utm_source (Required)</FieldLabel>
            <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="google, newsletter, x" className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>utm_medium (Required)</FieldLabel>
            <input type="text" value={medium} onChange={(e) => setMedium(e.target.value)} placeholder="cpc, email, social" className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>utm_campaign</FieldLabel>
            <input type="text" value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="product_launch" className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>utm_term (Optional)</FieldLabel>
            <input type="text" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="paid+keywords" className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>utm_content (Optional)</FieldLabel>
            <input type="text" value={content} onChange={(e) => setContent(e.target.value)} placeholder="hero_cta_button" className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
        </div>
      </PanelCard>

      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <Link2 size={15} style={{ color: 'var(--accent)' }} />
            <span>Generated Campaign URL</span>
          </div>
          <CopyButton text={builtUrl} label="Copy URL" />
        </div>
        <div
          className="p-3 rounded-lg border font-mono-code text-[12px] break-all"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: builtUrl ? 'var(--text-primary)' : 'var(--negative)' }}
        >
          {builtUrl || 'Enter a valid destination URL to build your UTM link.'}
        </div>
      </PanelCard>
    </div>
  );
}
