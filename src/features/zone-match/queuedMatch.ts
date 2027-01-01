// Set by the Ranked 2.0 queue screen when it hands a match to the room, so the room's way back is the queue.
export const ZONE_QUEUED_MATCH_KEY = 'zone-queued-match';

export function markZoneQueuedMatch(matchId: string): void {
  try {
    sessionStorage.setItem(ZONE_QUEUED_MATCH_KEY, matchId);
  } catch { /* storage may be unavailable: full time then offers the room's rematch */ }
}

export function isZoneQueuedMatch(matchId: string): boolean {
  try {
    return sessionStorage.getItem(ZONE_QUEUED_MATCH_KEY) === matchId;
  } catch {
    return false;
  }
}
