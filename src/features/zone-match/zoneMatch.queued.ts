/** The last match this tab found through the queue (a queue match has a room of its own, so its lobby id says nothing). */
export const ZONE_QUEUED_MATCH_KEY = 'zone-queued-match';

export function isQueuedMatch(matchId: string): boolean {
  try {
    return sessionStorage.getItem(ZONE_QUEUED_MATCH_KEY) === matchId;
  } catch {
    return false;
  }
}
