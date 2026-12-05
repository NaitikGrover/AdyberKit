import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';
import { encodeAudioBufferToWav, triggerBlobDownload } from './audioUtils';

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477], A: [697, 1633],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477], B: [770, 1633],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477], C: [852, 1633],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477], D: [941, 1633],
};

export function FrequencySweepTool({ onStatusChange }: ToolProps) {
  const [startHz, setStartHz] = useState(100);
  const [endHz, setEndHz] = useState(4000);
  const [duration, setDuration] = useState(4);
  const [curve, setCurve] = useState<'linear' | 'exponential'>('exponential');
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  const stop = () => {
    try { oscRef.current?.stop(); } catch { /* ignore */ }
    oscRef.current = null;
    setPlaying(false);
  };

  useEffect(() => () => stop(), []);

  const play = async () => {
    if (playing) { stop(); return; }
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') await ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    osc.frequency.setValueAtTime(Math.max(20, startHz), ctx.currentTime);
    if (curve === 'exponential') {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), ctx.currentTime + duration);
    } else {
      osc.frequency.linearRampToValueAtTime(Math.max(20, endHz), ctx.currentTime + duration);
    }
    osc.connect(gain).connect(ctx.destination);
    osc.onended = () => setPlaying(false);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    oscRef.current = osc;
    setPlaying(true);
  };

  const exportWav = async () => {
    const sr = 44100;
    const offline = new OfflineAudioContext(1, Math.floor(sr * duration), sr);
    const osc = offline.createOscillator();
    const gain = offline.createGain();
    gain.gain.value = 0.5;
    osc.frequency.setValueAtTime(Math.max(20, startHz), 0);
    if (curve === 'exponential') osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), duration);
    else osc.frequency.linearRampToValueAtTime(Math.max(20, endHz), duration);
    osc.connect(gain).connect(offline.destination);
    osc.start(0);
    const rendered = await offline.startRendering();
    triggerBlobDownload(encodeAudioBufferToWav(rendered), `sweep-${startHz}-${endHz}hz.wav`);
    onStatusChange?.(`Exported ${duration}s frequency sweep WAV`);
  };

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <FieldLabel>Start Frequency (Hz)</FieldLabel>
          <input type="number" min={20} max={20000} value={startHz} onChange={(e) => setStartHz(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div>
          <FieldLabel>End Frequency (Hz)</FieldLabel>
          <input type="number" min={20} max={20000} value={endHz} onChange={(e) => setEndHz(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
        <div>
          <FieldLabel>Duration (seconds)</FieldLabel>
          <input type="number" min={1} max={30} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {(['exponential', 'linear'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCurve(c)}
            className="h-8 px-3 rounded-lg border text-[12px] capitalize cursor-pointer"
            style={curve === c ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}
          >
            {c}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void play()}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg border text-[12px] font-medium cursor-pointer"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        >
          {playing ? <Square size={13} /> : <Play size={13} />}
          <span>{playing ? 'Stop' : 'Play Sweep'}</span>
        </button>
        <DownloadButton onClick={() => void exportWav()} label="Export WAV" />
      </div>
    </PanelCard>
  );
}

export function BinauralBeatsTool() {
  const [baseHz, setBaseHz] = useState(200);
  const [beatHz, setBeatHz] = useState(10);
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<OscillatorNode[]>([]);

  const stop = () => {
    nodesRef.current.forEach((n) => { try { n.stop(); } catch { /* ignore */ } });
    nodesRef.current = [];
    setPlaying(false);
  };

  useEffect(() => () => stop(), []);

  const toggle = async () => {
    if (playing) { stop(); return; }
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') await ctx.resume();

    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    const gain = ctx.createGain();
    gain.gain.value = 0.2;
    panL.pan.value = -1;
    panR.pan.value = 1;
    oscL.frequency.value = baseHz;
    oscR.frequency.value = baseHz + beatHz;
    oscL.connect(panL).connect(gain).connect(ctx.destination);
    oscR.connect(panR).connect(gain).connect(ctx.destination);
    oscL.start();
    oscR.start();
    nodesRef.current = [oscL, oscR];
    setPlaying(true);
  };

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <FieldLabel>Carrier Frequency (Left Ear): {baseHz} Hz</FieldLabel>
          <input type="range" min={80} max={500} value={baseHz} onChange={(e) => setBaseHz(Number(e.target.value))} className="w-full" />
        </div>
        <div>
          <FieldLabel>Beat Offset (Right − Left): {beatHz} Hz</FieldLabel>
          <input type="range" min={1} max={40} value={beatHz} onChange={(e) => setBeatHz(Number(e.target.value))} className="w-full" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ['Delta (2 Hz)', 2],
          ['Theta (6 Hz)', 6],
          ['Alpha (10 Hz)', 10],
          ['Beta (20 Hz)', 20],
          ['Gamma (40 Hz)', 40],
        ].map(([label, hz]) => (
          <button
            key={label}
            type="button"
            onClick={() => setBeatHz(Number(hz))}
            className="h-7 px-2.5 rounded-md border text-[11px] cursor-pointer"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => void toggle()}
        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
      >
        {playing ? <Square size={14} /> : <Play size={14} />}
        <span>{playing ? 'Stop Binaural Audio' : 'Play Binaural Beats (Headphones Recommended)'}</span>
      </button>
    </PanelCard>
  );
}

export function DtmfGeneratorTool() {
  const [sequence, setSequence] = useState('');
  const ctxRef = useRef<AudioContext | null>(null);

  const playKey = async (key: string) => {
    const pair = DTMF_FREQS[key];
    if (!pair) return;
    setSequence((s) => s + key);
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') await ctx.resume();
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0.2;
    o1.frequency.value = pair[0];
    o2.frequency.value = pair[1];
    o1.connect(g);
    o2.connect(g);
    g.connect(ctx.destination);
    o1.start();
    o2.start();
    o1.stop(ctx.currentTime + 0.18);
    o2.stop(ctx.currentTime + 0.18);
  };

  return (
    <PanelCard className="space-y-4">
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
        <span className="font-mono text-[15px]" style={{ color: 'var(--text-primary)' }}>{sequence || 'Tap keypad to dial...'}</span>
        <button type="button" onClick={() => setSequence('')} className="text-[12px] underline cursor-pointer" style={{ color: 'var(--text-muted)' }}>Clear</button>
      </div>
      <div className="grid grid-cols-4 gap-2 max-w-xs">
        {Object.keys(DTMF_FREQS).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => void playKey(k)}
            className="h-12 rounded-lg border font-mono text-[15px] font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            {k}
          </button>
        ))}
      </div>
    </PanelCard>
  );
}
