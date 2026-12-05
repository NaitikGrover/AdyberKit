import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FileDropZone, PanelCard } from '../../components/ui/ToolPrimitives';

interface CapturedFrame {
  id: string;
  timeSec: number;
  dataUrl: string;
}

export function VideoFramesTool({ initialFile, onStatusChange }: ToolProps) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('video');
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  const loadVideo = (file: File) => {
    const url = URL.createObjectURL(file);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setFileName(file.name.replace(/\.[^.]+$/, ''));
    setFrames([]);
  };

  useEffect(() => {
    if (initialFile && initialFile.type.startsWith('video/')) {
      loadVideo(initialFile);
    }
  }, [initialFile]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    setFrames((prev) => [
      { id: `${Date.now()}-${Math.random()}`, timeSec: video.currentTime, dataUrl },
      ...prev,
    ]);
    onStatusChange?.(`Captured frame at ${video.currentTime.toFixed(2)}s`);
  };

  const downloadFrame = (frame: CapturedFrame) => {
    const a = document.createElement('a');
    a.href = frame.dataUrl;
    a.download = `${fileName}-${frame.timeSec.toFixed(2)}s.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="video/*"
        onFiles={(files) => {
          if (files[0]) loadVideo(files[0]);
        }}
        title="Drop an MP4 or WebM video"
        subtitle="Scrub to any timestamp and capture exact full-resolution PNG frames"
        compact={Boolean(videoUrl)}
      />

      {videoUrl && (
        <PanelCard className="space-y-4">
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="w-full max-h-[420px] rounded-lg bg-black"
          />

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.01}
              value={currentTime}
              onChange={(e) => {
                const t = Number(e.target.value);
                setCurrentTime(t);
                if (videoRef.current) videoRef.current.currentTime = t;
              }}
              className="flex-1 min-w-[200px]"
            />
            <span className="font-mono-code text-[12px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {currentTime.toFixed(2)}s / {duration.toFixed(2)}s
            </span>
            <button
              type="button"
              onClick={captureFrame}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Camera size={14} />
              <span>Capture Frame</span>
            </button>
          </div>

          {frames.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              {frames.map((frame) => (
                <div
                  key={frame.id}
                  className="rounded-lg border overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <img src={frame.dataUrl} alt={`Frame at ${frame.timeSec.toFixed(2)}s`} className="w-full aspect-video object-cover" />
                  <div className="p-2.5 flex items-center justify-between">
                    <span className="font-mono-code text-[12px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {frame.timeSec.toFixed(2)}s
                    </span>
                    <DownloadButton onClick={() => downloadFrame(frame)} label="PNG" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      )}
    </div>
  );
}
