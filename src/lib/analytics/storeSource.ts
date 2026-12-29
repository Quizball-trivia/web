export type StoreSource = 'menu' | 'coin_pill' | 'play_profile' | 'customise' | 'dress_up' | 'shirt_goal' | 'news_card';

/** A tap that never became a store view must not label a later one. */
const FRESH_MS = 30_000;

let marked: { source: StoreSource; at: number } | null = null;

/** Call on the tap of a link to the Store: the view it leads to is recorded as coming from there. */
export function markStoreSource(source: StoreSource): void {
  marked = { source, at: Date.now() };
}

export function takeStoreSource(): StoreSource | 'other' {
  const mark = marked;
  marked = null;
  return mark && Date.now() - mark.at < FRESH_MS ? mark.source : 'other';
}

const RETURNED_KEY = 'qb.store.returned';
let returnedNow: string[] = [];

/** Whether this checkout's outcome is new here: the page a payment returns to can be reloaded before it is collected. */
export function firstReturn(sessionId: string, outcome: string): boolean {
  const mark = `${sessionId}:${outcome}`;
  try {
    // Both: a full storage still reads, but keeps nothing new.
    returnedNow = [...new Set([...(window.sessionStorage.getItem(RETURNED_KEY)?.split(' ') ?? []), ...returnedNow])];
  } catch {
    // Storage blocked: remembered for this page view only.
  }
  if (returnedNow.includes(mark)) return false;
  returnedNow = [...returnedNow, mark].slice(-20);
  try {
    window.sessionStorage.setItem(RETURNED_KEY, returnedNow.join(' '));
  } catch {
    // As above.
  }
  return true;
}
