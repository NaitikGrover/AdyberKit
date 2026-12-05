import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, XCircle } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { contrastRatio, hexToRgb, normalizeHex } from './colorUtils';

function Badge({ pass, label }: { pass: boolean; label: string }) {
  return (
    <div
      className="flex items-center justify-between px-3 py-2 rounded-lg border text-[13px] font-medium"
      style={{
        backgroundColor: pass ? 'var(--positive-soft)' : 'var(--negative-soft)',
        borderColor: 'var(--border-hairline)',
        color: pass ? 'var(--positive)' : 'var(--negative)',
      }}
    >
      <span>{label}</span>
      <span className="inline-flex items-center gap-1 font-semibold">
        {pass ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
        <span>{pass ? 'Pass' : 'Fail'}</span>
      </span>
    </div>
  );
}

export const ContrastChecker: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [fg, setFg] = useState('#161618');
  const [bg, setBg] = useState('#FFFFFF');
  const [fgDraft, setFgDraft] = useState('#161618');
  const [bgDraft, setBgDraft] = useState('#FFFFFF');

  const ratio = useMemo(() => {
    const fgRgb = hexToRgb(fg) ?? { r: 22, g: 22, b: 24 };
    const bgRgb = hexToRgb(bg) ?? { r: 255, g: 255, b: 255 };
    return contrastRatio(fgRgb, bgRgb);
  }, [fg, bg]);

  useEffect(() => {
    onStatusChange?.(`Contrast ${ratio.toFixed(2)}:1`);
  }, [ratio, onStatusChange]);

  const handleSwap = () => {
    setFg(bg);
    setBg(fg);
    setFgDraft(bg);
    setBgDraft(fg);
  };

  const aaNormal = ratio >= 4.5;
  const aaaNormal = ratio >= 7.0;
  const aaLarge = ratio >= 3.0;
  const aaaLarge = ratio >= 4.5;
  const aaUi = ratio >= 3.0;

  return (
    <div className="space-y-4">
      <PanelCard padding="p-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
          <div>
            <FieldLabel>Foreground (Text) Color</FieldLabel>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={fg}
                onChange={(e) => {
                  const norm = normalizeHex(e.target.value) ?? e.target.value;
                  setFg(norm);
                  setFgDraft(norm);
                }}
                className="w-10 h-10 rounded-lg border cursor-pointer bg-transparent p-0.5 shrink-0"
                style={{ borderColor: 'var(--border-hairline)' }}
                aria-label="Foreground color"
              />
              <input
                type="text"
                value={fgDraft}
                onChange={(e) => {
                  setFgDraft(e.target.value);
                  const norm = normalizeHex(e.target.value);
                  if (norm) setFg(norm);
                }}
                className="w-full h-10 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg border text-[13px] font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-raised)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
            title="Swap colors"
          >
            <ArrowLeftRight size={14} />
            <span>Swap</span>
          </button>

          <div>
            <FieldLabel>Background Color</FieldLabel>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={bg}
                onChange={(e) => {
                  const norm = normalizeHex(e.target.value) ?? e.target.value;
                  setBg(norm);
                  setBgDraft(norm);
                }}
                className="w-10 h-10 rounded-lg border cursor-pointer bg-transparent p-0.5 shrink-0"
                style={{ borderColor: 'var(--border-hairline)' }}
                aria-label="Background color"
              />
              <input
                type="text"
                value={bgDraft}
                onChange={(e) => {
                  setBgDraft(e.target.value);
                  const norm = normalizeHex(e.target.value);
                  if (norm) setBg(norm);
                }}
                className="w-full h-10 px-3 rounded-lg border font-mono-code text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>
        </div>
      </PanelCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <PanelCard padding="p-5" className="flex flex-col justify-between space-y-4">
          <div>
            <div className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
              WCAG 2.1 Contrast Ratio
            </div>
            <div className="text-[40px] font-bold tabular-nums leading-tight mt-1" style={{ color: 'var(--text-primary)' }}>
              {ratio.toFixed(2)} : 1
            </div>
          </div>

          <div className="space-y-2">
            <Badge pass={aaNormal} label="AA Normal Text (4.5:1)" />
            <Badge pass={aaaNormal} label="AAA Normal Text (7.0:1)" />
            <Badge pass={aaLarge} label="AA Large Text (3.0:1)" />
            <Badge pass={aaaLarge} label="AAA Large Text (4.5:1)" />
            <Badge pass={aaUi} label="AA UI Components (3.0:1)" />
          </div>
        </PanelCard>

        <PanelCard padding="p-0" className="lg:col-span-2 overflow-hidden flex flex-col">
          <div
            className="px-4 py-2.5 border-b text-[12px] font-medium"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
          >
            Live Readability Preview
          </div>
          <div className="flex-1 p-6 space-y-5" style={{ backgroundColor: bg, color: fg }}>
            <div>
              <div className="text-[12px] opacity-75 mb-1">Large Text (24px / 18pt bold)</div>
              <h2 className="text-[24px] font-bold leading-snug">
                The quick brown fox jumps over the lazy dog.
              </h2>
            </div>

            <div>
              <div className="text-[12px] opacity-75 mb-1">Normal Body Text (16px regular)</div>
              <p className="text-[16px] leading-relaxed">
                Accessible contrast ensures text remains legible across displays, lighting conditions, and visual impairments. Aim for at least 4.5:1 for body copy.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span
                className="inline-flex items-center px-4 py-2 rounded-lg text-[14px] font-semibold"
                style={{ border: `2px solid ${fg}` }}
              >
                Outlined Button
              </span>
              <span
                className="inline-flex items-center px-4 py-2 rounded-lg text-[14px] font-semibold"
                style={{ backgroundColor: fg, color: bg }}
              >
                Inverted Badge
              </span>
            </div>
          </div>
        </PanelCard>
      </div>
    </div>
  );
};
