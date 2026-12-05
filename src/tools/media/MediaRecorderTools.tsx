import { useEffect, useRef, useState } from 'react';
import { Monitor, Square, Video } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, PanelCard, formatBytes } from '../../components/ui/ToolPrimitives';
import { triggerBlobDownload } from './audioUtils';

export function MediaCaptureTool({
  onStatusChange,
  source,
}: ToolProps & { source: 'screen' | 'webcam' }) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const cleanupStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupStream();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startRecording = async () => {
    setError(null);
    setRecordedBlob(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    try {
      const stream =
        source === 'screen'
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play();
      }
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType });
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        cleanupStream();
        setRecording(false);
        onStatusChange?.(`Recorded ${formatBytes(blob.size)} WebM`);
      };
      // Stop cleanly if user clicks browser's native "Stop sharing" button
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (rec.state !== 'inactive') rec.stop();
      });
      rec.start(500);
      recorderRef.current = rec;
      setElapsed(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start capture.');
      cleanupStream();
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {source === 'screen' ? <Monitor size={18} style={{ color: 'var(--accent)' }} /> : <Video size={18} style={{ color: 'var(--accent)' }} />}
            <span className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {source === 'screen' ? 'Screen & Tab Recorder' : 'Webcam Video Recorder'}
            </span>
            {recording && (
              <span className="font-mono text-[12px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-500">
                REC {fmt(elapsed)}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {!recording ? (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="h-9 px-4 rounded-lg text-[13px] font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Start Recording
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium bg-red-600 text-white cursor-pointer"
              >
                <Square size={13} />
                <span>Stop</span>
              </button>
            )}
            {recordedBlob && (
              <DownloadButton
                onClick={() => triggerBlobDownload(recordedBlob, `${source}-recording.webm`)}
                label={`Download WebM (${formatBytes(recordedBlob.size)})`}
              />
            )}
          </div>
        </div>
        {error && <p className="text-[12px] text-[#ef4444]">{error}</p>}
        <video
          ref={videoRef}
          src={previewUrl || undefined}
          controls={Boolean(previewUrl)}
          muted={recording}
          playsInline
          className="w-full max-h-[420px] rounded-lg border bg-black"
          style={{ borderColor: 'var(--border-hairline)' }}
        />
      </PanelCard>
    </div>
  );
}
