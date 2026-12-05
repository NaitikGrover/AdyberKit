import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Plus, Shuffle, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

interface ColorStop {
  id: string;
  color: string;
  position: number;
}

type GradientType = 'linear' | 'radial' | 'conic';

const PRESETS: { name: string; type: GradientType; angle: number; stops: Omit<ColorStop, 'id'>[] }[] = [
  {
    name: 'Oceanic',
    type: 'linear',
    angle: 135,
    stops: [
      { color: '#2563EB', position: 0 },
      { color: '#06B6D4', position: 100 },
    ],
  },
  {
    name: 'Sunset',
    type: 'linear',
    angle: 120,
    stops: [
      { color: '#F97316', position: 0 },
      { color: '#EC4899', position: 50 },
      { color: '#8B5CF6', position: 100 },
    ],
  },
  {
    name: 'Emerald',
    type: 'radial',
    angle: 90,
    stops: [
      { color: '#34D399', position: 0 },
      { color: '#065F46', position: 100 },
    ],
  },
  {
    name: 'Prism',
    type: 'conic',
    angle: 45,
    stops: [
      { color: '#3B82F6', position: 0 },
      { color: '#EC4899', position: 50 },
      { color: '#3B82F6', position: 100 },
    ],
  },
];

let nextId = 10;
const makeId = () => `stop-${++nextId}`;

export const GradientGenerator: React.FC<ToolProps> = ({ onStatusChange }) => {
  const [type, setType] = useState<GradientType>('linear');
  const [angle, setAngle] = useState(135);
  const [radialShape, setRadialShape] = useState<'circle' | 'ellipse'>('circle');
  const [stops, setStops] = useState<ColorStop[]>([
    { id: 's1', color: '#2563EB', position: 0 },
    { id: 's2', color: '#06B6D4', position: 100 },
  ]);

  const sortedStops = useMemo(
    () => [...stops].sort((a, b) => a.position - b.position),
    [stops],
  );

  const gradientValue = useMemo(() => {
    const stopStr = sortedStops.map((s) => `${s.color} ${s.position}%`).join(', ');
    if (type === 'linear') return `linear-gradient(${angle}deg, ${stopStr})`;
    if (type === 'radial') return `radial-gradient(${radialShape} at center, ${stopStr})`;
    return `conic-gradient(from ${angle}deg at center, ${stopStr})`;
  }, [type, angle, radialShape, sortedStops]);

  const cssSnippet = `background: ${gradientValue};`;

  useEffect(() => {
    onStatusChange?.(`${type} · ${stops.length} stops`);
  }, [type, stops.length, onStatusChange]);

  const addStop = () => {
    const mid = Math.round(50);
    setStops((prev) => [...prev, { id: makeId(), color: '#8B5CF6', position: mid }]);
  };

  const removeStop = (id: string) => {
    if (stops.length <= 2) return;
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  const reverseStops = () => {
    setStops((prev) =>
      prev.map((s) => ({ ...s, position: 100 - s.position })),
    );
  };

  const randomize = () => {
    const randHex = () =>
      `#${Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .padStart(6, '0')
        .toUpperCase()}`;
    setAngle(Math.floor(Math.random() * 360));
    setStops([
      { id: makeId(), color: randHex(), position: 0 },
      { id: makeId(), color: randHex(), position: 100 },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <PanelCard padding="p-4" className="space-y-4">
          <div>
            <FieldLabel>Gradient Type</FieldLabel>
            <div
              className="grid grid-cols-3 rounded-lg p-1 border"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              {(['linear', 'radial', 'conic'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className="h-8 rounded-md text-[12px] font-medium capitalize cursor-pointer transition-colors"
                  style={
                    type === t
                      ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {type !== 'radial' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <FieldLabel>{type === 'linear' ? 'Angle' : 'Start Angle'}</FieldLabel>
                <span className="font-mono-code text-[12px] tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {angle}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          ) : (
            <div>
              <FieldLabel>Radial Shape</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {(['circle', 'ellipse'] as const).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => setRadialShape(shape)}
                    className="h-8 rounded-lg border text-[12px] font-medium capitalize cursor-pointer"
                    style={
                      radialShape === shape
                        ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                        : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }
                    }
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <FieldLabel>Color Stops</FieldLabel>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={reverseStops}
                  className="inline-flex items-center gap-1 h-7 px-2 rounded-md border text-[11px] font-medium cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
                  title="Reverse stops"
                >
                  <ArrowLeftRight size={11} />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={addStop}
                  className="inline-flex items-center gap-1 h-7 px-2 rounded-md border text-[11px] font-medium cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <Plus size={12} />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {stops.map((stop) => (
                <div
                  key={stop.id}
                  className="flex items-center gap-2 p-2 rounded-lg border"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <input
                    type="color"
                    value={stop.color}
                    onChange={(e) =>
                      setStops((prev) =>
                        prev.map((s) => (s.id === stop.id ? { ...s, color: e.target.value.toUpperCase() } : s)),
                      )
                    }
                    className="w-7 h-7 rounded border cursor-pointer bg-transparent p-0 shrink-0"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                  <input
                    type="text"
                    value={stop.color}
                    onChange={(e) =>
                      setStops((prev) =>
                        prev.map((s) => (s.id === stop.id ? { ...s, color: e.target.value } : s)),
                      )
                    }
                    className="w-20 h-7 px-2 rounded border font-mono-code text-[12px] outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={stop.position}
                    onChange={(e) =>
                      setStops((prev) =>
                        prev.map((s) => (s.id === stop.id ? { ...s, position: Number(e.target.value) } : s)),
                      )
                    }
                    className="flex-1 accent-[var(--accent)]"
                  />
                  <span className="font-mono-code text-[11px] tabular-nums w-8 text-right" style={{ color: 'var(--text-muted)' }}>
                    {stop.position}%
                  </span>
                  <button
                    type="button"
                    onClick={() => removeStop(stop.id)}
                    disabled={stops.length <= 2}
                    className="p-1 rounded cursor-pointer disabled:opacity-30"
                    style={{ color: 'var(--text-muted)' }}
                    title="Remove stop"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t flex flex-wrap items-center gap-1.5" style={{ borderColor: 'var(--border-hairline)' }}>
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setType(preset.type);
                  setAngle(preset.angle);
                  setStops(preset.stops.map((s) => ({ ...s, id: makeId() })));
                }}
                className="h-7 px-2.5 rounded-md border text-[11px] font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {preset.name}
              </button>
            ))}
            <button
              type="button"
              onClick={randomize}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Shuffle size={11} />
              <span>Random</span>
            </button>
          </div>
        </PanelCard>

        <div className="lg:col-span-2 space-y-4">
          <PanelCard padding="p-0" className="overflow-hidden">
            <div
              className="w-full min-h-[340px] rounded-xl"
              style={{ background: gradientValue }}
            />
          </PanelCard>

          <PanelCard padding="p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Generated CSS
              </span>
              <CopyButton text={cssSnippet} label="Copy CSS" />
            </div>
            <pre
              className="p-3 rounded-lg border font-mono-code text-[12px] overflow-x-auto m-0"
              style={{
                backgroundColor: 'var(--bg-raised)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {cssSnippet}
            </pre>
          </PanelCard>
        </div>
      </div>
    </div>
  );
};
