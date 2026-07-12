import { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import QrScannerWorkerPath from 'qr-scanner/qr-scanner-worker.min.js?url';

QrScanner.WORKER_PATH = QrScannerWorkerPath;

interface CameraScannerProps {
  onDecode: (text: string) => void;
  active: boolean;
  className?: string;
}

export function CameraScanner({ onDecode, active, className }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Keep the latest callback in a ref so the effect below doesn't need it as a
  // dependency — onDecode is typically a fresh closure every parent render,
  // and depending on it directly would tear down and restart the camera
  // (re-requesting getUserMedia) on every unrelated re-render.
  const onDecodeRef = useRef(onDecode);
  onDecodeRef.current = onDecode;

  useEffect(() => {
    if (!active || !videoRef.current) return;

    const scanner = new QrScanner(
      videoRef.current,
      (result) => onDecodeRef.current(typeof result === 'string' ? result : result.data),
      {
        highlightScanRegion: true,
        highlightCodeOutline: true,
        maxScansPerSecond: 8,
      },
    );
    scannerRef.current = scanner;
    scanner.start().catch((err) => {
      setError(err instanceof Error ? err.message : 'Unable to access camera.');
    });

    return () => {
      scanner.stop();
      scanner.destroy();
      scannerRef.current = null;
    };
  }, [active]);

  return (
    <div className={className}>
      <video ref={videoRef} className="w-full rounded-xl bg-black aspect-square object-cover" muted playsInline />
      {error && (
        <p className="mt-2 text-sm text-red-600">
          {error} Camera access requires HTTPS and browser permission.
        </p>
      )}
    </div>
  );
}
