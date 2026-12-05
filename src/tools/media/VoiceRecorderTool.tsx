import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, PanelCard } from '../../components/ui/ToolPrimitives';

export function VoiceRecorderTool({ onStatusChange }: ToolProps) {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('audio/webm');
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferred = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
      const recorder = new MediaRecorder(stream, MediaRecorder.isTypeSupported(preferred) ? { mimeType: preferred } : undefined);
      setMimeType(recorder.mimeType || 'audio/webm');
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
        onStatusChange?.('Recording ready for playback & download');
      };
      recorder.start();
      recorderRef.current = recorder;
      setElapsedSec(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Microphone permission denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.stop();
    setRecording(false);
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const ext = mimeType.includes('mp4') ? 'm4a' : 'webm';
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`;
    a.click();
  };

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  return (
    <PanelCard className="space-y-5">
      {error && (
        <div className="p-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--negative-soft)', borderColor: 'var(--negative)', color: 'var(--negative)' }}>
          {error}
        </div>
      )}

      <div className="py-6 flex flex-col items-center gap-4">
        <div className="font-mono-code text-5xl font-semibold tabular-nums" style={{ color: recording ? 'var(--negative)' : 'var(--text-primary)' }}>
          {mins}:{secs}
        </div>

        <button
          type="button"
          onClick={recording ? stopRecording : () => void startRecording()}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-[13px] font-medium cursor-pointer"
          style={{ backgroundColor: recording ? 'var(--negative)' : 'var(--accent)', color: 'var(--accent-text)' }}
        >
          {recording ? <Square size={14} /> : <Mic size={15} />}
          <span>{recording ? 'Stop Recording' : 'Start Microphone Recording'}</span>
        </button>
      </div>

      {audioUrl && (
        <div className="pt-4 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <audio controls src={audioUrl} className="flex-1 min-w-[240px]" />
          <DownloadButton onClick={handleDownload} label="Download Audio" />
        </div>
      )}
    </PanelCard>
  );
}
