/**
 * Where a Dark Art belongs: one is equipped for each of these, and the pack has something for every one. The ids are the
 * store's and the server's (quizball-backend: moments.ts holds the same list).
 */

export const DARK_ART_GOALS = ['binday', 'funeral', 'selfie', 'tissue', 'eyetest', 'nap', 'shower', 'crime', 'clown', 'baby', 'watchagain', 'kickme'] as const;

export const MOMENTS = {
  kickoffSave: ['nottoday', 'autograph'],
  kickoffWon: ['pramexit', 'doormat'],
  auctionWon: ['moneyrain', 'emptypockets', 'hammertime'],
  auctionGoal: ['benchdance', 'alarmclock'],
  auctionTitle: ['trophytease', 'podiumkick'],
  gridSquare: ['stamp', 'undernose'],
  gridMiss: ['slowclap', 'duncecap'],
  gridWon: ['caught', 'spraypaint', ...DARK_ART_GOALS],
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

export const hasMoment = (seats: readonly (SeatMoments | null | undefined)[], ...which: Moment[]) => seats.some((m) => which.some((moment) => (m?.[moment]?.length ?? 0) > 0));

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

/** The new ones' names (the twelve goal ones have theirs with the other celebrations). */
export const DARK_ART_NAMES: Record<string, string> = {
  nottoday: 'Not Today', autograph: 'Autograph', pramexit: 'Pram Exit', doormat: 'Doormat',
  moneyrain: 'Money Rain', emptypockets: 'Empty Pockets', hammertime: 'Hammer Time', benchdance: 'Bench Dance', alarmclock: 'Alarm Clock', trophytease: 'Trophy Tease', podiumkick: 'Podium Kick',
  stamp: 'The Stamp', undernose: 'Under Your Nose', slowclap: 'Slow Clap', duncecap: 'Dunce Cap', caught: 'Caught', spraypaint: 'Spray Paint',
};
