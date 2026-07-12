import { getSpace } from '../data/board';
import type { PropertyState } from '../types';

export function computeNetWorth(
  playerId: string,
  properties: Record<string, PropertyState>,
  cash: number,
): number {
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
