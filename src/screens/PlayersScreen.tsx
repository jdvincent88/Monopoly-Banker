import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { getSpace } from '../data/board';

function netWorth(playerId: string, properties: ReturnType<typeof useGameStore.getState>['properties'], cash: number) {
  let total = cash;
  for (const key of Object.keys(properties)) {
    const prop = properties[key];
    if (prop.ownerId !== playerId) continue;
    const space = getSpace(key);
    if (space.type !== 'property' && space.type !== 'railroad' && space.type !== 'utility') continue;
    total += prop.mortgaged ? space.mortgageValue : space.price;
    if (space.type === 'property') {
      const houseCost = space.houseCost;
      total += prop.hasHotel ? houseCost * 5 : prop.houses * houseCost;
    }
  }
  return total;
}

export function PlayersScreen() {
  const players = useGameStore((s) => s.players);
  const properties = useGameStore((s) => s.properties);
  const log = useGameStore((s) => s.log);
  const collectFromBank = useGameStore((s) => s.collectFromBank);
  const chargePlayer = useGameStore((s) => s.chargePlayer);
  const [showLog, setShowLog] = useState(false);

  return (
    <div className="flex flex-col gap-4 py-2">
      <div className="flex flex-col gap-2">
        {players.map((p) => {
          const ownedCount = Object.values(properties).filter((prop) => prop.ownerId === p.id).length;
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
                  {p.bankrupt && <span className="text-xs font-normal text-red-600">BANKRUPT</span>}
                  {p.inJail && <span className="text-xs font-normal text-amber-600">IN JAIL</span>}
                </span>
                <span className="text-lg font-bold">${p.cash}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {ownedCount} propert{ownedCount === 1 ? 'y' : 'ies'} · net worth $
                {netWorth(p.id, properties, p.cash)}
                {(p.jailCards.chance > 0 || p.jailCards.communityChest > 0) &&
                  ` · ${p.jailCards.chance + p.jailCards.communityChest} Get Out of Jail Free`}
              </p>
              {!p.bankrupt && (
                <div className="mt-2 flex gap-2">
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
                </div>
              )}
            </div>
          );
        })}
        {players.length === 0 && (
          <p className="text-sm text-neutral-500">No players yet. Add players in Setup.</p>
        )}
      </div>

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
