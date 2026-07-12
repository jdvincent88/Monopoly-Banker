import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { computeNetWorth } from '../lib/netWorth';
import { computeBadges } from '../lib/achievements';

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
        {winner?.photoUrl && (
          <img src={winner.photoUrl} alt="" className="mx-auto mb-2 h-20 w-20 rounded-full object-cover" />
        )}
        <p className="text-sm uppercase tracking-wide text-neutral-500">Game Over</p>
        {winner ? (
          <h1 className="mt-1 text-2xl font-bold">
            🏆 {winner.token} <span style={{ color: winner.color }}>{winner.name}</span> wins!
          </h1>
        ) : (
          <h1 className="mt-1 text-2xl font-bold">Game Over</h1>
        )}
      </div>

      <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Final Standings</p>
        <ol className="flex flex-col gap-2">
          {standings.map(({ player, worth }, i) => {
            const badges = computeBadges(player, properties, player.id === winnerId);
            return (
              <li
                key={player.id}
                className={`rounded px-2 py-1.5 text-sm ${player.id === winnerId ? 'bg-emerald-50 font-semibold' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="text-neutral-400">{i + 1}.</span>
                    {player.photoUrl ? (
                      <img src={player.photoUrl} alt="" className="h-5 w-5 rounded-full object-cover" />
                    ) : (
                      <span className="h-3 w-3 rounded-full" style={{ background: player.color }} />
                    )}
                    <span>{player.token}</span>
                    {player.name}
                    {player.bankrupt && (
                      <span className="text-xs font-normal text-red-600">
                        {player.leftVoluntarily ? 'LEFT' : 'BANKRUPT'}
                      </span>
                    )}
                  </span>
                  <span>${worth}</span>
                </div>
                {badges.length > 0 && (
                  <p className="mt-0.5 flex flex-wrap gap-2 text-xs font-normal">
                    {badges.map((b) => (
                      <span key={b.label} title={b.label}>
                        {b.icon} {b.label}
                      </span>
                    ))}
                  </p>
                )}
              </li>
            );
          })}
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
