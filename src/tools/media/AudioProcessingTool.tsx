import { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';
import {
  cloneAudioBuffer,
  computePeakAndRmsDb,
  encodeAudioBufferToWav,
  timeStretchBuffer,
  triggerBlobDownload,
} from './audioUtils';

export type AudioToolMode =
  | 'inspector'
  | 'waveform'
  | 'spectrogram'
  | 'volume'
  | 'fade'
  | 'speed'
  | 'tempo'
  | 'pitch'
  | 'reverse'
  | 'normalize'
  | 'silence'
  | 'mono'
  | 'convert'
  | 'joiner';

export function AudioProcessingTool({
  initialFile,
  onStatusChange,
  mode,
}: ToolProps & { mode: AudioToolMode }) {
  const [files, setFiles] = useState<File[]>([]);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [joinedBuffers, setJoinedBuffers] = useState<AudioBuffer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  // Parameters
  const [gainDb, setGainDb] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(1.5);
  const [fadeOutSec, setFadeOutSec] = useState(1.5);
  const [rate, setRate] = useState(1.25);
  const [semitones, setSemitones] = useState(2);
  const [targetDb, setTargetDb] = useState(-1);
  const [silenceDb, setSilenceDb] = useState(-45);
  const [waveColor, setWaveColor] = useState('#38bdf8');
  const [bgColor, setBgColor] = useState('#111827');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);

  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = new AudioContext();
    return ctxRef.current;
  };

  const stopPlay = () => {
    try {
      srcRef.current?.stop();
    } catch {
      // ignore
    }
    srcRef.current = null;
    setPlaying(false);
  };

  const loadFiles = async (incoming: File[]) => {
    setError(null);
    stopPlay();
    try {
      const ctx = getCtx();
      if (mode === 'joiner') {
        const decodedList = await Promise.all(
          incoming.map(async (f) => ctx.decodeAudioData(await f.arrayBuffer()))
        );
        setFiles((prev) => [...prev, ...incoming]);
        setJoinedBuffers((prev) => [...prev, ...decodedList]);
        onStatusChange?.(`Added ${incoming.length} audio clip(s)`);
      } else {
        const f = incoming[0];
        if (!f) return;
        const decoded = await ctx.decodeAudioData(await f.arrayBuffer());
        setFiles([f]);
        setBuffer(decoded);
        onStatusChange?.(`Loaded ${f.name} (${decoded.duration.toFixed(1)}s)`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio file.');
    }
  };

  useEffect(() => {
    if (initialFile && initialFile.type.startsWith('audio/')) {
      void loadFiles([initialFile]);
    }
    return () => stopPlay();
  }, [initialFile]);

  // Draw waveform or spectrogram
  useEffect(() => {
    if (!buffer || (mode !== 'waveform' && mode !== 'spectrogram' && mode !== 'inspector')) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 960;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const data = buffer.getChannelData(0);
    if (mode === 'spectrogram') {
      // Simple STFT-like energy bands using DFT slices
      const cols = 160;
      const rows = 48;
      const step = Math.max(1, Math.floor(data.length / cols));
      const win = 256;
      const colW = canvas.width / cols;
      const rowH = canvas.height / rows;
      for (let c = 0; c < cols; c++) {
        const start = Math.min(data.length - win, c * step);
        if (start < 0) continue;
        for (let r = 0; r < rows; r++) {
          const freqBin = r + 1;
          let re = 0;
          let im = 0;
          for (let n = 0; n < win; n += 2) {
            const angle = (2 * Math.PI * freqBin * n) / win;
            const s = data[start + n] || 0;
            re += s * Math.cos(angle);
            im -= s * Math.sin(angle);
          }
          const mag = Math.min(1, Math.sqrt(re * re + im * im) / 24);
          const hue = 240 - mag * 200;
          const light = 10 + mag * 55;
          ctx.fillStyle = `hsl(${hue}, 90%, ${light}%)`;
          ctx.fillRect(c * colW, canvas.height - (r + 1) * rowH, colW + 1, rowH + 1);
        }
      }
      return;
    }

    // Waveform
    const mid = canvas.height / 2;
    const step = Math.max(1, Math.floor(data.length / canvas.width));
    ctx.fillStyle = waveColor;
    for (let x = 0; x < canvas.width; x++) {
      let min = 1;
      let max = -1;
      const offset = x * step;
      for (let i = 0; i < step && offset + i < data.length; i++) {
        const v = data[offset + i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const y1 = mid + min * mid * 0.9;
      const y2 = mid + max * mid * 0.9;
      ctx.fillRect(x, y1, 1, Math.max(1, y2 - y1));
    }
  }, [buffer, mode, waveColor, bgColor]);

  const buildProcessedBuffer = async (): Promise<AudioBuffer | null> => {
    const ctx = getCtx();
    if (mode === 'joiner') {
      if (joinedBuffers.length === 0) return null;
      const sampleRate = joinedBuffers[0].sampleRate;
      const channels = Math.max(...joinedBuffers.map((b) => b.numberOfChannels));
      const totalLen = joinedBuffers.reduce((acc, b) => acc + b.length, 0);
      const out = ctx.createBuffer(channels, Math.max(1, totalLen), sampleRate);
      let offset = 0;
      for (const b of joinedBuffers) {
        for (let ch = 0; ch < channels; ch++) {
          const srcData = b.getChannelData(Math.min(ch, b.numberOfChannels - 1));
          out.getChannelData(ch).set(srcData, offset);
        }
        offset += b.length;
      }
      return out;
    }

    if (!buffer) return null;

    if (mode === 'volume') {
      const mul = Math.pow(10, gainDb / 20);
      const out = cloneAudioBuffer(ctx, buffer);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const inp = buffer.getChannelData(ch);
        const dst = out.getChannelData(ch);
        for (let i = 0; i < inp.length; i++) dst[i] = Math.max(-1, Math.min(1, inp[i] * mul));
      }
      return out;
    }

    if (mode === 'fade') {
      const out = cloneAudioBuffer(ctx, buffer);
      const inSamples = Math.min(buffer.length, Math.floor(fadeInSec * buffer.sampleRate));
      const outSamples = Math.min(buffer.length, Math.floor(fadeOutSec * buffer.sampleRate));
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const inp = buffer.getChannelData(ch);
        const dst = out.getChannelData(ch);
        for (let i = 0; i < inp.length; i++) {
          let g = 1;
          if (inSamples > 0 && i < inSamples) g *= i / inSamples;
          if (outSamples > 0 && i > inp.length - outSamples) g *= (inp.length - i) / outSamples;
          dst[i] = inp[i] * g;
        }
      }
      return out;
    }

    if (mode === 'reverse') {
      const out = cloneAudioBuffer(ctx, buffer);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const inp = buffer.getChannelData(ch);
        const dst = out.getChannelData(ch);
        for (let i = 0; i < inp.length; i++) dst[i] = inp[inp.length - 1 - i];
      }
      return out;
    }

    if (mode === 'normalize') {
      const { peakDb } = computePeakAndRmsDb(buffer);
      const gain = isFinite(peakDb) ? Math.pow(10, (targetDb - peakDb) / 20) : 1;
      const out = cloneAudioBuffer(ctx, buffer);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const inp = buffer.getChannelData(ch);
        const dst = out.getChannelData(ch);
        for (let i = 0; i < inp.length; i++) dst[i] = Math.max(-1, Math.min(1, inp[i] * gain));
      }
      return out;
    }

    if (mode === 'mono') {
      const out = cloneAudioBuffer(ctx, buffer, buffer.length, 1);
      const dst = out.getChannelData(0);
      for (let i = 0; i < buffer.length; i++) {
        let sum = 0;
        for (let ch = 0; ch < buffer.numberOfChannels; ch++) sum += buffer.getChannelData(ch)[i];
        dst[i] = sum / buffer.numberOfChannels;
      }
      return out;
    }

    if (mode === 'silence') {
      const thresh = Math.pow(10, silenceDb / 20);
      const win = Math.max(1, Math.floor(buffer.sampleRate * 0.02));
      const keepFlags: boolean[] = [];
      for (let start = 0; start < buffer.length; start += win) {
        let max = 0;
        const end = Math.min(buffer.length, start + win);
        for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
          const d = buffer.getChannelData(ch);
          for (let i = start; i < end; i++) {
            const v = Math.abs(d[i]);
            if (v > max) max = v;
          }
        }
        keepFlags.push(max >= thresh);
      }
      const totalKept = keepFlags.reduce((acc, k, idx) => {
        if (!k) return acc;
        const start = idx * win;
        const end = Math.min(buffer.length, start + win);
        return acc + (end - start);
      }, 0);
      const out = cloneAudioBuffer(ctx, buffer, Math.max(1, totalKept));
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const inp = buffer.getChannelData(ch);
        const dst = out.getChannelData(ch);
        let writePos = 0;
        keepFlags.forEach((k, idx) => {
          if (!k) return;
          const start = idx * win;
          const end = Math.min(buffer.length, start + win);
          for (let i = start; i < end; i++) dst[writePos++] = inp[i];
        });
      }
      return out;
    }

    if (mode === 'speed') {
      const outLen = Math.max(1, Math.floor(buffer.length / rate));
      const offline = new OfflineAudioContext(buffer.numberOfChannels, outLen, buffer.sampleRate);
      const src = offline.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      src.connect(offline.destination);
      src.start(0);
      return offline.startRendering();
    }

    if (mode === 'tempo') {
      return timeStretchBuffer(ctx, buffer, rate);
    }

    if (mode === 'pitch') {
      const pitchFactor = Math.pow(2, semitones / 12);
      const stretched = timeStretchBuffer(ctx, buffer, 1 / pitchFactor);
      const outLen = Math.max(1, Math.floor(stretched.length / pitchFactor));
      const offline = new OfflineAudioContext(stretched.numberOfChannels, outLen, stretched.sampleRate);
      const src = offline.createBufferSource();
      src.buffer = stretched;
      src.playbackRate.value = pitchFactor;
      src.connect(offline.destination);
      src.start(0);
      return offline.startRendering();
    }

    return buffer;
  };

  const handlePreview = async () => {
    if (playing) {
      stopPlay();
      return;
    }
    const processed = await buildProcessedBuffer();
    if (!processed) return;
    const ctx = getCtx();
    if (ctx.state === 'suspended') await ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = processed;
    src.connect(ctx.destination);
    src.onended = () => setPlaying(false);
    src.start(0);
    srcRef.current = src;
    setPlaying(true);
  };

  const handleExportWav = async () => {
    const processed = await buildProcessedBuffer();
    if (!processed) return;
    const wav = encodeAudioBufferToWav(processed);
    const baseName = files[0]?.name.replace(/\.[^.]+$/, '') || 'audio';
    triggerBlobDownload(wav, `${baseName}-${mode}.wav`);
    onStatusChange?.(`Exported ${baseName}-${mode}.wav (${formatBytes(wav.size)})`);
  };

  const handleDownloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const baseName = files[0]?.name.replace(/\.[^.]+$/, '') || 'audio';
      triggerBlobDownload(blob, `${baseName}-${mode}.png`);
      onStatusChange?.(`Exported ${mode} PNG`);
    }, 'image/png');
  };

  const stats = buffer ? computePeakAndRmsDb(buffer) : null;

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="audio/*"
        multiple={mode === 'joiner'}
        onFiles={(incoming) => void loadFiles(incoming)}
        title={
          mode === 'joiner'
            ? `Drop audio files to concatenate (${joinedBuffers.length} loaded)`
            : files[0]
            ? `${files[0].name} (${formatBytes(files[0].size)})`
            : 'Drop an audio file (MP3, WAV, OGG, FLAC, M4A)'
        }
        subtitle="Decoded and processed locally with Web Audio API"
      />
      {error && <p className="text-[12px] text-[#ef4444]">{error}</p>}

      {mode === 'joiner' && joinedBuffers.length > 0 && (
        <PanelCard className="space-y-3">
          <div className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {joinedBuffers.length} clips · Total {joinedBuffers.reduce((a, b) => a + b.duration, 0).toFixed(2)}s
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handlePreview()}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {playing ? <Square size={13} /> : <Play size={13} />}
              <span>{playing ? 'Stop' : 'Preview Joined'}</span>
            </button>
            <DownloadButton onClick={() => void handleExportWav()} label="Export Joined WAV" />
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setJoinedBuffers([]);
              }}
              className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          </div>
        </PanelCard>
      )}

      {buffer && mode !== 'joiner' && (
        <PanelCard className="space-y-4">
          {mode === 'inspector' && stats && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[12px]">
              <div><div style={{ color: 'var(--text-muted)' }}>Duration</div><div className="font-mono" style={{ color: 'var(--text-primary)' }}>{buffer.duration.toFixed(2)} s</div></div>
              <div><div style={{ color: 'var(--text-muted)' }}>Sample Rate</div><div className="font-mono" style={{ color: 'var(--text-primary)' }}>{buffer.sampleRate} Hz</div></div>
              <div><div style={{ color: 'var(--text-muted)' }}>Channels</div><div className="font-mono" style={{ color: 'var(--text-primary)' }}>{buffer.numberOfChannels}</div></div>
              <div><div style={{ color: 'var(--text-muted)' }}>Peak Level</div><div className="font-mono" style={{ color: 'var(--text-primary)' }}>{isFinite(stats.peakDb) ? `${stats.peakDb.toFixed(2)} dBFS` : '-∞'}</div></div>
              <div><div style={{ color: 'var(--text-muted)' }}>RMS Level</div><div className="font-mono" style={{ color: 'var(--text-primary)' }}>{isFinite(stats.rmsDb) ? `${stats.rmsDb.toFixed(2)} dBFS` : '-∞'}</div></div>
              <div><div style={{ color: 'var(--text-muted)' }}>MIME Type</div><div className="font-mono" style={{ color: 'var(--text-primary)' }}>{files[0]?.type || 'audio/*'}</div></div>
            </div>
          )}

          {(mode === 'waveform' || mode === 'spectrogram' || mode === 'inspector') && (
            <canvas ref={canvasRef} className="w-full h-44 rounded-lg border" style={{ borderColor: 'var(--border-hairline)' }} />
          )}

          {mode === 'waveform' && (
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-primary)' }}>
                Wave Color <input type="color" value={waveColor} onChange={(e) => setWaveColor(e.target.value)} />
              </label>
              <label className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-primary)' }}>
                Background <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
              </label>
            </div>
          )}

          {mode === 'volume' && (
            <div>
              <FieldLabel>Gain: {gainDb >= 0 ? `+${gainDb}` : gainDb} dB</FieldLabel>
              <input type="range" min={-24} max={24} step={0.5} value={gainDb} onChange={(e) => setGainDb(Number(e.target.value))} className="w-full" />
            </div>
          )}

          {mode === 'fade' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>Fade In: {fadeInSec}s</FieldLabel>
                <input type="range" min={0} max={10} step={0.25} value={fadeInSec} onChange={(e) => setFadeInSec(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <FieldLabel>Fade Out: {fadeOutSec}s</FieldLabel>
                <input type="range" min={0} max={10} step={0.25} value={fadeOutSec} onChange={(e) => setFadeOutSec(Number(e.target.value))} className="w-full" />
              </div>
            </div>
          )}

          {(mode === 'speed' || mode === 'tempo') && (
            <div>
              <FieldLabel>{mode === 'speed' ? 'Playback Speed' : 'Tempo Multiplier'}: {rate.toFixed(2)}x</FieldLabel>
              <input type="range" min={0.5} max={2.0} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full" />
            </div>
          )}

          {mode === 'pitch' && (
            <div>
              <FieldLabel>Pitch Shift: {semitones >= 0 ? `+${semitones}` : semitones} semitones</FieldLabel>
              <input type="range" min={-12} max={12} step={1} value={semitones} onChange={(e) => setSemitones(Number(e.target.value))} className="w-full" />
            </div>
          )}

          {mode === 'normalize' && (
            <div>
              <FieldLabel>Target Peak Level: {targetDb} dBFS</FieldLabel>
              <input type="range" min={-12} max={0} step={0.5} value={targetDb} onChange={(e) => setTargetDb(Number(e.target.value))} className="w-full" />
            </div>
          )}

          {mode === 'silence' && (
            <div>
              <FieldLabel>Silence Threshold: {silenceDb} dBFS</FieldLabel>
              <input type="range" min={-70} max={-15} step={1} value={silenceDb} onChange={(e) => setSilenceDb(Number(e.target.value))} className="w-full" />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handlePreview()}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-medium cursor-pointer"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)', backgroundColor: 'var(--bg-raised)' }}
            >
              {playing ? <Square size={13} /> : <Volume2 size={13} />}
              <span>{playing ? 'Stop Preview' : 'Preview Audio'}</span>
            </button>

            {mode === 'waveform' || mode === 'spectrogram' ? (
              <DownloadButton onClick={handleDownloadCanvas} label="Download PNG" />
            ) : mode !== 'inspector' ? (
              <DownloadButton onClick={() => void handleExportWav()} label="Export WAV" />
            ) : null}
          </div>
        </PanelCard>
      )}
    </div>
  );
}
