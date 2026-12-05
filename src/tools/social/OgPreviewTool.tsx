import { useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function OgPreviewTool(_props: ToolProps) {
  const [title, setTitle] = useState('Adyber Tools — Local-First Browser Utilities');
  const [description, setDescription] = useState('Fast, private, client-side tools for files, media, security, and everyday workflows.');
  const [url, setUrl] = useState('https://adyber.tools');
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80');
  const [siteName, setSiteName] = useState('Adyber Tools');
  const [twitterCard, setTwitterCard] = useState<'summary_large_image' | 'summary'>('summary_large_image');

  const metaTags = useMemo(() => {
    const lines = [
      `<title>${escapeHtml(title)}</title>`,
      `<meta name="description" content="${escapeHtml(description)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:url" content="${escapeHtml(url)}" />`,
      `<meta property="og:title" content="${escapeHtml(title)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      imageUrl ? `<meta property="og:image" content="${escapeHtml(imageUrl)}" />` : '',
      siteName ? `<meta property="og:site_name" content="${escapeHtml(siteName)}" />` : '',
      `<meta name="twitter:card" content="${twitterCard}" />`,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
      imageUrl ? `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />` : '',
    ];
    return lines.filter(Boolean).join('\n');
  }, [title, description, url, imageUrl, siteName, twitterCard]);

  const domain = useMemo(() => {
    try {
      return new URL(url).hostname;
    } catch {
      return url || 'example.com';
    }
  }, [url]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        <div>
          <FieldLabel>Page Title ({title.length}/60)</FieldLabel>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div>
          <FieldLabel>Description ({description.length}/160)</FieldLabel>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-2.5 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel>Canonical URL</FieldLabel>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Site Name</FieldLabel>
            <input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel>OG Image URL</FieldLabel>
            <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>X / Twitter Card</FieldLabel>
            <select value={twitterCard} onChange={(e) => setTwitterCard(e.target.value as 'summary_large_image' | 'summary')} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value="summary_large_image">summary_large_image</option>
              <option value="summary">summary</option>
            </select>
          </div>
        </div>
      </PanelCard>

      <div className="space-y-4">
        <PanelCard className="space-y-3">
          <div className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Social Card Preview (X / LinkedIn)
          </div>
          <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            {imageUrl && (
              <div className="aspect-[1.91/1] w-full overflow-hidden bg-black/10">
                <img src={imageUrl} alt="OG preview" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="p-3 space-y-1">
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>{domain}</div>
              <div className="text-[14px] font-semibold line-clamp-1">{title || 'Untitled Page'}</div>
              <div className="text-[12px] line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{description}</div>
            </div>
          </div>
        </PanelCard>

        <PanelCard className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold">HTML Meta Tags</span>
            <CopyButton text={metaTags} label="Copy HTML" />
          </div>
          <pre
            className="p-3 rounded-lg border font-mono-code text-[11px] overflow-x-auto leading-relaxed"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            {metaTags}
          </pre>
        </PanelCard>
      </div>
    </div>
  );
}
