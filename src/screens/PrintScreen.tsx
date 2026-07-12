import { BOARD } from '../data/board';
import { useGameStore } from '../store/gameStore';
import { QrCode } from '../components/QrCode';
import { encodePlayerCode, encodeSpaceCode } from '../lib/scanCodes';

function priceLabel(space: (typeof BOARD)[number]): string {
  if (space.type === 'property' || space.type === 'railroad' || space.type === 'utility') {
    return `$${space.price}`;
  }
  if (space.type === 'tax') return `$${space.amount}`;
  return '';
}

export function PrintScreen() {
  const players = useGameStore((s) => s.players);

  return (
    <div className="flex flex-col gap-4">
      <div className="no-print flex items-center justify-between rounded-lg border border-neutral-200 bg-white p-3">
        <p className="text-sm text-neutral-600">
          Print this page, then cut out each card. Tape the board-space cards onto (or next to) the
          matching square on your physical board. Give each player their own card to keep at hand.
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className="ml-3 shrink-0 rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white"
        >
          Print
        </button>
      </div>

      {players.length > 0 && (
        <section>
          <h2 className="no-print mb-2 text-base font-semibold">Player Cards</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-neutral-400 p-3 text-center"
              >
                {p.photoUrl ? (
                  <img src={p.photoUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: p.color }}
                    aria-hidden
                  />
                )}
                <QrCode value={encodePlayerCode(p.id)} size={120} />
                <p className="text-sm font-semibold">
                  {p.token} {p.name}
                </p>
                <p className="text-[10px] text-neutral-500">Player Card</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="no-print mb-2 text-base font-semibold">Board Space Cards</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BOARD.map((space) => (
            <div
              key={space.id}
              className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-neutral-400 p-3 text-center break-inside-avoid"
            >
              <QrCode value={encodeSpaceCode(space.id)} size={120} />
              <p className="text-sm font-semibold leading-tight">{space.name}</p>
              {priceLabel(space) && <p className="text-[10px] text-neutral-500">{priceLabel(space)}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
