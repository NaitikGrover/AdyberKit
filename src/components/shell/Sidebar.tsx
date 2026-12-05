import {
  Clock,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Star,
  X,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_ICON_BADGE } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { getCategoryCount } from '../../tools/registry';
import { CategoryIcon } from './CategoryIcon';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Hard offset shadow */}
      <rect x="4" y="4" width="22" height="22" fill="#000000" />
      {/* Main yellow Neo-Brutalist badge */}
      <rect x="2" y="2" width="22" height="22" fill="#e6c665" stroke="#141414" strokeWidth="2" />
      {/* Precision geometric prism / toolkit mark */}
      <polygon points="13,5.5 19.5,19 15.5,19 13,13.5 10.5,19 6.5,19" fill="#141414" />
      <rect x="10.5" y="15.5" width="5" height="2.5" fill="#e6c665" />
    </svg>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const {
    route,
    navigate,
    favorites,
    recentTools,
    settings,
    updateSettings,
    setSearchOpen,
  } = useApp();

  const collapsed = settings.sidebarCollapsed;

  const handleNav = (next: Parameters<typeof navigate>[0]) => {
    navigate(next);
    onCloseMobile();
  };

  const navItemClass = (active: boolean, isCollapsed: boolean) =>
    `w-full flex items-center py-1.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
      isCollapsed ? 'justify-center px-0 h-9' : 'gap-2.5 px-2.5'
    } ${active ? '' : 'hover:bg-[var(--bg-hover)]'}`;

  const navItemStyle = (active: boolean) =>
    active
      ? {
          backgroundColor: 'var(--text-primary)',
          color: 'var(--bg-page)',
          border: '2px solid var(--border-strong)',
          boxShadow: 'var(--shadow-sm)',
        }
      : {
          color: 'var(--text-secondary)',
          border: '2px solid transparent',
        };

  const content = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div
        className="h-full flex flex-col border-r select-none"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-hairline)',
          width: isCollapsed ? '64px' : '248px',
        }}
      >
        {/* Header / Brand */}
        <div
          className={`h-14 flex items-center border-b shrink-0 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
          }`}
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={() => handleNav({ type: 'home' })}
            className="flex items-center gap-2.5 cursor-pointer min-w-0"
            title="AdyberKit"
          >
            <BrandMark />
            {!isCollapsed && (
              <span
                className="text-[14px] font-semibold tracking-tight truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                AdyberKit
              </span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Close navigation"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          ) : !isCollapsed ? (
            <button
              type="button"
              onClick={() => updateSettings({ sidebarCollapsed: true })}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose size={16} strokeWidth={1.5} />
            </button>
          ) : null}
        </div>

        {/* Search Trigger */}
        <div className={`px-2.5 pt-3 pb-2 shrink-0 ${isCollapsed ? 'flex justify-center' : ''}`}>
          {isCollapsed ? (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="brutal-btn w-9 h-9 flex items-center justify-center cursor-pointer hover:bg-[var(--bg-hover)]"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-secondary)',
              }}
              title="Search tools (Ctrl+K)"
              aria-label="Search tools"
            >
              <Search size={16} strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                onCloseMobile();
              }}
              className="brutal-btn w-full h-9 px-2.5 flex items-center justify-between gap-2 text-[13px] cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-muted)',
              }}
            >
              <span className="flex items-center gap-2 min-w-0 truncate">
                <Search size={14} strokeWidth={1.5} className="shrink-0" />
                <span className="truncate">Search tools...</span>
              </span>
              <kbd
                className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                Ctrl K
              </kbd>
            </button>
          )}
        </div>

        {/* Primary Nav */}
        <div className="px-2.5 py-1 space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => handleNav({ type: 'home' })}
            className={`${navItemClass(route.type === 'home', isCollapsed)} ${
              isCollapsed ? '' : 'justify-between'
            }`}
            style={navItemStyle(route.type === 'home')}
            title="Home"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Home size={16} strokeWidth={1.75} className="shrink-0" />
              {!isCollapsed && <span>Home</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav({ type: 'recent' })}
            className={`${navItemClass(route.type === 'recent', isCollapsed)} ${
              isCollapsed ? '' : 'justify-between'
            }`}
            style={navItemStyle(route.type === 'recent')}
            title="Recent"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Clock size={16} strokeWidth={1.75} className="shrink-0" />
              {!isCollapsed && <span>Recent</span>}
            </span>
            {!isCollapsed && (
              <span
                className="text-[11px] tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {recentTools.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav({ type: 'favorites' })}
            className={`${navItemClass(route.type === 'favorites', isCollapsed)} ${
              isCollapsed ? '' : 'justify-between'
            }`}
            style={navItemStyle(route.type === 'favorites')}
            title="Favorites"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Star size={16} strokeWidth={1.75} className="shrink-0" />
              {!isCollapsed && <span>Favorites</span>}
            </span>
            {!isCollapsed && (
              <span
                className="text-[11px] tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {favorites.length}
              </span>
            )}
          </button>
        </div>

        {/* Categories */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2 mt-1">
          {!isCollapsed && (
            <div
              className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Tools
            </div>
          )}
          <div className="space-y-0.5">
            {CATEGORIES.map((cat) => {
              const active =
                route.type === 'category' && route.categoryId === cat.id;
              const count = getCategoryCount(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleNav({ type: 'category', categoryId: cat.id })}
                  className={`${navItemClass(active, isCollapsed)} ${
                    isCollapsed ? '' : 'justify-between'
                  }`}
                  style={navItemStyle(active)}
                  title={`${cat.name} (${count})`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-md border-[1.5px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: CATEGORY_ICON_BADGE[cat.id].bg,
                        borderColor: '#141414',
                        color: CATEGORY_ICON_BADGE[cat.id].fg,
                      }}
                    >
                      <CategoryIcon name={cat.iconName} size={13} strokeWidth={2} />
                    </span>
                    {!isCollapsed && <span className="truncate">{cat.name}</span>}
                  </span>
                  {!isCollapsed && (
                    <span
                      className="text-[11px] tabular-nums shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer / Settings */}
        <div
          className="p-2.5 border-t shrink-0 space-y-1.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {isCollapsed && (
            <button
              type="button"
              onClick={() => updateSettings({ sidebarCollapsed: false })}
              className="brutal-btn w-full h-9 flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={16} strokeWidth={1.75} />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNav({ type: 'settings' })}
            className={navItemClass(route.type === 'settings', isCollapsed)}
            style={navItemStyle(route.type === 'settings')}
            title="Settings"
          >
            <Settings size={16} strokeWidth={1.75} className="shrink-0" />
            {!isCollapsed && <span>Settings</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block h-full shrink-0">{content(false)}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content(true)}</div>
        </div>
      )}
    </>
  );
}
