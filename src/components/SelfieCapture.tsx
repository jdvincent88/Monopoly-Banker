import { useEffect, useRef, useState } from 'react';

interface SelfieCaptureProps {
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
}

const SIZE = 240;

export function SelfieCapture({ onCapture, onCancel }: SelfieCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user' } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to access camera.'));

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function takeSnapshot() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const side = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - side) / 2;
    const sy = (video.videoHeight - side) / 2;
    ctx.drawImage(video, sx, sy, side, side, 0, 0, SIZE, SIZE);
    setSnapshot(canvas.toDataURL('image/jpeg', 0.85));
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 p-3">
      {snapshot ? (
        <img src={snapshot} alt="Captured selfie" className="h-40 w-40 rounded-full object-cover" />
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-40 w-40 rounded-full bg-black object-cover"
        />
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        {snapshot ? (
          <>
            <button
              type="button"
              onClick={() => setSnapshot(null)}
              className="rounded border border-neutral-300 px-3 py-1.5 text-sm"
            >
              Retake
            </button>
            <button
              type="button"
              onClick={() => onCapture(snapshot)}
              className="rounded bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white"
            >
              Use Photo
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={takeSnapshot}
            className="rounded bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white"
          >
            Capture
          </button>
        )}
        <button type="button" onClick={onCancel} className="rounded border border-neutral-300 px-3 py-1.5 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}
