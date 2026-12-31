/** What this device remembers of a player and the star outfits: the one they looked at, and how often one was offered. */
interface Memory { looked?: string; day?: string; ignored?: number; restUntil?: number }

const KEY = "qb.starPace.";
const DAY_MS = 24 * 60 * 60 * 1000;
/** Offered this many days without a look inside: a rest. */
const IGNORED = 5;
const REST_MS = 14 * DAY_MS;

/** Where storage is blocked: remembered for this visit. */
const visit = new Map<string, Memory>();
const read = (userId: string): Memory => {
  const here = visit.get(userId);
  if (here) return here;
  try {
    return (JSON.parse(localStorage.getItem(KEY + userId) ?? "{}") as Memory | null) ?? {};
  } catch {
    return {};
  }
};
const write = (userId: string, memory: Memory) => {
  try {
    localStorage.setItem(KEY + userId, JSON.stringify(memory));
    visit.delete(userId);
  } catch {
    visit.set(userId, memory);
  }
};
const dayOf = (now: number) => new Date(now).toDateString();

/** The outfit whose window they opened last. */
export const lookedAt = (userId: string | null): string | null => (userId && read(userId).looked) || null;

export function noteLooked(userId: string, packId: string): void {
  write(userId, { looked: packId, day: read(userId).day });
}

/** Once a day; not while resting, unless it is the one they save for. */
export function mayOffer(userId: string | null, saving: boolean, now = Date.now()): boolean {
  if (!userId) return false;
  const { day, restUntil = 0 } = read(userId);
  return day !== dayOf(now) && (saving || restUntil <= now);
}

export function noteOffered(userId: string, now = Date.now()): void {
  const memory = read(userId);
  if (memory.day === dayOf(now)) return;
  const ignored = (memory.ignored ?? 0) + 1;
  write(userId, { looked: memory.looked, day: dayOf(now), ...(ignored >= IGNORED ? { restUntil: now + REST_MS } : { ignored, restUntil: memory.restUntil }) });
}
