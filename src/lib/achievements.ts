import { COLOR_GROUPS } from '../data/board';
import type { PlayerToken, PropertyState } from '../types';

export interface Badge {
  icon: string;
  label: string;
}

export function computeBadges(
  player: PlayerToken,
  properties: Record<string, PropertyState>,
  isWinner: boolean,
): Badge[] {
  const badges: Badge[] = [];
  const owned = Object.values(properties).filter((p) => p.ownerId === player.id);

  const ownsFullMonopoly = Object.values(COLOR_GROUPS).some((group) =>
    group.every((id) => properties[id]?.ownerId === player.id),
  );
  if (ownsFullMonopoly) badges.push({ icon: '🏘️', label: 'Landlord' });
  if (owned.length >= 10) badges.push({ icon: '🏙️', label: 'Tycoon' });
  if (player.jailVisitCount >= 3) badges.push({ icon: '🚔', label: 'Jailbird' });
  if (player.bankruptciesCaused > 0) badges.push({ icon: '💥', label: 'Bankrupter' });
  if (isWinner) badges.push({ icon: '👑', label: 'Champion' });

  return badges;
}
