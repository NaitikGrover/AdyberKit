import { useMemo, useState } from 'react';
import { ArrowUpDown, Search, X } from 'lucide-react';
import type { CategoryId, InputKind } from '../types/tool';
import { CATEGORY_MAP } from '../data/categories';
import { getToolsByCategory } from '../tools/registry';
import { CategoryIcon } from '../components/shell/CategoryIcon';
import { ToolCard } from '../components/shell/ToolCard';

export function CategoryPage({ categoryId }: { categoryId: CategoryId }) {
  const category = CATEGORY_MAP[categoryId];
  const allCategoryTools = useMemo(
    () => getToolsByCategory(categoryId),
    [categoryId]
  );

  const [query, setQuery] = useState('');
  const [selectedKind, setSelectedKind] = useState<InputKind | 'All'>('All');
  const [sortBy, setSortBy] = useState<'recommended' | 'az'>('recommended');

  const availableKinds = useMemo(() => {
    const set = new Set<InputKind>();
    for (const tool of allCategoryTools) {
      for (const k of tool.inputKinds ?? []) {
        set.add(k);
      }
    }
    return Array.from(set);
  }, [allCategoryTools]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = allCategoryTools.filter((tool) => {
      if (selectedKind !== 'All' && !(tool.inputKinds ?? []).includes(selectedKind)) {
        return false;
      }
      if (!q) return true;
      const hay = [
        tool.name,
        tool.description,
        tool.slug,
        ...(tool.keywords ?? []),
        ...(tool.inputKinds ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (sortBy === 'az') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [allCategoryTools, query, selectedKind, sortBy]);

  if (!category) {
    return (
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-12 text-center">
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
          Category not found.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-6">
      {/* Category Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <CategoryIcon name={category.iconName} size={18} strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1
                className="text-xl font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {category.index} · {category.name}
              </h1>
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  color: 'var(--text-secondary)',
                }}
              >
                {allCategoryTools.length}
              </span>
            </div>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              {category.description}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="relative flex items-center h-9 px-3 rounded-lg border w-full sm:w-64"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <Search size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} className="shrink-0 mr-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Filter ${category.name.toLowerCase()} tools...`}
              className="w-full bg-transparent text-[13px] outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Clear filter"
              >
                <X size={13} strokeWidth={1.5} />
              </button>
            )}
          </div>

          {availableKinds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium mr-0.5" style={{ color: 'var(--text-muted)' }}>
                Works with:
              </span>
              {(['All', ...availableKinds] as const).map((kind) => {
                const active = selectedKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setSelectedKind(kind)}
                    className="h-7 px-2.5 rounded-md text-[12px] font-medium border cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                            color: 'var(--accent-text)',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {kind}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-1.5 shrink-0">
          <ArrowUpDown size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recommended' | 'az')}
            className="h-8 px-2.5 rounded-lg border text-[12px] font-medium outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
            aria-label="Sort tools"
          >
            <option value="recommended">Recommended</option>
            <option value="az">A–Z</option>
          </select>
        </div>
      </div>

      {/* 3-Column Tool Cards */}
      {filteredTools.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <p className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
            No tools match your filter
          </p>
          <p className="text-[12px] mt-1" style={{ color: 'var(--text-muted)' }}>
            Try clearing the search or selecting &ldquo;All&rdquo; formats.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
