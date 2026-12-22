/**
 * That this browser was just in a Tic Tac Toe or Auction match. A guest has no connection outside game and room pages,
 * so a reopened tab needs a reason to resolve one. Only a hint: the server's answer decides whether anything shows.
 */
const KEY = 'qb.live.match';
const MAX_AGE_MS = 2 * 60 * 60 * 1000;
const REFRESH_MS = 60_000;

type Hints = Partial<Record<'grid' | 'auction', { matchId: string; seenAt: number }>>;

function read(): Hints {
  try {
    const hints: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    return hints && typeof hints === 'object' ? (hints as Hints) : {};
  } catch {
    return {};
  }
}

function write(hints: Hints): void {
  try {
    if (Object.keys(hints).length) window.localStorage.setItem(KEY, JSON.stringify(hints));
    else window.localStorage.removeItem(KEY);
  } catch {
    // storage unavailable (private mode): this tab still has its own store
  }
}

export function rememberLiveMatch(game: keyof Hints, matchId: string): void {
  const hints = read();
  const known = hints[game];
  if (known?.matchId === matchId && Date.now() - known.seenAt < REFRESH_MS) return;
  write({ ...hints, [game]: { matchId, seenAt: Date.now() } });
}

/** Only that match: another tab may have written a newer one since. */
export function forgetLiveMatch(game: keyof Hints, matchId: string): void {
  const { [game]: known, ...rest } = read();
  if (known?.matchId === matchId) write(rest);
}

/** Whether this browser was in one of those matches recently (so a guest identity is worth resolving). */
export function remembersLiveMatch(): boolean {
  return Object.values(read()).some((hint) => Date.now() - (hint?.seenAt ?? 0) < MAX_AGE_MS);
}
