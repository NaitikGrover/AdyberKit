import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard } from '../../components/ui/ToolPrimitives';

function encodeWav(buffer: AudioBuffer, startSample: number, endSample: number): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = Math.max(1, endSample - startSample);
  const dataLength = length * numChannels * 2;
  const ab = new ArrayBuffer(44 + dataLength);
  const view = new DataView(ab);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = startSample; i < endSample; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export function AudioTrimmerTool({ initialFile, onStatusChange }: ToolProps) {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [fileName, setFileName] = useState('audio');
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);

  const loadAudio = async (file: File) => {
    setError(null);
    stopPlayback();
    try {
      const ctx = ctxRef.current || new AudioContext();
      ctxRef.current = ctx;
      const arr = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      setAudioBuffer(decoded);
      setFileName(file.name.replace(/\.[^.]+$/, ''));
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(2)));
      onStatusChange?.(`Loaded ${file.name} (${decoded.duration.toFixed(1)}s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode audio file.');
    }
  };

  useEffect(() => {
    if (initialFile && initialFile.type.startsWith('audio/')) {
      void loadAudio(initialFile);
    }
  }, [initialFile]);

  const stopPlayback = () => {
    try {
      srcRef.current?.stop();
      srcRef.current?.disconnect();
    } catch {
      // ignore
    }
    srcRef.current = null;
    setPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      void ctxRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!audioBuffer || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const data = audioBuffer.getChannelData(0);
    const step = Math.ceil(data.length / width);
    const amp = height / 2;

    const startRatio = startSec / audioBuffer.duration;
    const endRatio = endSec / audioBuffer.duration;

    ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
    ctx.fillRect(startRatio * width, 0, (endRatio - startRatio) * width, height);

    ctx.fillStyle = '#3b82f6';
    for (let i = 0; i < width; i++) {
      let min = 1;
      let max = -1;
      for (let j = 0; j < step; j++) {
        const val = data[i * step + j] ?? 0;
        if (val < min) min = val;
        if (val > max) max = val;
      }
      const y = (1 + min) * amp;
      const h = Math.max(1, (max - min) * amp);
      ctx.fillRect(i, y, 1, h);
    }
  }, [audioBuffer, startSec, endSec]);

  const playSelection = () => {
    if (!audioBuffer) return;
    if (playing) {
      stopPlayback();
      return;
    }
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') void ctx.resume();

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(ctx.destination);
    const dur = Math.max(0.05, endSec - startSec);
    src.onended = () => setPlaying(false);
    src.start(0, startSec, dur);
    srcRef.current = src;
    setPlaying(true);
  };

  const handleExportWav = () => {
    if (!audioBuffer) return;
    const startSample = Math.floor(startSec * audioBuffer.sampleRate);
    const endSample = Math.min(audioBuffer.length, Math.floor(endSec * audioBuffer.sampleRate));
    const blob = encodeWav(audioBuffer, startSample, endSample);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}-trimmed.wav`;
    a.click();
    URL.revokeObjectURL(url);
    onStatusChange?.(`Exported ${a.download}`);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="audio/*"
        onFiles={(files) => {
          if (files[0]) void loadAudio(files[0]);
        }}
        title="Drop an MP3, WAV, or OGG audio file"
        subtitle="Render waveform, trim start/end, preview selection & export WAV"
        compact={Boolean(audioBuffer)}
      />

      {error && (
        <div className="p-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--negative-soft)', borderColor: 'var(--negative)', color: 'var(--negative)' }}>
          {error}
        </div>
      )}

      {audioBuffer && (
        <PanelCard className="space-y-4">
          <canvas
            ref={canvasRef}
            width={900}
            height={160}
            className="w-full h-40 rounded-lg border"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Start Time: {startSec.toFixed(2)}s</FieldLabel>
              <input
                type="range"
                min={0}
                max={Math.max(0, endSec - 0.1)}
                step={0.05}
                value={startSec}
                onChange={(e) => setStartSec(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <FieldLabel>End Time: {endSec.toFixed(2)}s (Duration: {(endSec - startSec).toFixed(2)}s)</FieldLabel>
              <input
                type="range"
                min={Math.min(audioBuffer.duration, startSec + 0.1)}
                max={audioBuffer.duration}
                step={0.05}
                value={endSec}
                onChange={(e) => setEndSec(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={playSelection}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {playing ? <Square size={13} /> : <Play size={13} />}
              <span>{playing ? 'Stop' : 'Play Selection'}</span>
            </button>
            <DownloadButton onClick={handleExportWav} label="Export Trimmed WAV" />
          </div>
        </PanelCard>
      )}
    </div>
  );
}
