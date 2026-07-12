import { useEffect, useRef, useState } from 'react';

type Phase = 'idle' | 'waiting' | 'go' | 'won' | 'lost-early' | 'lost-late';

interface ReactionGameProps {
  onResult: (won: boolean) => void;
}

const GO_WINDOW_MS = 700;

export function ReactionGame({ onResult }: ReactionGameProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  function start() {
    setPhase('waiting');
    const delay = 1000 + Math.random() * 2000;
    timeoutRef.current = window.setTimeout(() => {
      setPhase('go');
      timeoutRef.current = window.setTimeout(() => setPhase('lost-late'), GO_WINDOW_MS);
    }, delay);
  }

  function handleTap() {
    if (phase === 'waiting') {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      setPhase('lost-early');
    } else if (phase === 'go') {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      setPhase('won');
    }
  }

  if (phase === 'idle') {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-center">
        <p className="text-sm text-neutral-600">
          Wait for the box to turn green, then tap it as fast as you can. Tap too early and you lose.
        </p>
        <button type="button" onClick={start} className="rounded-lg bg-emerald-700 px-6 py-3 font-semibold text-white">
          Start
        </button>
      </div>
    );
  }

  if (phase === 'won' || phase === 'lost-early' || phase === 'lost-late') {
    const resultText =
      phase === 'won' ? '⚡ Nailed it! You escaped Jail free.' : phase === 'lost-early' ? 'Too soon!' : 'Too slow!';
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-center">
        <p className="text-lg font-semibold">{resultText}</p>
        <button
          type="button"
          onClick={() => onResult(phase === 'won')}
          className="rounded-lg bg-emerald-700 px-6 py-3 font-semibold text-white"
        >
          Continue
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleTap}
      className={`flex h-40 w-full items-center justify-center rounded-lg text-lg font-bold text-white ${
        phase === 'go' ? 'bg-emerald-600' : 'bg-neutral-400'
      }`}
    >
      {phase === 'go' ? 'TAP NOW!' : 'Wait for green…'}
    </button>
  );
}
