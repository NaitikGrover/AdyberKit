import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, ShieldCheck, Star } from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { useApp } from '../context/AppContext';
import { getRelatedTools, getToolBySlug } from '../tools/registry';

export function ToolPage({ slug }: { slug: string }) {
  const {
    navigate,
    openTool,
    pendingFile,
    pendingText,
    clearPendingPayload,
    isFavorite,
    toggleFavorite,
  } = useApp();

  const tool = getToolBySlug(slug);
  const [status, setStatus] = useState('Ready');
  const [relatedOpen, setRelatedOpen] = useState(false);
  const relatedRef = useRef<HTMLDivElement>(null);

  // Capture initial payload for this slug mount so clearing context doesn't wipe it mid-render
  const [initialPayload, setInitialPayload] = useState<{
    slug: string;
    file: File | null;
    text: string | null;
  }>(() => ({
    slug,
    file: pendingFile,
    text: pendingText,
  }));

  useEffect(() => {
    setStatus('Ready');
    setRelatedOpen(false);
    setInitialPayload({
      slug,
      file: pendingFile,
      text: pendingText,
    });
    if (pendingFile || pendingText) {
      clearPendingPayload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (!relatedOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (relatedRef.current && !relatedRef.current.contains(e.target as Node)) {
        setRelatedOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [relatedOpen]);

  if (!tool) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-16 text-center space-y-4">
        <h1 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          Tool not found
        </h1>
        <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          The tool &ldquo;{slug}&rdquo; is not registered yet.
        </p>
        <button
          type="button"
          onClick={() => navigate({ type: 'home' })}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
          <span>Back to Home</span>
        </button>
      </div>
    );
  }

  const category = CATEGORY_MAP[tool.category];
  const related = getRelatedTools(tool, 6);
  const fav = isFavorite(tool.slug);
  const ToolComponent = tool.component;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 flex flex-col gap-5 min-h-[calc(100vh-56px)]">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
            <button
              type="button"
              onClick={() => navigate({ type: 'home' })}
              className="hover:underline cursor-pointer"
            >
              Home
            </button>
            <ChevronRight size={12} strokeWidth={1.5} />
            <button
              type="button"
              onClick={() => navigate({ type: 'category', categoryId: tool.category })}
              className="hover:underline cursor-pointer"
            >
              {category ? category.name : tool.category}
            </button>
          </div>
          <h1
            className="text-xl font-bold tracking-tight truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {tool.name}
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            {tool.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Favorite toggle */}
          <button
            type="button"
            onClick={() => toggleFavorite(tool.slug)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: fav ? 'var(--warning)' : 'var(--text-primary)',
            }}
          >
            <Star size={14} strokeWidth={1.5} fill={fav ? 'currentColor' : 'none'} />
            <span>{fav ? 'Favorited' : 'Favorite'}</span>
          </button>

          {/* Related tools popover */}
          {related.length > 0 && (
            <div className="relative" ref={relatedRef}>
              <button
                type="button"
                onClick={() => setRelatedOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>Related tools</span>
                <ChevronDown size={14} strokeWidth={1.5} />
              </button>

              {relatedOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 rounded-xl border p-1.5 z-30"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    boxShadow: 'var(--shadow-popover)',
                  }}
                >
                  {related.map((rel) => (
                    <button
                      key={rel.slug}
                      type="button"
                      onClick={() => {
                        setRelatedOpen(false);
                        openTool(rel.slug);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                    >
                      <div
                        className="text-[13px] font-medium truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {rel.name}
                      </div>
                      <div
                        className="text-[11px] truncate"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {rel.description}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Local badge */}
          <span
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium"
            style={{
              backgroundColor: 'var(--positive-soft)',
              color: 'var(--positive)',
            }}
          >
            <ShieldCheck size={14} strokeWidth={1.5} />
            <span>Local</span>
          </span>
        </div>
      </div>

      {/* Main Interactive Workspace */}
      <div className="flex-1">
        <ToolComponent
          key={tool.slug}
          initialFile={initialPayload.slug === tool.slug ? initialPayload.file : null}
          initialText={initialPayload.slug === tool.slug ? initialPayload.text : null}
          onStatusChange={setStatus}
        />
      </div>

      {/* Status Footer */}
      <footer
        className="pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[12px]"
        style={{
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: 'var(--positive)' }}
          />
          <span className="tabular-nums">{status}</span>
        </div>
        <span>Runs in this browser · nothing uploaded</span>
      </footer>
    </div>
  );
}
