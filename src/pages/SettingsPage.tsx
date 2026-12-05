import { useMemo } from 'react';
import { Moon, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBytes, PanelCard } from '../components/ui/ToolPrimitives';
import type { AppSettings } from '../types/tool';

function getLocalStorageBytes(): number {
  try {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) ?? '';
      total += (key.length + val.length) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    clearRecent,
    eraseAllData,
    favorites,
    recentTools,
    recentFiles,
  } = useApp();

  const storageBytes = useMemo(
    () => getLocalStorageBytes(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings, favorites, recentTools, recentFiles]
  );

  const themes: { id: AppSettings['theme']; label: string; icon: typeof Sun }[] = [
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'light', label: 'Light', icon: Sun },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div>
        <h1
          className="text-xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Settings
        </h1>
        <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
          Preferences and local browser storage. Nothing is synced to any server.
        </p>
      </div>

      {/* Appearance */}
      <PanelCard padding="p-5" className="space-y-4">
        <div>
          <h2 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Appearance
          </h2>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Choose your preferred Graphite theme.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {themes.map(({ id, label, icon: Icon }) => {
            const active = settings.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateSettings({ theme: id })}
                className="flex items-center justify-center gap-2 h-10 rounded-lg border text-[13px] font-medium cursor-pointer transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <Icon size={15} strokeWidth={1.5} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div
          className="pt-3 border-t flex items-center justify-between gap-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <div className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Collapsed sidebar
            </div>
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Keep the desktop sidebar compact to maximize workspace width.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.sidebarCollapsed}
            onClick={() =>
              updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })
            }
            className="w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: settings.sidebarCollapsed
                ? 'var(--accent)'
                : 'var(--border-strong)',
            }}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                settings.sidebarCollapsed ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </PanelCard>

      {/* History & Privacy */}
      <PanelCard padding="p-5" className="space-y-4">
        <div>
          <h2 className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Local Data
          </h2>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            All files and tools are processed locally. Favorites, recent tools, and file history are stored in this browser&apos;s localStorage.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Save recent file metadata
            </div>
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Records file name, size, and tool used locally (never file contents).
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.saveRecentFiles}
            onClick={() =>
              updateSettings({ saveRecentFiles: !settings.saveRecentFiles })
            }
            className="w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: settings.saveRecentFiles
                ? 'var(--accent)'
                : 'var(--border-strong)',
            }}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                settings.saveRecentFiles ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div
          className="pt-3 border-t flex flex-wrap items-center justify-between gap-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="text-[12px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            You have <strong style={{ color: 'var(--text-primary)' }}>{formatBytes(storageBytes)}</strong> of local data
            {' · '}
            {favorites.length} favorites, {recentTools.length} recent tools, {recentFiles.length} recent files
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={clearRecent}
              className="brutal-btn inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
              }}
            >
              <Trash2 size={14} strokeWidth={1.75} />
              <span>Clear history</span>
            </button>

            <button
              type="button"
              onClick={eraseAllData}
              className="brutal-btn inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--negative-soft)',
                color: 'var(--negative)',
              }}
            >
              <Trash2 size={14} strokeWidth={1.75} />
              <span>Erase local data</span>
            </button>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}
