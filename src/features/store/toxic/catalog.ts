import { EMOTES, EMOTE_SETS, type Emote, type EmoteSetId } from '@/features/emotes/emotes';
import { ART_IDS } from '@/features/zone-match/dark-arts/names';
import { DARK_ART_GOALS, MOMENTS, MOMENT_TIMING, type Moment } from '@/features/zone-match/dark-arts/moments';

/** The Toxic Cards as the Store sells them (backend 20261226234100_toxic_cards.sql, 20261226240200_toxic_cards_trim.sql). */

export type ToxicArt = (typeof ART_IDS)[number];
export const isToxicArt = (id: string): id is ToxicArt => (ART_IDS as readonly string[]).includes(id);
export const isToxicGoal = (id: string): boolean => (DARK_ART_GOALS as readonly string[]).includes(id);

export type ToxicItem = { slug: string } & ({ kind: 'goal' | 'moment'; id: ToxicArt; moment: Moment | null } | { kind: 'emotes'; id: EmoteSetId });

const goals: ToxicItem[] = DARK_ART_GOALS.map((id) => ({ kind: 'goal', id, slug: `zm_cel_${id}`, moment: null }));
/** Each once, by the moment it was made for: the auction plays the other games'. */
const moments: ToxicItem[] = (Object.entries(MOMENTS) as [Moment, readonly ToxicArt[]][]).flatMap(([moment, ids]) =>
  ids.filter((id) => !isToxicGoal(id) && moment !== 'auctionWon').map((id): ToxicItem => ({ kind: 'moment', id, slug: `toxic_moment_${id}`, moment })));
const emotes: ToxicItem[] = (Object.keys(EMOTE_SETS) as EmoteSetId[]).map((id) => ({ kind: 'emotes', id, slug: `toxic_emotes_${id}` }));

/** Every animation together, whatever it plays after (owner 12-26); each card says when. */
export const TOXIC_SHELF = { 'toxic-celebrations': [...goals, ...moments], 'toxic-emotes': emotes } as const satisfies Record<string, readonly ToxicItem[]>;
export type ToxicShelfId = keyof typeof TOXIC_SHELF;
export const TOXIC_SHELF_IDS = Object.keys(TOXIC_SHELF) as ToxicShelfId[];
export const TOXIC_ITEMS: readonly ToxicItem[] = [...goals, ...moments, ...emotes];

export const TOXIC_CELEBRATIONS = goals.length + moments.length;
export const TOXIC_EMOTES = EMOTES.length;

/** Every moment it plays at, the one it was made for first (a goal celebration's own is a goal in Quiz Match, which is no moment here). */
export const momentsOf = (id: string): Moment[] => {
  const own = momentOf(id);
  const all = (Object.keys(MOMENTS) as Moment[]).filter((moment) => (MOMENTS[moment] as readonly string[]).includes(id) && moment !== own && moment !== 'auctionGoal');
  return own ? [own, ...all] : all;
};

export const momentOf = (id: string): Moment | null => moments.flatMap((item) => (item.id === id && item.kind === 'moment' ? [item.moment] : []))[0] ?? null;

/** How long one plays in the Store (s), as in the match it is for. */
export function timingOf(id: string): { length: number; rate: number } {
  const moment = momentOf(id);
  return moment ? MOMENT_TIMING[moment] : { length: 3, rate: 1 };
}

/** The recorded clip of a celebration and its still (recorded from the game on /dev/dark-arts?store). */
export const clipOf = (id: string) => ({ video: `/assets/store/toxic/${id}.mp4`, still: `/assets/store/toxic/${id}.webp` });

/** What the pack's card shows off, best first, each with the emote that goes with it. */
export const TOXIC_REEL: readonly { art: ToxicArt; emote: Emote }[] = [
  { art: 'clown', emote: 'too_easy' },
  { art: 'binday', emote: 'pub_team' },
  { art: 'baby', emote: 'delete_game' },
  { art: 'crime', emote: 'finished' },
  { art: 'doormat', emote: 'free_points' },
  { art: 'watchagain', emote: 'fetch_ball' },
  { art: 'eyetest', emote: 'guessing' },
  { art: 'stamp', emote: 'under_your_nose' },
];

/** The pack's own lime, for its wrapper and emote art only. */
export const TOXIC_ART = { main: '#B6FF3C', deep: '#1D3B0A', floor: '#11200A' } as const;
/** Its cards, sheets and buttons use the system's colours. */
export const TOXIC = { main: '#FFE500', deep: '#0D2A4A', floor: '#051A32' } as const;
