import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { PrizeWheel } from '../components/PrizeWheel';
import type { WheelSegment } from '../types';

export function WheelScreen() {
  const allPlayers = useGameStore((s) => s.players);
  const players = allPlayers.filter((p) => !p.bankrupt);
  const segments = useGameStore((s) => s.wheelSegments);
  const setWheelSegments = useGameStore((s) => s.setWheelSegments);
  const awardWheelPrize = useGameStore((s) => s.awardWheelPrize);
  const potEnabled = useGameStore((s) => s.settings.freeParkingPot);
  const pot = useGameStore((s) => s.bank.freeParkingPot);
  const awardFreeParkingPot = useGameStore((s) => s.awardFreeParkingPot);

  const [playerId, setPlayerId] = useState('');
  const [result, setResult] = useState<WheelSegment | null>(null);
  const [editing, setEditing] = useState(false);

  function handleResult(segment: WheelSegment) {
    if (!playerId) return;
    setResult(segment);
    awardWheelPrize(playerId, segment);
  }

  function updateSegment(id: string, patch: Partial<WheelSegment>) {
    setWheelSegments(segments.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function removeSegment(id: string) {
    setWheelSegments(segments.filter((s) => s.id !== id));
  }

  function addSegment() {
    setWheelSegments([...segments, { id: crypto.randomUUID(), label: 'New Prize', amount: 0 }]);
  }

  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <h2 className="text-base font-semibold">Free Parking</h2>

      {potEnabled && (
        <div className="w-full rounded-lg border border-neutral-200 bg-white p-3 text-center">
          <p className="text-xs text-neutral-500">Accumulated pot</p>
          <p className="text-2xl font-bold">${pot}</p>
          <select
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className="mt-2 w-full rounded border border-neutral-300 px-2 py-1 text-sm"
          >
            <option value="">Select player…</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!playerId || pot === 0}
            onClick={() => playerId && awardFreeParkingPot(playerId)}
            className="mt-2 w-full rounded-lg bg-emerald-700 py-2 font-medium text-white disabled:opacity-40"
          >
            Collect Pot
          </button>
        </div>
      )}

      <div className="w-full">
        <select
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          className="mb-3 w-full rounded border border-neutral-300 px-2 py-2 text-sm"
        >
          <option value="">Select player to spin…</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <PrizeWheel segments={segments} onResult={handleResult} disabled={!playerId} />
        {result && (
          <p className="mt-3 text-center text-sm font-medium">
            Result: <span className="font-bold">{result.label}</span>
            {result.amount > 0 && ` (+$${result.amount})`}
          </p>
        )}
      </div>

      <button type="button" onClick={() => setEditing((v) => !v)} className="text-sm text-emerald-700">
        {editing ? 'Done editing' : 'Edit wheel prizes'}
      </button>

      {editing && (
        <div className="w-full rounded-lg border border-neutral-200 bg-white p-3">
          <div className="flex flex-col gap-2">
            {segments.map((seg) => (
              <div key={seg.id} className="flex items-center gap-2">
                <input
                  value={seg.label}
                  onChange={(e) => updateSegment(seg.id, { label: e.target.value })}
                  className="flex-1 rounded border border-neutral-300 px-2 py-1 text-sm"
                />
                <input
                  type="number"
                  value={seg.amount}
                  onChange={(e) => updateSegment(seg.id, { amount: Number(e.target.value) })}
                  className="w-20 rounded border border-neutral-300 px-2 py-1 text-right text-sm"
                />
                <button type="button" onClick={() => removeSegment(seg.id)} className="text-xs text-red-600">
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addSegment}
            className="mt-2 w-full rounded border border-dashed border-neutral-300 py-1.5 text-sm"
          >
            + Add Prize
          </button>
        </div>
      )}
    </div>
  );
}
