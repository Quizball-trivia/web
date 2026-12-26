/**
 * Where a Dark Art belongs: one is equipped for each of these, but not every one has one to equip. The ids are the
 * store's and the server's (quizball-backend: moments.ts holds the same list).
 */

export const DARK_ART_GOALS = ['binday', 'funeral', 'selfie', 'tissue', 'eyetest', 'nap', 'shower', 'crime', 'clown', 'baby', 'watchagain', 'kickme'] as const;

export const MOMENTS = {
  kickoffSave: ['nottoday', 'autograph'],
  kickoffWon: ['doormat'],
  // (The auction's three and the rival's miss have none now, owner 12-26: the games still play one there once there is.)
  auctionWon: [],
  auctionGoal: [],
  auctionTitle: [],
  gridSquare: ['stamp', 'undernose'],
  gridMiss: [],
  gridWon: DARK_ART_GOALS,
} as const satisfies Record<string, readonly string[]>;
export type Moment = keyof typeof MOMENTS;
export const MOMENT_IDS = Object.keys(MOMENTS) as Moment[];

/** What a seat plays at each moment: the one it equipped, or everything it owns when it has not chosen. */
export type SeatMoments = Partial<Record<Moment, string[]>>;

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Which one a seat plays now. `key` names the event (a lot, a claim), so every screen at the table picks the same one. */
export function pickMoment(moments: SeatMoments | null | undefined, moment: Moment, key: string): string | null {
  const known: readonly string[] = MOMENTS[moment];
  const ids = (moments?.[moment] ?? []).filter((id) => known.includes(id));
  return ids.length ? ids[hash(key) % ids.length] : null;
}

/** Something to play there (one this build still has: a dropped one holds nothing up). */
export const hasMoment = (seats: readonly (SeatMoments | null | undefined)[], ...which: Moment[]) => seats.some((m) => which.some((moment) => pickMoment(m, moment, '') !== null));

/** How long each plays where it plays (s), and how much faster than it is written: a sale waits for nobody. */
export const MOMENT_TIMING: Record<Moment, { length: number; rate: number }> = {
  kickoffSave: { length: 2.4, rate: 1.2 },
  kickoffWon: { length: 3.4, rate: 1 },
  auctionWon: { length: 1.7, rate: 1.15 },
  auctionGoal: { length: 1.9, rate: 1 },
  auctionTitle: { length: 3.4, rate: 1 },
  gridSquare: { length: 1.9, rate: 1 },
  gridMiss: { length: 1.7, rate: 1 },
  gridWon: { length: 3.4, rate: 1 },
};

/** From a ball landing on the goal wall to the scene starting there (ms): the square shows whose it is first. */
export const GRID_SCENE_GAP_MS = 260;
/** How long after a wrong answer's ball lands the rival's scene over it is done (ms); 0 when the rival has none. What would cover the scene waits this long. */
export const gridMissSceneMs = (rival: SeatMoments | null | undefined) => (hasMoment([rival], 'gridMiss') ? GRID_SCENE_GAP_MS + MOMENT_TIMING.gridMiss.length * 1000 : 0);
