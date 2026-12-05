import { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

type Tab = 'tone' | 'noise' | 'metronome';
type WaveType = 'sine' | 'square' | 'sawtooth' | 'triangle';
type NoiseType = 'white' | 'pink' | 'brown';

export function ToneNoiseTool({
  defaultTab = 'tone',
}: ToolProps & { defaultTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(defaultTab);

  // Tone state
  const [freq, setFreq] = useState(440);
  const [wave, setWave] = useState<WaveType>('sine');
  const [volume, setVolume] = useState(0.25);
  const [tonePlaying, setTonePlaying] = useState(false);

  // Noise state
  const [noiseType, setNoiseType] = useState<NoiseType>('white');
  const [noisePlaying, setNoisePlaying] = useState(false);

  // Metronome state
  const [bpm, setBpm] = useState(120);
  const [metroPlaying, setMetroPlaying] = useState(false);
  const [beat, setBeat] = useState(0);

  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const noiseNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const metroTimerRef = useRef<number | null>(null);

  const stopAll = () => {
    try {
      oscRef.current?.stop();
      oscRef.current?.disconnect();
    } catch {
      // ignore
    }
    oscRef.current = null;
    try {
      noiseNodeRef.current?.stop();
      noiseNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    noiseNodeRef.current = null;
    if (metroTimerRef.current !== null) {
      window.clearInterval(metroTimerRef.current);
      metroTimerRef.current = null;
    }
    setTonePlaying(false);
    setNoisePlaying(false);
    setMetroPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopAll();
      void ctxRef.current?.close();
    };
  }, []);

  const ensureCtx = () => {
    if (!ctxRef.current) ctxRef.current = new AudioContext();
    if (ctxRef.current.state === 'suspended') void ctxRef.current.resume();
    return ctxRef.current;
  };

  const toggleTone = () => {
    if (tonePlaying) {
      stopAll();
      return;
    }
    stopAll();
    const ctx = ensureCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    oscRef.current = osc;
    gainRef.current = gain;
    setTonePlaying(true);
  };

  useEffect(() => {
    if (oscRef.current) {
      oscRef.current.frequency.value = freq;
      oscRef.current.type = wave;
    }
    if (gainRef.current) {
      gainRef.current.gain.value = volume;
    }
  }, [freq, wave, volume]);

  const toggleNoise = () => {
    if (noisePlaying) {
      stopAll();
      return;
    }
    stopAll();
    const ctx = ensureCtx();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (noiseType === 'white') {
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    } else if (noiseType === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * w) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    noiseNodeRef.current = src;
    gainRef.current = gain;
    setNoisePlaying(true);
  };

  const toggleMetronome = () => {
    if (metroPlaying) {
      stopAll();
      return;
    }
    stopAll();
    const ctx = ensureCtx();
    let count = 0;
    const click = () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isDownbeat = count % 4 === 0;
      osc.frequency.value = isDownbeat ? 1000 : 720;
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
      setBeat((count % 4) + 1);
      count++;
    };
    click();
    metroTimerRef.current = window.setInterval(click, (60 / bpm) * 1000);
    setMetroPlaying(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5">
        {(
          [
            { id: 'tone', label: 'Tone Generator' },
            { id: 'noise', label: 'Noise Generator' },
            { id: 'metronome', label: 'Metronome' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              stopAll();
              setTab(t.id);
            }}
            className="h-8 px-3.5 rounded-lg text-[12px] font-medium border cursor-pointer"
            style={
              tab === t.id
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'tone' && (
        <PanelCard className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Frequency: {freq} Hz</FieldLabel>
              <input type="range" min={60} max={2000} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <FieldLabel>Volume: {Math.round(volume * 100)}%</FieldLabel>
              <input type="range" min={0.02} max={0.8} step={0.02} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['sine', 'square', 'sawtooth', 'triangle'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWave(w)}
                className="h-8 px-3 rounded-lg text-[12px] font-medium border capitalize cursor-pointer"
                style={
                  wave === w
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
                }
              >
                {w}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleTone}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer"
            style={{ backgroundColor: tonePlaying ? 'var(--negative)' : 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {tonePlaying ? <Square size={14} /> : <Volume2 size={14} />}
            <span>{tonePlaying ? 'Stop Tone' : 'Play Tone'}</span>
          </button>
        </PanelCard>
      )}

      {tab === 'noise' && (
        <PanelCard className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['white', 'pink', 'brown'] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setNoiseType(n);
                  if (noisePlaying) stopAll();
                }}
                className="h-8 px-3.5 rounded-lg text-[12px] font-medium border capitalize cursor-pointer"
                style={
                  noiseType === n
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
                }
              >
                {n} Noise
              </button>
            ))}
          </div>
          <div>
            <FieldLabel>Volume: {Math.round(volume * 100)}%</FieldLabel>
            <input type="range" min={0.02} max={0.8} step={0.02} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full" />
          </div>
          <button
            type="button"
            onClick={toggleNoise}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer"
            style={{ backgroundColor: noisePlaying ? 'var(--negative)' : 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {noisePlaying ? <Square size={14} /> : <Volume2 size={14} />}
            <span>{noisePlaying ? 'Stop Noise' : `Play ${noiseType} Noise`}</span>
          </button>
        </PanelCard>
      )}

      {tab === 'metronome' && (
        <PanelCard className="space-y-4">
          <div>
            <FieldLabel>Tempo: {bpm} BPM</FieldLabel>
            <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full" />
          </div>
          <div className="flex items-center gap-3">
            {[1, 2, 3, 4].map((b) => (
              <div
                key={b}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-mono-code font-semibold border transition-colors"
                style={
                  metroPlaying && beat === b
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-muted)', borderColor: 'var(--border-hairline)' }
                }
              >
                {b}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleMetronome}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer"
            style={{ backgroundColor: metroPlaying ? 'var(--negative)' : 'var(--accent)', color: 'var(--accent-text)' }}
          >
            {metroPlaying ? <Square size={14} /> : <Volume2 size={14} />}
            <span>{metroPlaying ? 'Stop Metronome' : 'Start Metronome'}</span>
          </button>
        </PanelCard>
      )}
    </div>
  );
}
