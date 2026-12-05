import { CATEGORIES } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { BrandMark } from './Sidebar';

export function Footer() {
  const { navigate } = useApp();

  return (
    <footer
      className="border-t-2 mt-12"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand + Tagline + GitHub */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span
                className="text-[16px] font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                AdyberKit
              </span>
            </div>
            <p
              className="text-[13px] font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Nothing leaves your device.
            </p>
            <div className="pt-1">
              <a
                href="https://github.com/NaitikGrover/AdyberKit"
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-btn inline-flex items-center gap-2 h-8 px-3 text-[12px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
                <span>GitHub · AdyberKit</span>
              </a>
            </div>
          </div>

          {/* All 12 Categories */}
          <div className="md:col-span-7 space-y-2.5">
            <div
              className="text-[11px] font-mono-code font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Categories
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate({ type: 'category', categoryId: cat.id })}
                  className="text-left text-[12.5px] font-medium hover:underline cursor-pointer truncate"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar: Made by Naitik Grover + Social Links */}
        <div
          className="pt-5 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-[12.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Made by{' '}
              <span
                className="px-1.5 py-0.5 border"
                style={{
                  backgroundColor: 'var(--accent)',
                  borderColor: '#141414',
                  color: 'var(--accent-text)',
                }}
              >
                Naitik Grover
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate({ type: 'privacy' })}
              className="text-[12px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigate({ type: 'terms' })}
              className="text-[12px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              Terms of Service
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'GitHub', href: 'https://github.com/NaitikGrover' },
              { label: 'X / @NaitikGrover', href: 'https://x.com/NaitikGrover' },
              { label: 'Instagram / @codenaitik', href: 'https://instagram.com/codenaitik' },
            ].map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-btn px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                }}
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
