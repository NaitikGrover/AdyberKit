import { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function playChime() {
  try {
    const ctx = new AudioContext();
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
    setTimeout(() => {
      void ctx.close();
    }, 1200);
  } catch {
    // Ignore audio context blocked errors
  }
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatMs(ms: number): string {
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function PomodoroTimerTool({
  defaultMode = 'pomodoro',
}: ToolProps & { defaultMode?: 'pomodoro' | 'stopwatch' }) {
  const [mode, setMode] = useState<'pomodoro' | 'stopwatch'>(defaultMode);

  // Pomodoro / Countdown
  const [focusMins, setFocusMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Stopwatch
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const swStartRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playChime();
          const nextPhase = phase === 'focus' ? 'break' : 'focus';
          setPhase(nextPhase);
          setRunning(false);
          return (nextPhase === 'focus' ? focusMins : breakMins) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase, focusMins, breakMins]);

  useEffect(() => {
    if (!swRunning) return;
    swStartRef.current = performance.now() - swMs;
    const id = window.setInterval(() => {
      setSwMs(performance.now() - swStartRef.current);
    }, 30);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const applyPreset = (f: number, b: number, nextPhase: 'focus' | 'break') => {
    setRunning(false);
    setFocusMins(f);
    setBreakMins(b);
    setPhase(nextPhase);
    setSecondsLeft((nextPhase === 'focus' ? f : b) * 60);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5">
        {(
          [
            { id: 'pomodoro', label: 'Pomodoro & Timer' },
            { id: 'stopwatch', label: 'Stopwatch & Laps' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMode(t.id)}
            className="h-8 px-3.5 rounded-lg text-[12px] font-medium border cursor-pointer"
            style={
              mode === t.id
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {mode === 'pomodoro' ? (
        <PanelCard className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => applyPreset(focusMins, breakMins, 'focus')}
                className="h-7 px-3 rounded-md text-[12px] font-medium border cursor-pointer"
                style={
                  phase === 'focus'
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
                }
              >
                Focus ({focusMins}m)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(focusMins, breakMins, 'break')}
                className="h-7 px-3 rounded-md text-[12px] font-medium border cursor-pointer"
                style={
                  phase === 'break'
                    ? { backgroundColor: 'var(--positive-soft)', color: 'var(--positive)', borderColor: 'var(--positive)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
                }
              >
                Break ({breakMins}m)
              </button>
            </div>
            <button
              type="button"
              onClick={playChime}
              className="h-7 px-2.5 rounded-md text-[12px] border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              Test Chime
            </button>
          </div>

          <div className="py-6 text-center">
            <div className="font-mono-code text-6xl font-semibold tabular-nums tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {formatClock(secondsLeft)}
            </div>
            <p className="text-[12px] uppercase tracking-wider mt-2" style={{ color: 'var(--text-muted)' }}>
              {phase === 'focus' ? 'Focus Session' : 'Break Interval'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 h-9 px-5 rounded-lg text-[13px] font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {running ? <Pause size={15} /> : <Play size={15} />}
              <span>{running ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={() => applyPreset(focusMins, breakMins, phase)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <FieldLabel>Focus Minutes</FieldLabel>
              <input
                type="number"
                min={1}
                max={120}
                value={focusMins}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setFocusMins(val);
                  if (phase === 'focus' && !running) setSecondsLeft(val * 60);
                }}
                className="w-full h-9 px-3 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <FieldLabel>Break Minutes</FieldLabel>
              <input
                type="number"
                min={1}
                max={60}
                value={breakMins}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setBreakMins(val);
                  if (phase === 'break' && !running) setSecondsLeft(val * 60);
                }}
                className="w-full h-9 px-3 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>
        </PanelCard>
      ) : (
        <PanelCard className="space-y-4">
          <div className="py-6 text-center">
            <div className="font-mono-code text-5xl font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
              {formatMs(swMs)}
            </div>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setSwRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 h-9 px-5 rounded-lg text-[13px] font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {swRunning ? <Pause size={15} /> : <Play size={15} />}
              <span>{swRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={() => setLaps((prev) => [swMs, ...prev])}
              disabled={!swRunning && swMs === 0}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] border cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <Flag size={14} />
              <span>Lap</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSwRunning(false);
                setSwMs(0);
                setLaps([]);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>
          {laps.length > 0 && (
            <div className="divide-y rounded-lg border max-h-56 overflow-y-auto" style={{ borderColor: 'var(--border-hairline)' }}>
              {laps.map((lap, idx) => (
                <div key={idx} className="flex items-center justify-between px-3 py-2 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Lap {laps.length - idx}</span>
                  <span className="font-mono-code tabular-nums">{formatMs(lap)}</span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      )}
    </div>
  );
}

export function createTimerTool(defaultMode: 'pomodoro' | 'stopwatch') {
  return function ParameterizedTimerTool(props: ToolProps) {
    return <PomodoroTimerTool {...props} defaultMode={defaultMode} />;
  };
}
