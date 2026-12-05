import { ArrowRight, CheckCircle2, Cpu, Lock, ShieldCheck, Sparkles, WifiOff, Zap } from 'lucide-react';
import { CATEGORIES, CATEGORY_ICON_BADGE } from '../../data/categories';
import { useApp } from '../../context/AppContext';
import { getToolsByCategory } from '../../tools/registry';
import type { CategoryId } from '../../types/tool';
import { CategoryIcon } from './CategoryIcon';

interface CategoryEditorial {
  headlinePrefix: string;
  headlineHighlight: string;
  highlights: { title: string; desc: string }[];
}

const CATEGORY_EDITORIAL: Record<CategoryId, CategoryEditorial> = {
  images: {
    headlinePrefix: 'Edit and convert images',
    headlineHighlight: 'instantly.',
    highlights: [
      { title: 'Canvas-powered', desc: 'Compression, cropping, and 23 pixel filters run natively.' },
      { title: 'Batch ZIP export', desc: 'Resize or convert dozens of photos into one archive.' },
      { title: 'EXIF stripping', desc: 'Remove GPS and camera metadata before sharing.' },
      { title: 'Zero quality guesswork', desc: 'Live before/after size and savings readouts.' },
    ],
  },
  pdf: {
    headlinePrefix: 'Organize and edit PDFs',
    headlineHighlight: 'offline.',
    highlights: [
      { title: 'Page-level control', desc: 'Merge, split, reorder, rotate, and crop in seconds.' },
      { title: 'Sign & watermark', desc: 'Stamp signatures, page numbers, and Bates IDs.' },
      { title: 'Client-side security', desc: 'Redact, lock, or strip metadata without uploading.' },
      { title: 'Format conversion', desc: 'Turn images, text, Markdown, and DOCX into PDF.' },
    ],
  },
  data: {
    headlinePrefix: 'Inspect and clean data',
    headlineHighlight: 'locally.',
    highlights: [
      { title: 'JSON & CSV studios', desc: 'Format, validate, diff, and query large payloads.' },
      { title: 'Instant charts', desc: 'Generate bar, line, and pie SVG charts from CSV.' },
      { title: 'Schema & types', desc: 'Infer JSON Schema and TypeScript interfaces.' },
      { title: 'SQL & YAML ready', desc: 'Convert tabular data to SQL INSERTs or YAML.' },
    ],
  },
  developer: {
    headlinePrefix: 'Essential dev utilities',
    headlineHighlight: 'in one tab.',
    highlights: [
      { title: 'Live playgrounds', desc: 'Test Regex, Diffs, and sandboxed HTML/CSS/JS.' },
      { title: 'Web Crypto APIs', desc: 'Sign JWTs, hash files, and generate RSA/SSH keys.' },
      { title: 'Network & CIDR', desc: 'Calculate IPv4/IPv6 subnets and build cURL/Fetch.' },
      { title: 'Encoders & formatters', desc: 'SQL, XML, Base64, Morse, and number bases.' },
    ],
  },
  text: {
    headlinePrefix: 'Write, clean and count',
    headlineHighlight: 'faster.',
    highlights: [
      { title: 'Markdown workbench', desc: 'Live preview, TOC generation, and HTML export.' },
      { title: 'Line operations', desc: 'Dedupe, sort, shuffle, and strip HTML cleanly.' },
      { title: 'Smart extractors', desc: 'Pull URLs, emails, phone numbers, and hashtags.' },
      { title: 'Case & Unicode', desc: 'Convert camelCase, slugs, and fancy text styles.' },
    ],
  },
  design: {
    headlinePrefix: 'Craft colors, CSS and SVG',
    headlineHighlight: 'visually.',
    highlights: [
      { title: 'WCAG contrast', desc: 'Check AA/AAA ratios and simulate color blindness.' },
      { title: 'CSS generators', desc: 'Build gradients, shadows, glass, and neo-brutalism.' },
      { title: 'Fluid typography', desc: 'Generate modular scales, px/rem, and clamp().' },
      { title: 'SVG toolkit', desc: 'Inspect, optimize, and export vector graphics.' },
    ],
  },
  files: {
    headlinePrefix: 'Inspect and archive files',
    headlineHighlight: 'safely.',
    highlights: [
      { title: 'ZIP studio', desc: 'Create bundles or extract individual archive entries.' },
      { title: 'Magic-byte detection', desc: 'Verify true file types and inspect hex dumps.' },
      { title: 'Batch rename', desc: 'Apply rules and download renamed files in a ZIP.' },
      { title: 'AES-256-GCM lock', desc: 'Encrypt and decrypt any file with a passphrase.' },
    ],
  },
  utilities: {
    headlinePrefix: 'Everyday math and time',
    headlineHighlight: 'sorted.',
    highlights: [
      { title: 'Unit & base converters', desc: 'Length, weight, temp, bytes, and Roman numerals.' },
      { title: 'Finance & health', desc: 'Compound interest, EMI, SIP, BMI, and TDEE.' },
      { title: 'QR & barcodes', desc: 'Generate Wi-Fi, vCard, EAN-13, and Code 128.' },
      { title: 'Timers & clocks', desc: 'Pomodoro, stopwatch, world clock, and date math.' },
    ],
  },
  business: {
    headlinePrefix: 'Invoices and metrics',
    headlineHighlight: 'in seconds.',
    highlights: [
      { title: 'Print-ready docs', desc: 'Build invoices, receipts, quotes, and purchase orders.' },
      { title: 'Margin & ROI', desc: 'Calculate markup, break-even, and freelance rates.' },
      { title: 'Ad & funnel math', desc: 'Compute CTR, CPM, CPC, ROAS, and conversion.' },
      { title: 'UTM link builder', desc: 'Tag campaign URLs cleanly with zero tracking.' },
    ],
  },
  social: {
    headlinePrefix: 'Resize and format posts',
    headlineHighlight: 'for every feed.',
    highlights: [
      { title: 'Platform presets', desc: 'Exact crops for Instagram, X, LinkedIn, and YouTube.' },
      { title: 'Thread splitter', desc: 'Break long posts into numbered 280-char chunks.' },
      { title: 'OG meta preview', desc: 'Preview link cards and copy HTML meta tags.' },
      { title: 'Caption polish', desc: 'Format line breaks, hashtags, and Unicode styles.' },
    ],
  },
  security: {
    headlinePrefix: 'Your files are processed',
    headlineHighlight: 'locally.',
    highlights: [
      { title: 'No uploads', desc: 'Files are read by this tab and processed with browser APIs.' },
      { title: 'No account', desc: 'Nothing to sign in to. No tracking of your files.' },
      { title: 'No cloud AI', desc: 'No external processing services, ever.' },
      { title: 'Works offline', desc: 'Once loaded, the tools keep working without a connection.' },
    ],
  },
  media: {
    headlinePrefix: 'Record and trim media',
    headlineHighlight: 'in-browser.',
    highlights: [
      { title: 'Web Audio engine', desc: 'Waveform trimmer, fade, speed, reverse, and pitch.' },
      { title: 'Synth & noise', desc: 'Tone generator, binaural beats, and BPM metronome.' },
      { title: 'Screen & voice', desc: 'Capture microphone, webcam, or screen locally.' },
      { title: 'Video & GIFs', desc: 'Extract frames, thumbnails, or encode animated GIFs.' },
    ],
  },
};

