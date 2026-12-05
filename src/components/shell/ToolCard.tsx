import { Star } from 'lucide-react';
import type { ToolDefinition } from '../../types/tool';
import { CATEGORY_ICON_BADGE, CATEGORY_MAP } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { CategoryIcon } from './CategoryIcon';

export function ToolCard({
  tool,
  showCategory = false,
}: {
  tool: ToolDefinition;
  showCategory?: boolean;
}) {
  const { openTool, isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite(tool.slug);
  const cat = CATEGORY_MAP[tool.category];

  return (
    <div
      onClick={() => openTool(tool.slug)}
      className="group brutal-card rounded-md p-3.5 flex flex-col justify-between gap-2.5 cursor-pointer"
      style={{
        backgroundColor: 'var(--bg-card)',
      }}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-7 h-7 border-[1.5px] flex items-center justify-center shrink-0"
              style={{
                backgroundColor: CATEGORY_ICON_BADGE[tool.category].bg,
                borderColor: '#141414',
                color: CATEGORY_ICON_BADGE[tool.category].fg,
              }}
            >
              <CategoryIcon
                name={cat?.iconName ?? 'Wrench'}
                size={14}
                strokeWidth={2}
              />
            </span>
            <h3
              className="text-[13.5px] font-semibold truncate group-hover:text-[var(--accent)] transition-colors"
              style={{ color: 'var(--text-primary)' }}
            >
              {tool.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(tool.slug);
            }}
            className="p-1 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer shrink-0 transition-colors"
            style={{
              color: fav ? 'var(--warning)' : 'var(--text-muted)',
            }}
            title={fav ? 'Remove from favorites' : 'Pin to favorites'}
            aria-label={fav ? 'Remove from favorites' : 'Pin to favorites'}
          >
            <Star
              size={14}
              strokeWidth={1.5}
              fill={fav ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        <p
          className="text-[12px] leading-relaxed line-clamp-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          {tool.description}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          {showCategory && cat && (
            <span
              className="px-1.5 py-0.5 rounded text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--bg-raised)',
                color: 'var(--text-secondary)',
              }}
            >
              {cat.name}
            </span>
          )}
          {(tool.inputKinds ?? []).slice(0, 2).map((kind) => (
            <span
              key={kind}
              className="px-1.5 py-0.5 rounded text-[11px]"
              style={{
                backgroundColor: 'var(--bg-raised)',
                color: 'var(--text-muted)',
              }}
            >
              {kind}
            </span>
          ))}
        </div>
        <span
          className="text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          style={{ color: 'var(--accent)' }}
        >
          Open
        </span>
      </div>
    </div>
  );
}
