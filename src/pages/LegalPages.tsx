import { ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function PrivacyPolicyPage() {
  const { navigate } = useApp();

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate({ type: 'home' })}
        className="brutal-btn inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
        style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
      >
        <ArrowLeft size={14} strokeWidth={2} />
        <span>Back to Dashboard</span>
      </button>

      <div
        className="border-2 p-6 sm:p-8 space-y-6"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-hairline)',
          boxShadow: '4px 4px 0px #000000',
        }}
      >
        <div className="space-y-2 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-[11px] font-mono-code uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Legal · Updated December 2026
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Privacy Policy
          </h1>
          <p className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
            AdyberKit is built on a simple principle: nothing leaves your device.
          </p>
        </div>

        <div className="space-y-5 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              1. Zero Server Uploads
            </h2>
            <p>
              All 560+ utilities in AdyberKit run locally inside your browser using native Web APIs, HTML5 Canvas, Web Audio, Web Crypto, and client-side JavaScript. Files, text, images, PDFs, and keys you open or generate are never transmitted to any server.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              2. No Accounts or Tracking
            </h2>
            <p>
              AdyberKit does not require registration, login, or personal information. We do not use third-party analytics trackers or sell user data.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              3. Local Browser Storage
            </h2>
            <p>
              Your theme preference, pinned favorites, and optional recent-tool history are stored strictly in your browser&apos;s <code className="font-mono-code text-[12px]">localStorage</code>. You can inspect or erase all local data at any time from the Settings page.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              4. External Links
            </h2>
            <p>
              Outbound links to GitHub, social profiles, or sponsor partners navigate to external websites governed by their own privacy policies.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { navigate } = useApp();

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate({ type: 'home' })}
        className="brutal-btn inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
        style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
      >
        <ArrowLeft size={14} strokeWidth={2} />
        <span>Back to Dashboard</span>
      </button>

      <div
        className="border-2 p-6 sm:p-8 space-y-6"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-hairline)',
          boxShadow: '4px 4px 0px #000000',
        }}
      >
        <div className="space-y-2 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-[11px] font-mono-code uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Legal · Updated December 2026
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Terms of Service
          </h1>
          <p className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
            Terms governing the use of AdyberKit.
          </p>
        </div>

        <div className="space-y-5 text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using AdyberKit, you agree to these Terms of Service. If you do not agree, please discontinue use of the site.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              2. Permitted Use
            </h2>
            <p>
              AdyberKit is provided free of charge for personal, educational, and commercial workflows. You are responsible for the files and content you process in your browser and for complying with applicable laws.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              3. Disclaimer of Warranties
            </h2>
            <p>
              All tools are provided &ldquo;as is&rdquo; without warranty of any kind, express or implied. Always verify critical outputs (such as financial calculations, cryptographic keys, or PDF redactions) before relying on them in production.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-[15px] font-bold" style={{ color: 'var(--text-primary)' }}>
              4. Open Source &amp; Contact
            </h2>
            <p>
              AdyberKit is maintained by Naitik Grover. Source code and issue tracking are hosted on GitHub.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
