import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { computeNetWorth } from '../lib/netWorth';

export function GameOverScreen() {
  const players = useGameStore((s) => s.players);
  const properties = useGameStore((s) => s.properties);
  const winnerId = useGameStore((s) => s.winnerId);
  const continueGame = useGameStore((s) => s.continueGame);
  const resetGame = useGameStore((s) => s.resetGame);
  const navigate = useNavigate();

  const winner = players.find((p) => p.id === winnerId) ?? null;

  const standings = [...players]
    .map((p) => ({ player: p, worth: computeNetWorth(p.id, properties, p.cash) }))
    .sort((a, b) => b.worth - a.worth);

  return (
    <div className="flex flex-col items-center gap-5 py-8 text-center">
      <div>
        <p className="text-sm uppercase tracking-wide text-neutral-500">Game Over</p>
        {winner ? (
          <h1 className="mt-1 text-2xl font-bold">
            🏆 <span style={{ color: winner.color }}>{winner.name}</span> wins!
          </h1>
        ) : (
          <h1 className="mt-1 text-2xl font-bold">Game Over</h1>
        )}
      </div>

      <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Final Standings</p>
        <ol className="flex flex-col gap-2">
          {standings.map(({ player, worth }, i) => (
            <li
              key={player.id}
              className={`flex items-center justify-between rounded px-2 py-1.5 text-sm ${
                player.id === winnerId ? 'bg-emerald-50 font-semibold' : ''
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="text-neutral-400">{i + 1}.</span>
                <span className="h-3 w-3 rounded-full" style={{ background: player.color }} />
                {player.name}
                {player.bankrupt && (
                  <span className="text-xs font-normal text-red-600">
                    {player.leftVoluntarily ? 'LEFT' : 'BANKRUPT'}
                  </span>
                )}
              </span>
              <span>${worth}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-2">
        <button
          type="button"
          onClick={continueGame}
          className="rounded-lg border border-neutral-300 py-3 font-medium"
        >
          Keep Playing
        </button>
        <button
          type="button"
          onClick={() => {
            resetGame();
            navigate('/setup');
          }}
          className="rounded-lg bg-emerald-700 py-3 font-semibold text-white"
        >
          Start New Game
        </button>
      </div>
    </div>
  );
}
