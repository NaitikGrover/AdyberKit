import React, { useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Send, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function PartnerPage() {
  const { navigate, showToast } = useApp();
  const iconInputRef = useRef<HTMLInputElement>(null);

  const [tier, setTier] = useState<'premier' | 'standard'>('premier');
  const [standardSlot, setStandardSlot] = useState('slot-02');
  const [budget, setBudget] = useState('');
  const [duration, setDuration] = useState('3 Months');
  const [businessName, setBusinessName] = useState('');
  const [businessWebsite, setBusinessWebsite] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [companyStage, setCompanyStage] = useState('Startup / Seed');
  const [iconUrl, setIconUrl] = useState('');
  const [iconFileName, setIconFileName] = useState('');
  const [tagline, setTagline] = useState('');
  const [targetGoal, setTargetGoal] = useState('Developer Signups & Trials');
  const [startDate, setStartDate] = useState('');
  const [businessDetails, setBusinessDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState<'sent' | 'manual' | null>(null);
  const [copied, setCopied] = useState(false);

  const handleIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIconFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIconUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const slotLabels: Record<string, string> = {
    'slot-01': 'Slot 01 — Premier Sponsor (Top Flagship Card)',
    'slot-02': 'Slot 02 — Rank #2 Placement (First Row)',
    'slot-03': 'Slot 03 — Rank #3 Placement (Second Row)',
    'slot-04': 'Slot 04 — Rank #4 Placement (Third Row)',
    'slot-05': 'Slot 05 — Rank #5 Placement (Fourth Row)',
  };

  const selectedSlotKey = tier === 'premier' ? 'slot-01' : standardSlot;

  const formattedApplication = [
    'AdyberKit Sponsorship Application',
    `----------------------------------`,
    `Requested Slot: ${slotLabels[selectedSlotKey] ?? selectedSlotKey}`,
    `Monthly Budget: ${budget || 'Not specified'}`,
    `Campaign Duration: ${duration}`,
    `Preferred Start Date: ${startDate || 'ASAP'}`,
    ``,
    `Business Name: ${businessName}`,
    `Business Website: ${businessWebsite}`,
    `Business Email: ${businessEmail}`,
    `Contact Person & Role: ${contactPerson || 'Not specified'}`,
    `Company Stage: ${companyStage}`,
    `Business Icon: ${iconFileName || iconUrl || 'Not provided'}`,
    `Short Tagline: ${tagline || 'Not specified'}`,
    `Primary Campaign Goal: ${targetGoal}`,
    ``,
    `What the Business Does:`,
    businessDetails,
    notes ? `\nAdditional Notes:\n${notes}` : '',
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !businessWebsite.trim() || !businessEmail.trim() || !businessDetails.trim()) {
      showToast('Please fill in all required fields');
      return;
    }

    const formsubmitEmail = (import.meta.env.VITE_FORMSUBMIT_EMAIL as string | undefined) || 'naitikgrovermb8@gmail.com';
    const webhookUrl = import.meta.env.VITE_PARTNER_WEBHOOK_URL as string | undefined;
    const botToken = import.meta.env.VITE_TELEGRAM_BOT_TOKEN as string | undefined;
    const chatId = import.meta.env.VITE_TELEGRAM_CHAT_ID as string | undefined;

    setSending(true);
    try {
      const endpoint = formsubmitEmail
        ? `https://formsubmit.co/ajax/${encodeURIComponent(formsubmitEmail.trim())}`
        : webhookUrl;

      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: `AdyberKit Sponsor Inquiry: ${businessName}`,
            _template: 'table',
            _captcha: 'false',
            slot: slotLabels[selectedSlotKey] ?? selectedSlotKey,
            budget,
            duration,
            startDate: startDate || 'ASAP',
            businessName,
            businessWebsite,
            email: businessEmail,
            contactPerson: contactPerson || 'Not specified',
            companyStage,
            targetGoal,
            tagline: tagline || 'Not specified',
            businessDetails,
            notes: notes || 'None',
          }),
        });
        if (!res.ok) throw new Error('FormSubmit failed');
        setDeliveryStatus('sent');
        setSubmitted(true);
        showToast('Application submitted successfully');
      } else if (botToken && chatId) {
        const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: formattedApplication,
          }),
        });
        if (!res.ok) throw new Error('Telegram API failed');
        setDeliveryStatus('sent');
        setSubmitted(true);
        showToast('Application sent to Telegram');
      } else {
        setDeliveryStatus('manual');
        setSubmitted(true);
        showToast('Telegram not configured yet — application ready to copy');
      }
    } catch {
      setDeliveryStatus('manual');
      setSubmitted(true);
      showToast('Could not reach Telegram — please copy & send below');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formattedApplication);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-raised)',
    borderColor: 'var(--border-hairline)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 space-y-6">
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
        <div className="space-y-1.5 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Partner with AdyberKit
          </h1>
          <p className="text-[13.5px]" style={{ color: 'var(--text-secondary)' }}>
            Complete the sponsorship application below to reserve a placement on AdyberKit.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Slot, Budget & Duration */}
          <div className="space-y-4">
            <h2 className="text-[13px] font-mono-code font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              Placement &amp; Budget
            </h2>

            <div>
              <label className="block text-[12px] font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                1. Sponsorship Tier *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTier('premier')}
                  className="border-2 p-3 text-left cursor-pointer transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: tier === 'premier' ? '#fde047' : 'var(--bg-raised)',
                    borderColor: '#141414',
                    color: tier === 'premier' ? '#141414' : 'var(--text-primary)',
                    boxShadow: tier === 'premier' ? '3px 3px 0px #000000' : 'none',
                  }}
                >
                  <div className="text-[13px] font-bold">Premier Sponsor (Slot 01)</div>
                  <div className="text-[11.5px] opacity-80 mt-0.5">Flagship top card above the fold</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTier('standard')}
                  className="border-2 p-3 text-left cursor-pointer transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: tier === 'standard' ? '#60a5fa' : 'var(--bg-raised)',
                    borderColor: '#141414',
                    color: tier === 'standard' ? '#141414' : 'var(--text-primary)',
                    boxShadow: tier === 'standard' ? '3px 3px 0px #000000' : 'none',
                  }}
                >
                  <div className="text-[13px] font-bold">Standard Sponsor (Slots 02–05)</div>
                  <div className="text-[11.5px] opacity-80 mt-0.5">Select ranked row placement (2, 3, 4, or 5)</div>
                </button>
              </div>

              {tier === 'standard' && (
                <div className="mt-3">
                  <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                    Select Standard Slot (Ranked by visibility) *
                  </label>
                  <select
                    value={standardSlot}
                    onChange={(e) => setStandardSlot(e.target.value)}
                    className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                    style={inputStyle}
                  >
                    <option value="slot-02">Slot 02 — Rank #2 Placement (First Row)</option>
                    <option value="slot-03">Slot 03 — Rank #3 Placement (Second Row)</option>
                    <option value="slot-04">Slot 04 — Rank #4 Placement (Third Row)</option>
                    <option value="slot-05">Slot 05 — Rank #5 Placement (Fourth Row)</option>
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  2. Monthly Budget *
                </label>
                <input
                  type="text"
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. $500 / month"
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  3. Campaign Duration *
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                >
                  <option value="1 Month">1 Month</option>
                  <option value="3 Months">3 Months</option>
                  <option value="6 Months">6 Months</option>
                  <option value="12 Months">12 Months</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  4. Preferred Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Business & Contact Details */}
          <div className="space-y-4 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-[13px] font-mono-code font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              Business &amp; Contact Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  5. Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Acme Cloud"
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  6. Business Email *
                </label>
                <input
                  type="email"
                  required
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="partnerships@yourcompany.com"
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  7. Business Website *
                </label>
                <input
                  type="url"
                  required
                  value={businessWebsite}
                  onChange={(e) => setBusinessWebsite(e.target.value)}
                  placeholder="https://yourcompany.com"
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  8. Contact Person &amp; Role
                </label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Alex Rivera, Head of Growth"
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  9. Company Stage
                </label>
                <select
                  value={companyStage}
                  onChange={(e) => setCompanyStage(e.target.value)}
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                >
                  <option value="Indie / Bootstrapped">Indie / Bootstrapped</option>
                  <option value="Startup / Seed">Startup / Seed</option>
                  <option value="Series A+ / Growth">Series A+ / Growth</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  10. Primary Campaign Goal
                </label>
                <select
                  value={targetGoal}
                  onChange={(e) => setTargetGoal(e.target.value)}
                  className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                >
                  <option value="Developer Signups & Trials">Developer Signups &amp; Trials</option>
                  <option value="Brand Awareness">Brand Awareness</option>
                  <option value="Product Launch">Product Launch</option>
                  <option value="API / SDK Adoption">API / SDK Adoption</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Branding & Product Details */}
          <div className="space-y-4 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-[13px] font-mono-code font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              Branding &amp; Product Details
            </h2>

            <div>
              <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                11. Business Icon / Logo
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className="w-11 h-11 border-2 flex items-center justify-center shrink-0 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {iconUrl ? (
                    <img src={iconUrl} alt="Business icon preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-mono-code font-bold">ICON</span>
                  )}
                </div>

                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleIconUpload}
                />

                <button
                  type="button"
                  onClick={() => iconInputRef.current?.click()}
                  className="brutal-btn h-10 px-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold cursor-pointer hover:bg-[var(--bg-hover)]"
                  style={{ backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)' }}
                >
                  <Upload size={14} strokeWidth={2} />
                  <span>{iconFileName || 'Upload icon'}</span>
                </button>

                <input
                  type="url"
                  value={iconUrl.startsWith('data:') ? '' : iconUrl}
                  onChange={(e) => {
                    setIconFileName('');
                    setIconUrl(e.target.value);
                  }}
                  placeholder="Or paste logo image URL (https://...)"
                  className="flex-1 min-w-[200px] h-10 px-3 border-2 text-[13px] outline-none"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                12. Short Card Tagline
              </label>
              <input
                type="text"
                maxLength={90}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One-line pitch shown in your sponsor slot (max 90 chars)"
                className="w-full h-10 px-3 border-2 text-[13px] outline-none"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                13. Business Details (What does your business do?) *
              </label>
              <textarea
                required
                rows={4}
                value={businessDetails}
                onChange={(e) => setBusinessDetails(e.target.value)}
                placeholder="Describe your product, target users, and how it fits AdyberKit's audience..."
                className="w-full p-3 border-2 text-[13px] outline-none resize-y"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                14. Additional Notes or Custom Requests
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional: UTM tracking preferences, invoice billing info, or custom bundles..."
                className="w-full p-3 border-2 text-[13px] outline-none resize-y"
                style={inputStyle}
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={sending}
              className="brutal-btn h-10 px-5 inline-flex items-center gap-2 text-[13px] font-bold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Send size={14} strokeWidth={2} />
              <span>{sending ? 'Sending...' : 'Submit Application'}</span>
            </button>
          </div>
        </form>

        {submitted && (
          <div
            className="border-2 p-4 space-y-3"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="text-[13px] font-bold" style={{ color: 'var(--positive)' }}>
              {deliveryStatus === 'sent'
                ? 'Application Sent — Your inquiry has been delivered to Naitik Grover'
                : 'Application Ready — Copy or send directly to Naitik Grover'}
            </div>
            <pre
              className="p-3 border text-[12px] font-mono-code whitespace-pre-wrap overflow-x-auto"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {formattedApplication}
            </pre>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="brutal-btn h-9 px-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {copied ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
                <span>{copied ? 'Copied' : 'Copy Application'}</span>
              </button>
              <a
                href="https://x.com/NaitikGrover"
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-btn h-9 px-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-bold cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
              >
                <span>Send via X (@NaitikGrover)</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
