import { ArrowRight, Search } from 'lucide-react';
import { CATEGORIES, CATEGORY_ICON_BADGE, CATEGORY_MAP } from '../data/categories';
import { useApp } from '../context/AppContext';
import {
  ALL_TOOLS,
  getCategoryCount,
  getToolBySlug,
} from '../tools/registry';
import { CategoryIcon } from '../components/shell/CategoryIcon';
import { CategoryShowcases } from '../components/shell/CategoryShowcases';
import { UniversalDrop } from '../components/shell/UniversalDrop';

const CURATED_SLUGS = [
  'photo-editor',
  'image-compress',
  'image-convert',
  'pdf-merge',
  'pdf-editor',
  'pdf-compress',
  'pdf-split',
  'pdf-unlock',
  'json-formatter',
  'regex-tester',
  'diff-checker',
  'qr-generator',
  'password-generator',
  'uuid-generator',
  'base64',
  'timestamp-converter',
];

export function HomePage() {
  const { openTool, navigate, setSearchOpen } = useApp();

  const curatedTools = CURATED_SLUGS.map((s) => getToolBySlug(s)).filter(
    (t): t is NonNullable<typeof t> => Boolean(t)
  );

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-7 space-y-9">
      {/* 2-Column Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch min-h-[calc(100vh-96px)] pb-4">
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="space-y-4 shrink-0">
          <h1
            className="text-3xl sm:text-[40px] font-bold tracking-tight leading-[1.12]"
            style={{ color: 'var(--text-primary)' }}
          >
            Every utility you need.{' '}
            <span className="block sm:inline">
              Processed{' '}
              <span
                className="inline-block px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                locally.
              </span>
            </span>
          </h1>

          <p
            className="text-[14.5px] leading-relaxed max-w-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            An open-source suite of 560+ browser utilities for images, PDFs, JSON, CSV, code, text, design, audio, and video. Everything runs directly on your device, with no accounts, no tracking, and zero server uploads.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="brutal-btn inline-flex items-center gap-2 h-9 px-4 rounded-md text-[13px] font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              <Search size={15} strokeWidth={2} />
              <span>Search all tools</span>
            </button>

            <a
              href="https://github.com/NaitikGrover/AdyberKit"
              target="_blank"
              rel="noopener noreferrer"
              className="brutal-btn inline-flex items-center gap-2 h-9 px-4 rounded-md text-[13px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span>GitHub</span>
            </a>
          </div>
          </div>
          <div className="flex-1 flex flex-col pt-1">
            <UniversalDrop />
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div
            className="border-2 p-3.5 flex-1 flex flex-col justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              boxShadow: '4px 4px 0px #000000',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Sponsored by
              </span>
              <button
                type="button"
                onClick={() => navigate({ type: 'partner' })}
                className="px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                style={{
                  backgroundColor: '#fde047',
                  borderColor: '#141414',
                  color: '#141414',
                  boxShadow: '2px 2px 0px #000000',
                }}
              >
                Partner with us
              </button>
            </div>

            <div className="flex-1 flex flex-col justify-between gap-2.5">
              {/* Top-Level Combined Premier Sponsor Slot (3x height) */}
              <div
                onClick={() => navigate({ type: 'partner' })}
                className="group border-2 p-4 flex-1 flex flex-col justify-between gap-3 cursor-pointer transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  boxShadow: '2px 2px 0px #000000',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="px-2 py-0.5 border-[1.5px] text-[10px] font-mono-code font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: '#fde047',
                      borderColor: '#141414',
                      color: '#141414',
                    }}
                  >
                    Premier Sponsor
                  </span>
                  <ArrowRight
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className="w-11 h-11 border-[1.5px] flex items-center justify-center text-[13px] font-bold font-mono-code shrink-0"
                    style={{
                      backgroundColor: '#fde047',
                      borderColor: '#141414',
                      color: '#141414',
                    }}
                  >
                    01
                  </span>
                  <div className="min-w-0">
                    <div
                      className="text-[15px] font-bold leading-tight truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Sponsor Slot 01
                    </div>
                    <p
                      className="text-[12px] leading-snug mt-1 line-clamp-2"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Top-level flagship placement above the fold across all 560+ tools. Ideal for developer platforms, cloud APIs, and AI products.
                    </p>
                  </div>
                </div>
              </div>

              {/* Budget Sponsor Rows (2, 3, 4 + Your Brand Here) */}
              {[
                {
                  code: '02',
                  name: 'Your Brand Here',
                  tagline: 'Featured developer tool or API partner',
                  iconBg: '#60a5fa',
                },
                {
                  code: '03',
                  name: 'Your Brand Here',
                  tagline: 'Cloud & edge infrastructure partner',
                  iconBg: '#4ade80',
                },
                {
                  code: '04',
                  name: 'Your Brand Here',
                  tagline: 'Privacy-first software & security suite',
                  iconBg: '#a78bfa',
                },
                {
                  code: 'AD',
                  name: 'Your Brand Here',
                  tagline: 'Reach creators & developers on AdyberKit',
                  iconBg: '#f472b6',
                },
              ].map((sponsor) => (
                <div
                  key={sponsor.code}
                  onClick={() => navigate({ type: 'partner' })}
                  className="group border-2 px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    boxShadow: '2px 2px 0px #000000',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded border-[1.5px] flex items-center justify-center text-[11px] font-bold font-mono-code shrink-0"
                      style={{
                        backgroundColor: sponsor.iconBg,
                        borderColor: '#141414',
                        color: '#141414',
                      }}
                    >
                      {sponsor.code}
                    </span>
                    <div className="min-w-0">
                      <div
                        className="text-[13px] font-bold leading-tight truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {sponsor.name}
                      </div>
                      <div
                        className="text-[11.5px] leading-tight truncate mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {sponsor.tagline}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    size={14}
                    strokeWidth={2}
                    className="shrink-0 opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Curated / Most Used */}
      {curatedTools.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start pt-2">
          <div className="lg:col-span-4 space-y-2">
            <div
              className="text-[11px] font-mono-code font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Curated
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Most used
            </h2>
            <p
              className="text-[13.5px] leading-relaxed max-w-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              The tools people reach for every day. Hand-picked, we don&apos;t track usage.
            </p>
          </div>

          <div
            className="lg:col-span-8 border-2 p-2"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              boxShadow: '4px 4px 0px #000000',
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2">
              {curatedTools.map((tool, idx) => {
                const cat = CATEGORY_MAP[tool.category];
                const badge = CATEGORY_ICON_BADGE[tool.category];
                const num = String(idx + 1).padStart(2, '0');
                return (
                  <button
                    key={tool.slug}
                    type="button"
                    onClick={() => openTool(tool.slug)}
                    className="group px-3.5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer border-b transition-colors hover:bg-[var(--bg-raised)]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="text-[12px] font-mono-code tabular-nums w-5 shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {num}
                      </span>
                      <span
                        className="w-8 h-8 border-[1.5px] flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: badge.bg,
                          borderColor: '#141414',
                          color: badge.fg,
                        }}
                      >
                        <CategoryIcon
                          name={cat?.iconName ?? 'Wrench'}
                          size={15}
                          strokeWidth={2}
                        />
                      </span>
                      <div className="min-w-0">
                        <div
                          className="text-[13.5px] font-bold leading-tight truncate group-hover:text-[var(--accent)] transition-colors"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {tool.name}
                        </div>
                        <div
                          className="text-[11.5px] leading-tight truncate mt-0.5"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {cat?.name ?? tool.category}
                        </div>
                      </div>
                    </div>
                    <ArrowRight
                      size={14}
                      strokeWidth={2}
                      className="shrink-0 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                      style={{ color: 'var(--text-primary)' }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Browse All Tools (6-column compact category grid) */}
      <section className="space-y-4 pb-8 pt-2">
        <div className="flex items-center gap-4">
          <h2
            className="text-[18px] font-bold tracking-tight shrink-0 tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          >
            Browse {ALL_TOOLS.length} tools
          </h2>
          <div
            className="h-[1.5px] flex-1"
            style={{ backgroundColor: 'var(--border-hairline)' }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {CATEGORIES.map((cat) => {
            const count = getCategoryCount(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate({ type: 'category', categoryId: cat.id })}
                className="group brutal-card p-3.5 text-left cursor-pointer flex flex-col justify-between gap-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="w-8 h-8 border-[1.5px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: CATEGORY_ICON_BADGE[cat.id].bg,
                      borderColor: '#141414',
                      color: CATEGORY_ICON_BADGE[cat.id].fg,
                    }}
                  >
                    <CategoryIcon name={cat.iconName} size={15} strokeWidth={2} />
                  </span>
                  <span
                    className="text-[13px] font-bold font-mono-code tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {count}
                  </span>
                </div>

                <div
                  className="text-[13.5px] font-bold group-hover:text-[var(--accent)] transition-colors truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {cat.name}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 12 Individual Category Showcases */}
      <CategoryShowcases />
    </div>
  );
}
