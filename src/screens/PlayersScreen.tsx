import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { computeNetWorth } from '../lib/netWorth';

export function PlayersScreen() {
  const players = useGameStore((s) => s.players);
  const properties = useGameStore((s) => s.properties);
  const log = useGameStore((s) => s.log);
  const started = useGameStore((s) => s.started);
  const collectFromBank = useGameStore((s) => s.collectFromBank);
  const chargePlayer = useGameStore((s) => s.chargePlayer);
  const transferAssetsAndLeave = useGameStore((s) => s.transferAssetsAndLeave);
  const endGameNow = useGameStore((s) => s.endGameNow);
  const [showLog, setShowLog] = useState(false);
  const [leavingPlayerId, setLeavingPlayerId] = useState<string | null>(null);
  const [recipientId, setRecipientId] = useState('');

  const activeCount = players.filter((p) => !p.bankrupt).length;

  return (
    <div className="flex flex-col gap-4 py-2">
      <div className="flex flex-col gap-2">
        {players.map((p) => {
          const ownedCount = Object.values(properties).filter((prop) => prop.ownerId === p.id).length;
          const isLeaving = leavingPlayerId === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-lg border p-3 ${
                p.bankrupt ? 'border-neutral-300 bg-neutral-100 opacity-60' : 'border-neutral-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                  {p.name}
                  {p.bankrupt && (
                    <span className="text-xs font-normal text-red-600">
                      {p.leftVoluntarily ? 'LEFT GAME' : 'BANKRUPT'}
                    </span>
                  )}
                  {p.inJail && <span className="text-xs font-normal text-amber-600">IN JAIL</span>}
                </span>
                <span className="text-lg font-bold">${p.cash}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {ownedCount} propert{ownedCount === 1 ? 'y' : 'ies'} · net worth $
                {computeNetWorth(p.id, properties, p.cash)}
                {(p.jailCards.chance > 0 || p.jailCards.communityChest > 0) &&
                  ` · ${p.jailCards.chance + p.jailCards.communityChest} Get Out of Jail Free`}
              </p>
              {!p.bankrupt && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Number(prompt('Add cash amount:', '0'));
                      if (amt > 0) collectFromBank(p.id, amt, 'manual adjustment');
                    }}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs"
                  >
                    + Adjust
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Number(prompt('Deduct cash amount:', '0'));
                      if (amt > 0) chargePlayer(p.id, amt, 'bank', 'manual adjustment');
                    }}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs"
                  >
                    − Adjust
                  </button>
                  {activeCount > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeavingPlayerId(isLeaving ? null : p.id);
                        setRecipientId('');
                      }}
                      className="rounded border border-red-300 px-2 py-1 text-xs text-red-700"
                    >
                      {isLeaving ? 'Cancel' : 'Leaving? Transfer Assets'}
                    </button>
                  )}
                </div>
              )}
              {isLeaving && (
                <div className="mt-2 flex flex-col gap-2 rounded border border-red-200 bg-red-50 p-2">
                  <p className="text-xs text-red-800">
                    Give everything {p.name} owns (cash + properties) to another player, and remove {p.name} from
                    the game.
                  </p>
                  <select
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    className="rounded border border-neutral-300 px-2 py-1 text-sm"
                  >
                    <option value="">Give everything to…</option>
                    {players
                      .filter((other) => other.id !== p.id && !other.bankrupt)
                      .map((other) => (
                        <option key={other.id} value={other.id}>
                          {other.name}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!recipientId}
                    onClick={() => {
                      transferAssetsAndLeave(p.id, recipientId);
                      setLeavingPlayerId(null);
                      setRecipientId('');
                    }}
                    className="rounded bg-red-700 py-1.5 text-sm font-medium text-white disabled:opacity-40"
                  >
                    Confirm — {p.name} Leaves
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {players.length === 0 && (
          <p className="text-sm text-neutral-500">No players yet. Add players in Setup.</p>
        )}
      </div>

      {started && players.length > 0 && (
        <button
          type="button"
          onClick={() => {
            if (confirm('End the game now? The winner is whoever has the highest net worth (cash + properties).')) {
              endGameNow();
            }
          }}
          className="rounded-lg border border-neutral-300 py-2.5 text-sm font-medium text-neutral-700"
        >
          End Game Now
        </button>
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowLog((v) => !v)}
          className="text-sm font-medium text-emerald-700"
        >
          {showLog ? 'Hide' : 'Show'} transaction history ({log.length})
        </button>
        {showLog && (
          <ul className="mt-2 flex max-h-96 flex-col gap-1 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-2 text-xs">
            {log.map((entry) => (
              <li key={entry.id} className="border-b border-neutral-100 pb-1 last:border-0">
                {entry.message}
              </li>
            ))}
            {log.length === 0 && <li className="text-neutral-400">No activity yet.</li>}
          </ul>
        )}
      </div>
    </div>
  );
}
