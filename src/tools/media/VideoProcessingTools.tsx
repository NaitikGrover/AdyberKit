import { useEffect, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, FileDropZone, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';
import { encodeAudioBufferToWav, triggerBlobDownload } from './audioUtils';
import { encodeAnimatedGif } from './gifEncoder';

export type VideoToolMode =
  | 'inspector'
  | 'thumbnails'
  | 'to-gif'
  | 'gif-maker'
  | 'extract-audio'
  | 'trim'
  | 'crop'
  | 'compress'
  | 'resize'
  | 'mute'
  | 'rotate'
  | 'speed'
  | 'convert';

export function VideoProcessingTool({
  initialFile,
  onStatusChange,
  mode,
}: ToolProps & { mode: VideoToolMode }) {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ duration: number; width: number; height: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Thumbnails & GIF
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [frameCount, setFrameCount] = useState(6);
  const [fps, setFps] = useState(6);
  const [gifWidth, setGifWidth] = useState(360);
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  // Transform params
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(5);
  const [targetWidth, setTargetWidth] = useState(1280);
  const [targetHeight, setTargetHeight] = useState(720);
  const [bitrateKbps, setBitrateKbps] = useState(1500);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(90);
  const [speedRate, setSpeedRate] = useState(1.5);
  const [cropPct, setCropPct] = useState({ x: 10, y: 10, w: 80, h: 80 });
  const [outMime, setOutMime] = useState('video/webm');

  const videoRef = useRef<HTMLVideoElement>(null);

  const loadVideo = (f: File) => {
    setError(null);
    setThumbs([]);
    setFile(f);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
  };

  useEffect(() => {
    if (initialFile) {
      if (mode === 'gif-maker' && initialFile.type.startsWith('image/')) {
        setImageFiles([initialFile]);
      } else if (initialFile.type.startsWith('video/')) {
        loadVideo(initialFile);
      }
    }
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [initialFile]);

  const onLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    setMeta({ duration: v.duration, width: v.videoWidth, height: v.videoHeight });
    setEndSec(Number(Math.min(v.duration, 10).toFixed(1)));
    setTargetWidth(v.videoWidth);
    setTargetHeight(v.videoHeight);
    onStatusChange?.(`Loaded ${file?.name || 'video'} (${v.videoWidth}×${v.videoHeight})`);
  };

  const generateThumbnails = async () => {
    const v = videoRef.current;
    if (!v || !meta) return;
    setBusy(true);
    setThumbs([]);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = meta.width;
      canvas.height = meta.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const urls: string[] = [];
      for (let i = 0; i < frameCount; i++) {
        const t = ((i + 0.5) / frameCount) * meta.duration;
        v.currentTime = t;
        await new Promise<void>((res) => {
          const handler = () => {
            v.removeEventListener('seeked', handler);
            res();
          };
          v.addEventListener('seeked', handler);
        });
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        urls.push(canvas.toDataURL('image/png'));
      }
      setThumbs(urls);
      onStatusChange?.(`Captured ${urls.length} thumbnails`);
    } finally {
      setBusy(false);
    }
  };

  const exportGif = async () => {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'gif-maker') {
        if (imageFiles.length === 0) return;
        const frames: { data: Uint8ClampedArray; width: number; height: number }[] = [];
        const canvas = document.createElement('canvas');
        let w = gifWidth;
        let h = gifWidth;
        for (let i = 0; i < imageFiles.length; i++) {
          const url = URL.createObjectURL(imageFiles[i]);
          const img = await new Promise<HTMLImageElement>((res, rej) => {
            const el = new Image();
            el.onload = () => res(el);
            el.onerror = rej;
            el.src = url;
          });
          URL.revokeObjectURL(url);
          if (i === 0) {
            h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
            canvas.width = w;
            canvas.height = h;
          }
          const ctx = canvas.getContext('2d')!;
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          frames.push({ data: ctx.getImageData(0, 0, w, h).data, width: w, height: h });
        }
        const blob = encodeAnimatedGif(frames, Math.round(100 / fps));
        triggerBlobDownload(blob, 'animated.gif');
        onStatusChange?.(`Exported animated.gif (${formatBytes(blob.size)})`);
      } else {
        const v = videoRef.current;
        if (!v || !meta) return;
        const w = gifWidth;
        const h = Math.max(1, Math.round((meta.height / meta.width) * w));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        const clipStart = Math.max(0, startSec);
        const clipEnd = Math.min(meta.duration, Math.max(clipStart + 0.5, endSec));
        const totalFrames = Math.min(60, Math.max(2, Math.floor((clipEnd - clipStart) * fps)));
        const frames: { data: Uint8ClampedArray; width: number; height: number }[] = [];
        for (let i = 0; i < totalFrames; i++) {
          const t = clipStart + (i / totalFrames) * (clipEnd - clipStart);
          v.currentTime = t;
          await new Promise<void>((res) => {
            const handler = () => { v.removeEventListener('seeked', handler); res(); };
            v.addEventListener('seeked', handler);
          });
          ctx.drawImage(v, 0, 0, w, h);
          frames.push({ data: ctx.getImageData(0, 0, w, h).data, width: w, height: h });
        }
        const blob = encodeAnimatedGif(frames, Math.round(100 / fps));
        triggerBlobDownload(blob, `${file?.name.replace(/\.[^.]+$/, '') || 'video'}.gif`);
        onStatusChange?.(`Exported GIF (${formatBytes(blob.size)})`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create GIF.');
    } finally {
      setBusy(false);
    }
  };

  const extractAudioWav = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const ctx = new AudioContext();
      const buf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(buf);
      const wav = encodeAudioBufferToWav(decoded);
      triggerBlobDownload(wav, `${file.name.replace(/\.[^.]+$/, '')}-audio.wav`);
      onStatusChange?.(`Extracted audio WAV (${formatBytes(wav.size)})`);
    } catch {
      setError('Could not decode audio track from this video container in your browser.');
    } finally {
      setBusy(false);
    }
  };

  const processVideoCanvas = async () => {
    const v = videoRef.current;
    if (!v || !meta || !file) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = document.createElement('canvas');
      let outW = mode === 'resize' || mode === 'compress' ? targetWidth : meta.width;
      let outH = mode === 'resize' || mode === 'compress' ? targetHeight : meta.height;

      const sx = mode === 'crop' ? (cropPct.x / 100) * meta.width : 0;
      const sy = mode === 'crop' ? (cropPct.y / 100) * meta.height : 0;
      const sw = mode === 'crop' ? (cropPct.w / 100) * meta.width : meta.width;
      const sh = mode === 'crop' ? (cropPct.h / 100) * meta.height : meta.height;
      if (mode === 'crop') {
        outW = Math.max(16, Math.round(sw));
        outH = Math.max(16, Math.round(sh));
      }
      if (mode === 'rotate' && (rotateDeg === 90 || rotateDeg === 270)) {
        canvas.width = outH;
        canvas.height = outW;
      } else {
        canvas.width = outW;
        canvas.height = outH;
      }

      const ctx = canvas.getContext('2d')!;
      const stream = canvas.captureStream(30);

      // Attach audio unless muting
      if (mode !== 'mute') {
        const vStream = (v as unknown as { captureStream?: () => MediaStream }).captureStream?.();
        vStream?.getAudioTracks().forEach((t) => stream.addTrack(t));
      }

      const mime = MediaRecorder.isTypeSupported(outMime) ? outMime : 'video/webm';
      const rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: bitrateKbps * 1000,
      });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
      });

      const clipStart = mode === 'trim' ? Math.max(0, startSec) : 0;
      const clipEnd = mode === 'trim' ? Math.min(meta.duration, Math.max(clipStart + 0.5, endSec)) : meta.duration;

      v.currentTime = clipStart;
      await new Promise<void>((res) => {
        const h = () => { v.removeEventListener('seeked', h); res(); };
        v.addEventListener('seeked', h);
      });

      v.muted = mode === 'mute';
      v.playbackRate = mode === 'speed' ? speedRate : 1;
      rec.start(250);
      await v.play();

      await new Promise<void>((resolve) => {
        const draw = () => {
          if (v.paused || v.ended || v.currentTime >= clipEnd) {
            v.pause();
            if (rec.state !== 'inactive') rec.stop();
            resolve();
            return;
          }
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (mode === 'rotate') {
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rotateDeg * Math.PI) / 180);
            ctx.drawImage(v, -outW / 2, -outH / 2, outW, outH);
          } else {
            ctx.drawImage(v, sx, sy, sw, sh, 0, 0, outW, outH);
          }
          ctx.restore();
          requestAnimationFrame(draw);
        };
        requestAnimationFrame(draw);
      });

      const outBlob = await done;
      const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      triggerBlobDownload(outBlob, `${file.name.replace(/\.[^.]+$/, '')}-${mode}.${ext}`);
      onStatusChange?.(`Exported ${mode} video (${formatBytes(outBlob.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video processing failed.');
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'gif-maker') {
    return (
      <div className="space-y-4">
        <FileDropZone
          accept="image/*"
          multiple
          onFiles={(files) => setImageFiles((prev) => [...prev, ...files])}
          title={imageFiles.length ? `${imageFiles.length} image frame(s) loaded` : 'Drop images to animate into a GIF'}
          subtitle="PNG, JPEG, or WebP frames encoded locally into GIF89a"
        />
        {imageFiles.length > 0 && (
          <PanelCard className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel>Frame Rate: {fps} FPS</FieldLabel>
                <input type="range" min={1} max={20} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <FieldLabel>Output Width: {gifWidth}px</FieldLabel>
                <input type="range" min={160} max={720} step={40} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="w-full" />
              </div>
            </div>
            <div className="flex gap-2">
              <DownloadButton onClick={() => void exportGif()} disabled={busy} label={busy ? 'Encoding GIF...' : 'Create & Download GIF'} />
              <button type="button" onClick={() => setImageFiles([])} className="h-8 px-3 rounded-lg border text-[12px] cursor-pointer" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}>Clear</button>
            </div>
          </PanelCard>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="video/*"
        onFiles={(files) => files[0] && loadVideo(files[0])}
        title={file ? `${file.name} (${formatBytes(file.size)})` : 'Drop a video file (MP4, WebM, MOV)'}
        subtitle="Processed locally using Canvas, Web Audio, and MediaRecorder"
      />
      {error && <p className="text-[12px] text-[#ef4444]">{error}</p>}
      {videoUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <PanelCard className="lg:col-span-2 space-y-3">
            <video ref={videoRef} src={videoUrl} controls onLoadedMetadata={onLoadedMetadata} className="w-full max-h-[380px] rounded-lg bg-black" />
            {thumbs.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                {thumbs.map((url, idx) => (
                  <a key={idx} href={url} download={`thumb-${idx + 1}.png`} className="block rounded overflow-hidden border" style={{ borderColor: 'var(--border-hairline)' }}>
                    <img src={url} alt={`Frame ${idx + 1}`} className="w-full h-auto" />
                  </a>
                ))}
              </div>
            )}
          </PanelCard>
          <PanelCard className="space-y-3">
            {meta && (
              <div className="text-[12px] space-y-1 pb-2 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                  <Film size={14} style={{ color: 'var(--accent)' }} />
                  <span>{meta.width} × {meta.height}</span>
                </div>
                <div style={{ color: 'var(--text-muted)' }}>
                  Duration: {meta.duration.toFixed(2)}s · {file ? formatBytes(file.size) : ''}
                </div>
                {mode === 'inspector' && file && (
                  <div style={{ color: 'var(--text-muted)' }}>
                    MIME: {file.type || 'video/*'} · Est. Bitrate: {Math.round((file.size * 8) / Math.max(0.1, meta.duration) / 1000)} kbps
                  </div>
                )}
              </div>
            )}

            {mode === 'thumbnails' && (
              <>
                <FieldLabel>Thumbnail Count: {frameCount}</FieldLabel>
                <input type="range" min={2} max={12} value={frameCount} onChange={(e) => setFrameCount(Number(e.target.value))} className="w-full" />
                <DownloadButton onClick={() => void generateThumbnails()} disabled={busy} label={busy ? 'Capturing...' : 'Capture Thumbnails'} />
              </>
            )}

            {mode === 'to-gif' && (
              <>
                <FieldLabel>Start / End (s)</FieldLabel>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step={0.5} min={0} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
                  <input type="number" step={0.5} min={0.5} value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className="h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
                </div>
                <FieldLabel>FPS: {fps} · Width: {gifWidth}px</FieldLabel>
                <input type="range" min={2} max={15} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full" />
                <input type="range" min={180} max={640} step={20} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="w-full" />
                <DownloadButton onClick={() => void exportGif()} disabled={busy} label={busy ? 'Encoding GIF...' : 'Export GIF'} />
              </>
            )}

            {mode === 'extract-audio' && (
              <DownloadButton onClick={() => void extractAudioWav()} disabled={busy} label={busy ? 'Decoding...' : 'Extract Audio (WAV)'} />
            )}

            {mode === 'trim' && (
              <div className="grid grid-cols-2 gap-2">
                <div><FieldLabel>Start (s)</FieldLabel><input type="number" step={0.1} min={0} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="w-full h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} /></div>
                <div><FieldLabel>End (s)</FieldLabel><input type="number" step={0.1} min={0.5} value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className="w-full h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} /></div>
              </div>
            )}

            {(mode === 'resize' || mode === 'compress') && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div><FieldLabel>Width</FieldLabel><input type="number" value={targetWidth} onChange={(e) => setTargetWidth(Number(e.target.value))} className="w-full h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} /></div>
                  <div><FieldLabel>Height</FieldLabel><input type="number" value={targetHeight} onChange={(e) => setTargetHeight(Number(e.target.value))} className="w-full h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} /></div>
                </div>
                <FieldLabel>Target Bitrate: {bitrateKbps} kbps</FieldLabel>
                <input type="range" min={250} max={6000} step={250} value={bitrateKbps} onChange={(e) => setBitrateKbps(Number(e.target.value))} className="w-full" />
              </div>
            )}

            {mode === 'crop' && (
              <div className="grid grid-cols-2 gap-2">
                {(['x', 'y', 'w', 'h'] as const).map((k) => (
                  <div key={k}>
                    <FieldLabel>{k.toUpperCase()} (%)</FieldLabel>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={cropPct[k]}
                      onChange={(e) => setCropPct((p) => ({ ...p, [k]: Number(e.target.value) }))}
                      className="w-full h-8 px-2 rounded border text-[12px]"
                      style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                    />
                  </div>
                ))}
              </div>
            )}

            {mode === 'rotate' && (
              <div>
                <FieldLabel>Rotation</FieldLabel>
                <div className="grid grid-cols-4 gap-1.5">
                  {([0, 90, 180, 270] as const).map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setRotateDeg(deg)}
                      className="h-8 rounded border text-[12px] cursor-pointer"
                      style={rotateDeg === deg ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : { backgroundColor: 'var(--bg-raised)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'speed' && (
              <div>
                <FieldLabel>Playback Speed: {speedRate}x</FieldLabel>
                <input type="range" min={0.5} max={2.5} step={0.25} value={speedRate} onChange={(e) => setSpeedRate(Number(e.target.value))} className="w-full" />
              </div>
            )}

            {mode === 'convert' && (
              <div>
                <FieldLabel>Output Container</FieldLabel>
                <select value={outMime} onChange={(e) => setOutMime(e.target.value)} className="w-full h-9 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                  <option value="video/webm">WebM (VP8/VP9)</option>
                  <option value="video/mp4">MP4 (if supported by browser)</option>
                </select>
              </div>
            )}

            {['trim', 'crop', 'compress', 'resize', 'mute', 'rotate', 'speed', 'convert'].includes(mode) && (
              <DownloadButton
                onClick={() => void processVideoCanvas()}
                disabled={busy || !meta}
                label={busy ? 'Rendering Video...' : 'Process & Download'}
              />
            )}
          </PanelCard>
        </div>
      )}
    </div>
  );
}