const HIGHLIGHT_ICONS = [ShieldCheck, Zap, Lock, WifiOff, Cpu, CheckCircle2, Sparkles];

export function CategoryShowcases() {
  const { navigate, openTool } = useApp();

  return (
    <div className="space-y-10 pb-10">
      {CATEGORIES.map((cat) => {
        const tools = getToolsByCategory(cat.id);
        const listTools = tools.slice(0, 8);
        const badge = CATEGORY_ICON_BADGE[cat.id];
        const editorial = CATEGORY_EDITORIAL[cat.id];

        return (
          <section
            key={cat.id}
            className="border-2 grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
            style={{
              borderColor: 'var(--border-hairline)',
              boxShadow: '4px 4px 0px #000000',
            }}
          >
            {/* Left Editorial Panel (Light cream/paper surface like reference) */}
            <div
              className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b-2 lg:border-b-0 lg:border-r-2"
              style={{
                backgroundColor: '#f2efe6',
                borderColor: 'var(--border-hairline)',
                color: '#141414',
              }}
            >
              <div className="space-y-5">
                <div className="flex items-center gap-2">
                  <span
                    className="px-1.5 py-0.5 border-[1.5px] text-[11px] font-mono-code font-bold tabular-nums"
                    style={{
                      backgroundColor: badge.bg,
                      borderColor: '#141414',
                      color: '#141414',
                    }}
                  >
                    {cat.index}
                  </span>
                  <span className="text-[12.5px] font-semibold text-[#3f3f46]">
                    {cat.name}
                  </span>
                </div>

                <h2 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-[1.1] text-[#141414]">
                  {editorial.headlinePrefix}{' '}
                  <span
                    className="inline-block px-2 py-0.5 border-[1.5px]"
                    style={{
                      backgroundColor: badge.bg,
                      borderColor: '#141414',
                      color: '#141414',
                    }}
                  >
                    {editorial.headlineHighlight}
                  </span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {editorial.highlights.map((item, hIdx) => {
                    const IconComp = HIGHLIGHT_ICONS[hIdx % HIGHLIGHT_ICONS.length];
                    return (
                      <div key={item.title} className="flex items-start gap-2.5">
                        <span
                          className="w-7 h-7 border-[1.5px] flex items-center justify-center shrink-0 mt-0.5"
                          style={{
                            backgroundColor: badge.bg,
                            borderColor: '#141414',
                            color: '#141414',
                          }}
                        >
                          <IconComp size={14} strokeWidth={2} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-[#141414] leading-tight">
                            {item.title}
                          </div>
                          <p className="text-[11.5px] leading-snug text-[#3f3f46] mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'category', categoryId: cat.id })}
                  className="inline-flex items-center gap-2 h-9 px-3.5 border-2 text-[12.5px] font-bold cursor-pointer transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: badge.bg,
                    borderColor: '#141414',
                    color: '#141414',
                    boxShadow: '2px 2px 0px #141414',
                  }}
                >
                  <span>Explore {cat.name}</span>
                  <ArrowRight size={14} strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* Right Dark Tool List Panel */}
            <div
              className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-3"
              style={{
                backgroundColor: 'var(--bg-card)',
              }}
            >
              <div>
                <div
                  className="text-[11.5px] font-mono-code font-medium pb-2.5 mb-2 border-b tabular-nums"
                  style={{
                    color: 'var(--text-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {cat.name} tools · {tools.length}
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {listTools.map((tool) => (
                    <button
                      key={tool.slug}
                      type="button"
                      onClick={() => openTool(tool.slug)}
                      className="group w-full py-2 px-1.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--bg-raised)] transition-colors"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-7 h-7 border-[1.5px] flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: badge.bg,
                            borderColor: '#141414',
                            color: '#141414',
                          }}
                        >
                          <CategoryIcon name={cat.iconName} size={13} strokeWidth={2} />
                        </span>
                        <div className="min-w-0">
                          <div
                            className="text-[13px] font-bold leading-tight truncate group-hover:text-[var(--accent)] transition-colors"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {tool.name}
                          </div>
                          <div
                            className="text-[11.5px] leading-tight truncate mt-0.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {tool.description}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        size={14}
                        strokeWidth={2}
                        className="shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                        style={{ color: 'var(--text-primary)' }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
