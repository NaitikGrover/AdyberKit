import {
  ChevronRight,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { CATEGORY_MAP } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { getToolBySlug } from '../../tools/registry';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const {
    route,
    navigate,
    setSearchOpen,
    resolvedTheme,
    updateSettings,
  } = useApp();

  const toggleTheme = () => {
    updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  };

  const renderBreadcrumb = () => {
    if (route.type === 'home') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Dashboard
        </span>
      );
    }
    if (route.type === 'recent') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Recent
        </span>
      );
    }
    if (route.type === 'favorites') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Favorites
        </span>
      );
    }
    if (route.type === 'settings') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Settings
        </span>
      );
    }
    if (route.type === 'privacy') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Privacy Policy
        </span>
      );
    }
    if (route.type === 'terms') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Terms of Service
        </span>
      );
    }
    if (route.type === 'partner') {
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          Partner with us
        </span>
      );
    }
    if (route.type === 'category') {
      const cat = CATEGORY_MAP[route.categoryId];
      return (
        <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          {cat ? cat.name : route.categoryId}
        </span>
      );
    }
    if (route.type === 'tool') {
      const tool = getToolBySlug(route.slug);
      if (!tool) {
        return (
          <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
            Tool
          </span>
        );
      }
      const cat = CATEGORY_MAP[tool.category];
      return (
        <div className="flex items-center gap-1.5 text-[13px] min-w-0">
          <button
            type="button"
            onClick={() => navigate({ type: 'category', categoryId: tool.category })}
            className="hover:underline cursor-pointer truncate"
            style={{ color: 'var(--text-secondary)' }}
          >
            {cat ? cat.name : tool.category}
          </button>
          <ChevronRight size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
          <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
            {tool.name}
          </span>
        </div>
      );
    }
    return null;
  };

  return (
    <header
      className="h-14 px-4 md:px-6 border-b flex items-center justify-between gap-4 shrink-0"
      style={{
        backgroundColor: 'var(--bg-page)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Left: Mobile menu + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-1.5 -ml-1.5 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Open navigation"
        >
          <Menu size={18} strokeWidth={1.5} />
        </button>
        {renderBreadcrumb()}
      </div>

      {/* Right: Quick search, Local pill, Theme toggle, Settings */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="brutal-btn hidden sm:inline-flex items-center gap-2 h-8 px-2.5 text-[12px] cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-raised)',
            color: 'var(--text-secondary)',
          }}
        >
          <Search size={14} strokeWidth={1.5} />
          <span>Search</span>
          <kbd
            className="px-1.5 py-0.5 rounded text-[10px] font-medium border"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            Ctrl+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="brutal-btn w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-secondary)',
          }}
          title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {resolvedTheme === 'dark' ? (
            <Sun size={16} strokeWidth={1.5} />
          ) : (
            <Moon size={16} strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          onClick={() => navigate({ type: 'settings' })}
          className="brutal-btn w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-secondary)',
          }}
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={16} strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
