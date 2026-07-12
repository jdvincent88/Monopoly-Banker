import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { SelfieCapture } from '../components/SelfieCapture';
import { PLAYER_TOKENS } from '../data/tokens';
import type { CustomEventCard } from '../types';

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
  const customEvents = useGameStore((s) => s.customEvents);
  const addPlayer = useGameStore((s) => s.addPlayer);
  const removePlayer = useGameStore((s) => s.removePlayer);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setPlayerPhoto = useGameStore((s) => s.setPlayerPhoto);
  const setPlayerTeam = useGameStore((s) => s.setPlayerTeam);
  const setCustomEvents = useGameStore((s) => s.setCustomEvents);
  const startGame = useGameStore((s) => s.startGame);
  const resetGame = useGameStore((s) => s.resetGame);

  const [name, setName] = useState('');
  const [selectedToken, setSelectedToken] = useState(PLAYER_TOKENS[0]);
  const [photoCapturePlayerId, setPhotoCapturePlayerId] = useState<string | null>(null);
  const [editingEvents, setEditingEvents] = useState(false);

  const usedColors = new Set(players.map((p) => p.color));
  const nextColor = TOKEN_COLORS.find((c) => !usedColors.has(c)) ?? TOKEN_COLORS[0];
  const usedTokens = new Set(players.map((p) => p.token));

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    addPlayer(trimmed, nextColor, selectedToken);
    setName('');
    const nextAvailable = PLAYER_TOKENS.find((t) => !usedTokens.has(t) && t !== selectedToken);
    if (nextAvailable) setSelectedToken(nextAvailable);
  }

  function updateEventCard(id: string, patch: Partial<CustomEventCard>) {
    setCustomEvents(customEvents.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeEventCard(id: string) {
    setCustomEvents(customEvents.filter((c) => c.id !== id));
  }

  function addEventCard() {
    setCustomEvents([...customEvents, { id: crypto.randomUUID(), label: 'New event', amount: 0 }]);
  }

  return (
    <div className="flex flex-col gap-6 py-2">
      <section>
        <h2 className="mb-2 text-base font-semibold">Players</h2>
        <ul className="mb-3 flex flex-col gap-2">
          {players.map((p) => (
            <li key={p.id} className="rounded-lg border border-neutral-200 bg-white px-3 py-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  {p.photoUrl ? (
                    <img src={p.photoUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                  )}
                  <span className="text-lg leading-none">{p.token}</span>
                  <span className="font-medium">{p.name}</span>
                  <span className="text-sm text-neutral-500">${p.cash}</span>
                </span>
                {!started && (
                  <button type="button" onClick={() => removePlayer(p.id)} className="text-sm text-red-600">
                    Remove
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPhotoCapturePlayerId(photoCapturePlayerId === p.id ? null : p.id)}
                  className="rounded border border-neutral-300 px-2 py-1 text-xs"
                >
                  {p.photoUrl ? 'Retake Photo' : '📷 Add Photo'}
                </button>
                <input
                  defaultValue={p.team ?? ''}
                  onBlur={(e) => setPlayerTeam(p.id, e.target.value)}
                  placeholder="Team (optional)"
                  className="w-32 rounded border border-neutral-300 px-2 py-1 text-xs"
                />
              </div>
              {photoCapturePlayerId === p.id && (
                <div className="mt-2">
                  <SelfieCapture
                    onCapture={(dataUrl) => {
                      setPlayerPhoto(p.id, dataUrl);
                      setPhotoCapturePlayerId(null);
                    }}
                    onCancel={() => setPhotoCapturePlayerId(null)}
                  />
                </div>
              )}
            </li>
          ))}
          {players.length === 0 && <p className="text-sm text-neutral-500">No players yet.</p>}
        </ul>
        {!started && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              {PLAYER_TOKENS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedToken(t)}
                  disabled={usedTokens.has(t) && t !== selectedToken}
                  className={`rounded-lg border px-2.5 py-1.5 text-lg leading-none disabled:opacity-25 ${
                    selectedToken === t ? 'border-emerald-600 bg-emerald-50' : 'border-neutral-300 bg-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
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
              min="0"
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
          <label className="flex items-center justify-between gap-3 text-sm">
            Rent rises slightly the more times a property has changed hands
            <input
              type="checkbox"
              checked={settings.dynamicPricing}
              onChange={(e) => updateSettings({ dynamicPricing: e.target.checked })}
              className="h-5 w-5 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            Jail fee (1st time)
            <input
              type="number"
              min="0"
              value={settings.jailFeeBase}
              onChange={(e) => updateSettings({ jailFeeBase: Number(e.target.value) })}
              className="w-24 rounded border border-neutral-300 px-2 py-1 text-right"
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            Jail fee increase per repeat visit
            <input
              type="number"
              min="0"
              value={settings.jailFeeIncrement}
              onChange={(e) => updateSettings({ jailFeeIncrement: Number(e.target.value) })}
              className="w-24 rounded border border-neutral-300 px-2 py-1 text-right"
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            Turn timer (seconds, 0 = off)
            <input
              type="number"
              min="0"
              value={settings.turnTimerSeconds}
              onChange={(e) => updateSettings({ turnTimerSeconds: Number(e.target.value) })}
              className="w-24 rounded border border-neutral-300 px-2 py-1 text-right"
            />
          </label>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">House Rules Cards</h2>
          <button type="button" onClick={() => setEditingEvents((v) => !v)} className="text-sm text-emerald-700">
            {editingEvents ? 'Done editing' : 'Edit'}
          </button>
        </div>
        {!editingEvents ? (
          <p className="text-sm text-neutral-500">
            {customEvents.length} custom card{customEvents.length === 1 ? '' : 's'} — drawable anytime from the Scan
            screen.
          </p>
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-white p-3">
            <div className="flex flex-col gap-2">
              {customEvents.map((card) => (
                <div key={card.id} className="flex items-center gap-2">
                  <input
                    value={card.label}
                    onChange={(e) => updateEventCard(card.id, { label: e.target.value })}
                    className="flex-1 rounded border border-neutral-300 px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    value={card.amount}
                    onChange={(e) => updateEventCard(card.id, { amount: Number(e.target.value) })}
                    className="w-20 rounded border border-neutral-300 px-2 py-1 text-right text-sm"
                  />
                  <button type="button" onClick={() => removeEventCard(card.id)} className="text-xs text-red-600">
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addEventCard}
              className="mt-2 w-full rounded border border-dashed border-neutral-300 py-1.5 text-sm"
            >
              + Add Card
            </button>
          </div>
        )}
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
