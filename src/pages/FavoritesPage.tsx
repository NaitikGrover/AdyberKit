import { Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getToolBySlug } from '../tools/registry';
import { ToolCard } from '../components/shell/ToolCard';

export function FavoritesPage() {
  const { favorites, navigate } = useApp();

  const resolvedFavorites = favorites
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div>
        <h1
          className="text-xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Favorites
        </h1>
        <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
          Your pinned tools for quick access.
        </p>
      </div>

      {resolvedFavorites.length === 0 ? (
        <div
          className="rounded-xl border p-12 text-center space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="w-10 h-10 rounded-lg border mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            <Star size={18} strokeWidth={1.5} />
          </div>
          <p className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
            No favorite tools yet
          </p>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            Click the star icon on any tool card or tool header to pin it here.
          </p>
          <button
            type="button"
            onClick={() => navigate({ type: 'home' })}
            className="inline-flex items-center h-8 px-3.5 rounded-lg text-[12px] font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            Browse tools
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {resolvedFavorites.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} showCategory />
          ))}
        </div>
      )}
    </div>
  );
}
