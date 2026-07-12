import { BOARD, COLOR_HEX, isOwnable } from '../data/board';
import { useGameStore } from '../store/gameStore';
import type { Ownable } from '../types';

const GROUP_ORDER: string[] = [
  'brown',
  'lightblue',
  'pink',
  'orange',
  'red',
  'yellow',
  'green',
  'darkblue',
  'railroad',
  'utility',
];

function groupKey(space: Ownable): string {
  return space.type === 'property' ? space.color : space.type;
}

export function PropertiesScreen() {
  const players = useGameStore((s) => s.players);
  const properties = useGameStore((s) => s.properties);
  const bank = useGameStore((s) => s.bank);
  const buildHouse = useGameStore((s) => s.buildHouse);
  const sellHouse = useGameStore((s) => s.sellHouse);
  const canBuildHouse = useGameStore((s) => s.canBuildHouse);
  const canSellHouse = useGameStore((s) => s.canSellHouse);
  const canMortgage = useGameStore((s) => s.canMortgage);
  const mortgageProperty = useGameStore((s) => s.mortgageProperty);
  const unmortgageProperty = useGameStore((s) => s.unmortgageProperty);

  const ownableSpaces = BOARD.filter(isOwnable);
  const grouped = GROUP_ORDER.map((key) => ({
    key,
    spaces: ownableSpaces.filter((s) => groupKey(s) === key),
  })).filter((g) => g.spaces.length > 0);

  const playerById = (id: string | null) => players.find((p) => p.id === id);

  return (
    <div className="flex flex-col gap-4 py-2">
      <p className="text-xs text-neutral-500">
        Houses left in bank: {bank.houses} · Hotels left: {bank.hotels}
      </p>
      {grouped.map((group) => (
        <section key={group.key}>
          <div className="mb-1 flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ background: COLOR_HEX[group.key] ?? '#999' }}
            />
            <h2 className="text-sm font-semibold capitalize">{group.key.replace('-', ' ')}</h2>
          </div>
          <div className="flex flex-col gap-2">
            {group.spaces.map((space) => {
              const prop = properties[space.id];
              const owner = playerById(prop.ownerId);
              return (
                <div
                  key={space.id}
                  className="rounded-lg border border-neutral-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{space.name}</span>
                    <span className="text-xs text-neutral-500">${space.price}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      {owner ? (
                        <>
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: owner.color }} />
                          {owner.name}
                          {prop.mortgaged && <span className="text-red-600"> · Mortgaged</span>}
                          {space.type === 'property' && (prop.hasHotel || prop.houses > 0) && (
                            <span className="text-emerald-700">
                              {' '}
                              · {prop.hasHotel ? 'Hotel' : `${prop.houses} house${prop.houses > 1 ? 's' : ''}`}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-neutral-400">Unowned</span>
                      )}
                    </span>
                  </div>
                  {owner && !owner.bankrupt && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {space.type === 'property' && (
                        <>
                          <button
                            type="button"
                            disabled={!canBuildHouse(space.id)}
                            onClick={() => buildHouse(space.id)}
                            className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-700 disabled:opacity-30"
                          >
                            Build {prop.houses === 4 ? 'Hotel' : 'House'}
                          </button>
                          <button
                            type="button"
                            disabled={!canSellHouse(space.id)}
                            onClick={() => sellHouse(space.id)}
                            className="rounded border border-neutral-300 px-2 py-1 text-xs disabled:opacity-30"
                          >
                            Sell Building
                          </button>
                        </>
                      )}
                      {!prop.mortgaged ? (
                        <button
                          type="button"
                          disabled={!canMortgage(space.id)}
                          onClick={() => mortgageProperty(space.id)}
                          className="rounded border border-neutral-300 px-2 py-1 text-xs disabled:opacity-30"
                        >
                          Mortgage
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => unmortgageProperty(space.id)}
                          className="rounded border border-neutral-300 px-2 py-1 text-xs"
                        >
                          Lift Mortgage (${Math.round(space.mortgageValue * 1.1)})
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
