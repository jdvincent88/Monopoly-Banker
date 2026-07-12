export type ScanPayload = { kind: 'player'; playerId: string } | { kind: 'space'; spaceId: string };

const PLAYER_PREFIX = 'MB:PLAYER:';
const SPACE_PREFIX = 'MB:SPACE:';

export function encodePlayerCode(playerId: string): string {
  return `${PLAYER_PREFIX}${playerId}`;
}

export function encodeSpaceCode(spaceId: string): string {
  return `${SPACE_PREFIX}${spaceId}`;
}

export function decodeScanCode(raw: string): ScanPayload | null {
  const text = raw.trim();
  if (text.startsWith(PLAYER_PREFIX)) return { kind: 'player', playerId: text.slice(PLAYER_PREFIX.length) };
  if (text.startsWith(SPACE_PREFIX)) return { kind: 'space', spaceId: text.slice(SPACE_PREFIX.length) };
  return null;
}
