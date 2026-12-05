import { Clock, File as FileIcon, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getToolBySlug } from '../tools/registry';
import { formatBytes } from '../components/ui/ToolPrimitives';
import { ToolCard } from '../components/shell/ToolCard';

export function RecentPage() {
  const { recentTools, recentFiles, clearRecent, openTool, navigate } = useApp();

  const resolvedTools = recentTools
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const hasAnything = resolvedTools.length > 0 || recentFiles.length > 0;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1
            className="text-xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Recent
          </h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>
            Tools and files you used recently on this device.
          </p>
        </div>

        {hasAnything && (
          <button
            type="button"
            onClick={clearRecent}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)] self-start sm:self-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <Trash2 size={14} strokeWidth={1.5} />
            <span>Clear history</span>
          </button>
        )}
      </div>

      {!hasAnything ? (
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
            <Clock size={18} strokeWidth={1.5} />
          </div>
          <p className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
            No recent activity yet
          </p>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            Open any tool or drop a file from Home to see your recent items here.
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
            Go to Home
          </button>
        </div>
      ) : (
        <>
          {resolvedTools.length > 0 && (
            <section className="space-y-3">
              <h2
                className="text-[13px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Recent tools ({resolvedTools.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {resolvedTools.map((tool) => (
                  <ToolCard key={tool.slug} tool={tool} showCategory />
                ))}
              </div>
            </section>
          )}

          {recentFiles.length > 0 && (
            <section className="space-y-3">
              <h2
                className="text-[13px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Recent files ({recentFiles.length})
              </h2>
              <div
                className="rounded-xl border divide-y overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {recentFiles.map((entry) => {
                  const tool = getToolBySlug(entry.toolSlug);
                  return (
                    <div
                      key={entry.id}
                      className="px-4 py-3 flex items-center justify-between gap-4"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileIcon
                          size={16}
                          strokeWidth={1.5}
                          style={{ color: 'var(--text-muted)' }}
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <div
                            className="text-[13px] font-medium truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {entry.name}
                          </div>
                          <div
                            className="text-[11px] tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatBytes(entry.size)} · {tool ? tool.name : entry.toolSlug} ·{' '}
                            {new Date(entry.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      {tool && (
                        <button
                          type="button"
                          onClick={() => openTool(tool.slug)}
                          className="h-7 px-2.5 rounded-md border text-[12px] font-medium cursor-pointer shrink-0 hover:bg-[var(--bg-hover)]"
                          style={{
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          Open tool
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
