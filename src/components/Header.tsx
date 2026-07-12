import { useGameStore } from '../store/gameStore';

export function Header() {
  const pot = useGameStore((s) => s.bank.freeParkingPot);
  const potEnabled = useGameStore((s) => s.settings.freeParkingPot);
  const playerCount = useGameStore((s) => s.players.length);

  return (
    <header className="no-print sticky top-0 z-20 border-b border-neutral-200 bg-emerald-700 text-white">
      <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
        <div>
          <h1 className="text-lg font-bold leading-tight">Monopoly Banker</h1>
          <p className="text-xs text-emerald-100">{playerCount} player{playerCount === 1 ? '' : 's'}</p>
        </div>
        {potEnabled && (
          <div className="rounded-lg bg-emerald-800 px-3 py-1.5 text-right">
            <p className="text-[10px] uppercase tracking-wide text-emerald-200">Free Parking</p>
            <p className="text-base font-bold">${pot}</p>
          </div>
        )}
      </div>
    </header>
  );
}
