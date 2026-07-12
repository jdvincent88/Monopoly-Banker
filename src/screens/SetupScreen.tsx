import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';

const TOKEN_COLORS = [
  '#e11d48',
  '#2563eb',
  '#16a34a',
  '#ca8a04',
  '#7c3aed',
  '#ea580c',
  '#0891b2',
  '#db2777',
];

export function SetupScreen() {
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const started = useGameStore((s) => s.started);
  const addPlayer = useGameStore((s) => s.addPlayer);
  const removePlayer = useGameStore((s) => s.removePlayer);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const startGame = useGameStore((s) => s.startGame);
  const resetGame = useGameStore((s) => s.resetGame);

  const [name, setName] = useState('');

  const usedColors = new Set(players.map((p) => p.color));
  const nextColor = TOKEN_COLORS.find((c) => !usedColors.has(c)) ?? TOKEN_COLORS[0];

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    addPlayer(trimmed, nextColor);
    setName('');
  }

  return (
    <div className="flex flex-col gap-6 py-2">
      <section>
        <h2 className="mb-2 text-base font-semibold">Players</h2>
        <ul className="mb-3 flex flex-col gap-2">
          {players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2"
            >
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                <span className="font-medium">{p.name}</span>
                <span className="text-sm text-neutral-500">${p.cash}</span>
              </span>
              {!started && (
                <button
                  type="button"
                  onClick={() => removePlayer(p.id)}
                  className="text-sm text-red-600"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
          {players.length === 0 && <p className="text-sm text-neutral-500">No players yet.</p>}
        </ul>
        {!started && (
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder="Player name"
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white"
            >
              Add
            </button>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold">Game Settings</h2>
        <div className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white p-3">
          <label className="flex items-center justify-between text-sm">
            Starting cash
            <input
              type="number"
              disabled={started}
              value={settings.startingCash}
              onChange={(e) => updateSettings({ startingCash: Number(e.target.value) })}
              className="w-28 rounded border border-neutral-300 px-2 py-1 text-right"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            Free Parking jackpot (taxes/fines accumulate, paid out on landing)
            <input
              type="checkbox"
              checked={settings.freeParkingPot}
              onChange={(e) => updateSettings({ freeParkingPot: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            Auction a property when a player declines to buy it
            <input
              type="checkbox"
              checked={settings.auctionUnboughtProperties}
              onChange={(e) => updateSettings({ auctionUnboughtProperties: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            Landing exactly on GO pays $400 instead of $200
            <input
              type="checkbox"
              checked={settings.doubleGoLanding}
              onChange={(e) => updateSettings({ doubleGoLanding: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            Rolling doubles lets a player move to any space instead of rolling again
            <input
              type="checkbox"
              checked={settings.doublesChooseAnySpace}
              onChange={(e) => updateSettings({ doublesChooseAnySpace: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            Landing on Just Visiting grants an extra roll
            <input
              type="checkbox"
              checked={settings.justVisitingRollAgain}
              onChange={(e) => updateSettings({ justVisitingRollAgain: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            Allow building houses/hotels without owning the full color set
            <input
              type="checkbox"
              checked={settings.buildWithoutMonopoly}
              onChange={(e) => updateSettings({ buildWithoutMonopoly: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        {!started ? (
          <button
            type="button"
            disabled={players.length < 2}
            onClick={startGame}
            className="rounded-lg bg-emerald-700 py-3 font-semibold text-white disabled:opacity-40"
          >
            Start Game
          </button>
        ) : (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Game in progress. Go to Scan to run turns.
          </p>
        )}
        <Link
          to="/print"
          className="rounded-lg border border-neutral-300 py-3 text-center font-medium"
        >
          Print QR Cards & Board Codes
        </Link>
        <button
          type="button"
          onClick={() => {
            if (confirm('Reset the whole game? This clears all players, cash, and properties.')) {
              resetGame();
            }
          }}
          className="rounded-lg border border-red-300 py-3 font-medium text-red-700"
        >
          Reset Game
        </button>
      </section>
    </div>
  );
}
