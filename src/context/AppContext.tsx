import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AppSettings, CategoryId, RecentFileEntry } from '../types/tool';

export type RouteView =
  | { type: 'home' }
  | { type: 'recent' }
  | { type: 'favorites' }
  | { type: 'settings' }
  | { type: 'privacy' }
  | { type: 'terms' }
  | { type: 'partner' }
  | { type: 'category'; categoryId: CategoryId }
  | { type: 'tool'; slug: string };

interface ToastItem {
  id: string;
  message: string;
}

interface AppContextValue {
  route: RouteView;
  navigate: (route: RouteView) => void;
  openTool: (slug: string, file?: File | null, text?: string | null) => void;
  pendingFile: File | null;
  pendingText: string | null;
  clearPendingPayload: () => void;
  favorites: string[];
  toggleFavorite: (slug: string) => void;
  isFavorite: (slug: string) => boolean;
  recentTools: string[];
  recentFiles: RecentFileEntry[];
  recordFileUse: (file: File, toolSlug: string) => void;
  clearRecent: () => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  eraseAllData: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  showToast: (message: string) => void;
  resolvedTheme: 'light' | 'dark';
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  saveRecentFiles: true,
  sidebarCollapsed: false,
};

const STORAGE_KEYS = {
  favorites: 'adyber_favorites_v1',
  recentTools: 'adyber_recent_tools_v1',
  recentFiles: 'adyber_recent_files_v1',
  settings: 'adyber_settings_v2',
};

const AppContext = createContext<AppContextValue | null>(null);

function parseHashRoute(): RouteView {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!hash || hash === 'home') return { type: 'home' };
  if (hash === 'recent') return { type: 'recent' };
  if (hash === 'favorites') return { type: 'favorites' };
  if (hash === 'settings') return { type: 'settings' };
  if (hash === 'privacy') return { type: 'privacy' };
  if (hash === 'terms') return { type: 'terms' };
  if (hash === 'partner') return { type: 'partner' };
  if (hash.startsWith('category/')) {
    const categoryId = hash.slice('category/'.length) as CategoryId;
    return { type: 'category', categoryId };
  }
  if (hash.startsWith('tool/')) {
    const slug = hash.slice('tool/'.length);
    return { type: 'tool', slug };
  }
  return { type: 'home' };
}

function serializeRoute(route: RouteView): string {
  switch (route.type) {
    case 'home':
      return '#/';
    case 'recent':
      return '#/recent';
    case 'favorites':
      return '#/favorites';
    case 'settings':
      return '#/settings';
    case 'privacy':
      return '#/privacy';
    case 'terms':
      return '#/terms';
    case 'partner':
      return '#/partner';
    case 'category':
      return `#/category/${route.categoryId}`;
    case 'tool':
      return `#/tool/${route.slug}`;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<RouteView>(() => parseHashRoute());
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.favorites);
      return raw ? JSON.parse(raw) : ['image-compress', 'json-formatter', 'pdf-merge'];
    } catch {
      return [];
    }
  });

  const [recentTools, setRecentTools] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.recentTools);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [recentFiles, setRecentFiles] = useState<RecentFileEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.recentFiles);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.settings);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const resolvedTheme: 'light' | 'dark' = settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  const navigate = useCallback((next: RouteView) => {
    setRoute(next);
    window.location.hash = serializeRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openTool = useCallback(
    (slug: string, file: File | null = null, text: string | null = null) => {
      setPendingFile(file);
      setPendingText(text);
      setRecentTools((prev) => {
        const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 24);
        localStorage.setItem(STORAGE_KEYS.recentTools, JSON.stringify(next));
        return next;
      });
      if (file && settings.saveRecentFiles) {
        const entry: RecentFileEntry = {
          id: Math.random().toString(36).slice(2),
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          toolSlug: slug,
          timestamp: Date.now(),
        };
        setRecentFiles((prev) => {
          const next = [entry, ...prev].slice(0, 20);
          localStorage.setItem(STORAGE_KEYS.recentFiles, JSON.stringify(next));
          return next;
        });
      }
      navigate({ type: 'tool', slug });
    },
    [navigate, settings.saveRecentFiles]
  );

  const clearPendingPayload = useCallback(() => {
    setPendingFile(null);
    setPendingText(null);
  }, []);

  const toggleFavorite = useCallback(
    (slug: string) => {
      const exists = favorites.includes(slug);
      setFavorites((prev) => {
        const next = exists ? prev.filter((s) => s !== slug) : [slug, ...prev];
        localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(next));
        return next;
      });
      showToast(exists ? 'Removed from favorites' : 'Pinned to favorites');
    },
    [favorites, showToast]
  );

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

  const recordFileUse = useCallback(
    (file: File, toolSlug: string) => {
      if (!settings.saveRecentFiles) return;
      const entry: RecentFileEntry = {
        id: Math.random().toString(36).slice(2),
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        toolSlug,
        timestamp: Date.now(),
      };
      setRecentFiles((prev) => {
        const next = [entry, ...prev].slice(0, 20);
        localStorage.setItem(STORAGE_KEYS.recentFiles, JSON.stringify(next));
        return next;
      });
    },
    [settings.saveRecentFiles]
  );

  const clearRecent = useCallback(() => {
    setRecentTools([]);
    setRecentFiles([]);
    localStorage.removeItem(STORAGE_KEYS.recentTools);
    localStorage.removeItem(STORAGE_KEYS.recentFiles);
    showToast('Recent history cleared');
  }, [showToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      return next;
    });
  }, []);

  const eraseAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.favorites);
    localStorage.removeItem(STORAGE_KEYS.recentTools);
    localStorage.removeItem(STORAGE_KEYS.recentFiles);
    localStorage.removeItem(STORAGE_KEYS.settings);
    setFavorites([]);
    setRecentTools([]);
    setRecentFiles([]);
    setSettings(DEFAULT_SETTINGS);
    showToast('All local data erased');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        openTool,
        pendingFile,
        pendingText,
        clearPendingPayload,
        favorites,
        toggleFavorite,
        isFavorite,
        recentTools,
        recentFiles,
        recordFileUse,
        clearRecent,
        settings,
        updateSettings,
        eraseAllData,
        searchOpen,
        setSearchOpen,
        showToast,
        resolvedTheme,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="px-3.5 py-2 rounded-lg text-[13px] font-medium shadow-lg border"
              style={{
                backgroundColor: 'var(--text-primary)',
                color: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
