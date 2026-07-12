import { useGameStore } from '../store/gameStore';
import { getSpace, isOwnable } from '../data/board';

interface RaiseCashPanelProps {
  playerId: string;
  targetCash: number;
  creditorLabel: string;
  onSettled: () => void;
  onBankrupt: () => void;
}

export function RaiseCashPanel({ playerId, targetCash, creditorLabel, onSettled, onBankrupt }: RaiseCashPanelProps) {
  const player = useGameStore((s) => s.players.find((p) => p.id === playerId));
  const properties = useGameStore((s) => s.properties);
  const canMortgage = useGameStore((s) => s.canMortgage);
  const canSellHouse = useGameStore((s) => s.canSellHouse);
  const mortgageProperty = useGameStore((s) => s.mortgageProperty);
  const sellHouse = useGameStore((s) => s.sellHouse);

  if (!player) return null;

  const shortfall = Math.max(0, targetCash - player.cash);
  const owned = Object.values(properties).filter((p) => p.ownerId === playerId);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-red-300 bg-red-50 p-3">
      <div>
        <p className="text-sm font-semibold text-red-800">
          {player.name} owes {creditorLabel} but only has ${player.cash}
          {shortfall > 0 && <> — needs ${shortfall} more</>}.
        </p>
        <p className="text-xs text-red-700">Mortgage properties or sell buildings to raise cash.</p>
      </div>

      <div className="flex flex-col gap-2">
        {owned.length === 0 && <p className="text-xs text-neutral-500">No properties left to liquidate.</p>}
        {owned.map((prop) => {
          const space = getSpace(prop.spaceId);
          if (!isOwnable(space)) return null;
          return (
            <div
              key={prop.spaceId}
              className="flex items-center justify-between rounded border border-neutral-200 bg-white px-2 py-1.5 text-sm"
            >
              <span>
                {space.name}
                {prop.mortgaged && <span className="text-red-600"> (mortgaged)</span>}
                {space.type === 'property' && (prop.hasHotel || prop.houses > 0) && (
                  <span className="text-neutral-500">
                    {' '}
                    · {prop.hasHotel ? 'Hotel' : `${prop.houses}h`}
                  </span>
                )}
              </span>
              <span className="flex gap-1.5">
                {space.type === 'property' && (
                  <button
                    type="button"
                    disabled={!canSellHouse(prop.spaceId)}
                    onClick={() => sellHouse(prop.spaceId)}
                    className="rounded border border-neutral-300 px-2 py-0.5 text-xs disabled:opacity-30"
                  >
                    Sell bldg (+${space.houseCost / 2})
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canMortgage(prop.spaceId)}
                  onClick={() => mortgageProperty(prop.spaceId)}
                  className="rounded border border-neutral-300 px-2 py-0.5 text-xs disabled:opacity-30"
                >
                  Mortgage (+${space.mortgageValue})
                </button>
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-red-200 pt-2">
        <span className="text-sm font-semibold">Cash now: ${player.cash}</span>
        <div className="flex gap-2">
          <button type="button" onClick={onBankrupt} className="rounded bg-red-700 px-3 py-1.5 text-xs font-medium text-white">
            Declare Bankruptcy
          </button>
          <button
            type="button"
            disabled={player.cash < targetCash}
            onClick={onSettled}
            className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
