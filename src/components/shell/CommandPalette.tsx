import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, CornerDownLeft, Search, Wrench, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { getToolBySlug, searchTools } from '../../tools/registry';
import { CategoryIcon } from './CategoryIcon';

type PaletteItem =
  | { kind: 'tool'; slug: string; name: string; subtitle: string; badge?: string }
  | { kind: 'category'; categoryId: (typeof CATEGORIES)[number]['id']; name: string; subtitle: string; iconName: string };

export function CommandPalette() {
  const { searchOpen, setSearchOpen, recentTools, openTool, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [searchOpen]);

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const recentItems: PaletteItem[] = recentTools
        .slice(0, 5)
        .map((slug) => getToolBySlug(slug))
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
        .map((t) => ({
          kind: 'tool',
          slug: t.slug,
          name: t.name,
          subtitle: CATEGORY_MAP[t.category]?.name ?? t.category,
          badge: 'Recent',
        }));

      const categoryItems: PaletteItem[] = CATEGORIES.map((c) => ({
        kind: 'category',
        categoryId: c.id,
        name: c.name,
        subtitle: c.description,
        iconName: c.iconName,
      }));

      return [...recentItems, ...categoryItems];
    }

    const matchedCategories: PaletteItem[] = CATEGORIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    )
      .slice(0, 4)
      .map((c) => ({
        kind: 'category',
        categoryId: c.id,
        name: c.name,
        subtitle: `Category · ${c.description}`,
        iconName: c.iconName,
      }));

    const matchedTools: PaletteItem[] = searchTools(q)
      .slice(0, 14)
      .map((t) => ({
        kind: 'tool',
        slug: t.slug,
        name: t.name,
        subtitle: `${CATEGORY_MAP[t.category]?.name ?? t.category} — ${t.description}`,
      }));

    return [...matchedTools, ...matchedCategories];
  }, [query, recentTools]);

  useEffect(() => {
    if (selectedIndex >= items.length) {
      setSelectedIndex(Math.max(0, items.length - 1));
    }
  }, [items.length, selectedIndex]);

  const activateItem = (item: PaletteItem) => {
    setSearchOpen(false);
    if (item.kind === 'tool') {
      openTool(item.slug);
    } else {
      navigate({ type: 'category', categoryId: item.categoryId });
    }
  };

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSearchOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        activateItem(items[selectedIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)' }}
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-hairline)',
          boxShadow: 'var(--shadow-popover)',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Search tools"
      >
        {/* Input bar */}
        <div
          className="flex items-center gap-3 px-4 h-12 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <Search size={16} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search tools, formats, or categories..."
            className="flex-1 bg-transparent text-[14px] outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Clear search"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          )}
          <kbd
            className="px-1.5 py-0.5 rounded text-[10px] font-medium border"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            Esc
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[360px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-10 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No tools or categories match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-0.5">
              {items.map((item, idx) => {
                const active = idx === selectedIndex;
                return (
                  <button
                    key={item.kind === 'tool' ? `tool-${item.slug}` : `cat-${item.categoryId}`}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => activateItem(item)}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--border-hairline)',
                          color: active ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        {item.kind === 'category' ? (
                          <CategoryIcon name={item.iconName} size={15} strokeWidth={1.5} />
                        ) : item.badge === 'Recent' ? (
                          <Clock size={15} strokeWidth={1.5} />
                        ) : (
                          <Wrench size={15} strokeWidth={1.5} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div
                          className="text-[13px] font-medium truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.name}
                        </div>
                        <div
                          className="text-[12px] truncate"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.kind === 'tool' && item.badge && (
                        <span
                          className="text-[11px] px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: 'var(--bg-raised)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                      {active && (
                        <CornerDownLeft size={14} strokeWidth={1.5} style={{ color: 'var(--accent)' }} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[11px]"
          style={{
            backgroundColor: 'var(--bg-sidebar)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          <span>Up/Down to navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
