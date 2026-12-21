/**
 * Who won what in Season 2, for the prototype. Real winners live only in a local pack (`.dev-data/season2-awards.json`,
 * gitignored, made from prod by hand; served by the dev-only `/api/dev/season2-pack`). The repository is public, so the
 * code holds an invented sample: made-up nicknames, invented looks, invented numbers.
 */

import type { AvatarCustomization } from '@/types/game';
import type { Tier } from '@/features/flair/catalog';
import type { TotsSlot } from './catalog';

export interface S2Player {
  nick: string;
  country: string | null;
  club: string | null;
  look: AvatarCustomization | null;
  joined?: string;
  rp?: number | null;
  tier?: Tier | null;
  /** Season 2 days played, plays and different games. */
  days?: number | null;
  plays?: number | null;
  games?: number | null;
  wrapped?: S2Wrapped;
  /** Event places they won (Weekend League weeks, the Season 1 World Cup). */
  events?: { slug: string; place: number; at: string }[];
}

export interface S2Win {
  award: string;
  nick: string;
  /** Why, in one line ("58,240 RP · 978 wins"). */
  stat: string;
  /** Ambassador: the country it is for. */
  country?: string;
}

/** A player's Season 2 story (the Wrapped): made from their play, in the local pack only. */
export interface S2Wrapped {
  /** Days played, as indexes from the first day of the season (0 … 142). */
  days: number[];
  plays: number;
  games: number;
  /** `key`: the activity's game key (named in the player's language); `game`: a ready name (the invented sample). */
  top: { game: string; plays: number; key?: string }[];
  streak: { len: number; from: string; to: string };
  bigDay: { date: string; plays: number };
  first: string;
  /** Where they stand among every Season 2 member (top x %). */
  topPlaysPct: number | null;
  topDaysPct: number | null;
  qm?: { matches: number | null; wins: number | null; goals: number | null; correct: number | null; ms: number | null };
  ttt?: { matches: number | null; wins: number | null };
  auction?: { matches: number | null; wins: number | null };
  hours?: number | null;
  /** Georgia time; ISO weekday (1 Monday … 7 Sunday). */
  favHour?: number | null;
  favDow?: number | null;
  rival?: { nick: string; country: string | null; n: number; w: number; l: number };
}

export interface S2Pack {
  real: boolean;
  /** The season number (2 when not given). */
  season?: number;
  /** Georgia days in the season (the story's calendar); 143 for Season 2 when not given. */
  seasonDays?: number;
  /** ISO start of the season (day 0 of the calendar). */
  seasonFrom?: string;
  /** The season's country / club board trophies (event awards) the member won. */
  boards?: Array<{ id: string; eventSlug: string; place: number }>;
  totals: { members: number; d5: number; d20: number; placed: number; goat: number };
  players: Record<string, S2Player>;
  wins: S2Win[];
  /** Team of the Season: who stands where, and the stat that put them there. */
  /** userId: the member's profile (absent for private members and in the prototype). */
  tots?: { slot: TotsSlot; nick: string; stat: string; userId?: string }[];
}

const look = (skin: string, hair: string, jersey: string): AvatarCustomization => ({ skin, hair, jersey }) as AvatarCustomization;

/** Invented sample (code, tests, committed screenshots). */
export const SAMPLE_PACK: S2Pack = {
  real: false,
  totals: { members: 21000, d5: 3200, d20: 420, placed: 5100, goat: 27 },
  players: Object.fromEntries(
    ([
      ['VARELO9', 'AR', look('skin_male_white', 'hair_boy_basic', 'jersey_gold_champion'), 'GOAT', 41200, 140, 2600, 31],
      ['kitolo_7', 'GR', look('skin_male_dark', 'hair_short_twists', 'jersey_blue'), 'GOAT', 38800, 143, 2900, 30],
      ['marzen10', 'ES', look('skin_male_white_alt', 'hair_side_part', 'jersey_red'), 'GOAT', 36100, 98, 1700, 22],
      ['Dunaro', 'CO', look('skin_male_dark_alt', 'hair_cornrows', 'jersey_yellow'), 'Legend', 9100, 60, 900, 18],
      ['pabli.uy', 'UY', look('skin_male_white', 'hair_messy_fringe', 'jersey_violet'), 'Captain', 5200, 44, 610, 25],
      ['zeta_fc', 'MX', look('skin_male_dark', 'hair_buzz', 'jersey_green'), 'Key Player', 6100, 30, 450, 14],
      ['Olvido22', 'TR', look('skin_male_white_alt', 'hair_wave', 'jersey_neon_training'), 'Starting11', 4300, 12, 120, 6],
      ['Brisa_4', 'BR', look('skin_male_dark_alt', 'hair_high_afro', 'jersey_yellow'), 'GOAT', 30100, 90, 1300, 20],
      ['nubecito', 'PE', look('skin_male_white', 'hair_spiky', 'jersey_red'), 'GOAT', 28800, 80, 1100, 16],
      ['Truenazo', 'CL', look('skin_male_dark', 'hair_side_shave', 'jersey_blue'), 'GOAT', 27400, 75, 990, 19],
      ['aurora.gk', 'IT', look('skin_male_white_alt', 'hair_buzz', 'jersey_green'), 'GOAT', 26200, 70, 870, 12],
    ] as const).map(([nick, country, l, tier, rp, days, plays, games]) => [nick, { nick, country, club: null, look: l, tier: tier as Tier, rp, days, plays, games }]),
  ),
  wins: [
    { award: 's2-champion', nick: 'VARELO9', stat: '41,200 RP · 902 wins' },
    { award: 's2-silver', nick: 'kitolo_7', stat: '38,800 RP' },
    { award: 's2-bronze', nick: 'marzen10', stat: '36,100 RP' },
    { award: 's2-peoples', nick: 'marzen10', stat: '480 wins vs real people (91 %)' },
    { award: 's2-ever-present', nick: 'kitolo_7', stat: 'Played all 143 days' },
    { award: 's2-cup-tenable', nick: 'Dunaro', stat: '560 points over 58 days' },
    { award: 's2-explorer', nick: 'pabli.uy', stat: '25 different games' },
    { award: 's2-night-owl', nick: 'zeta_fc', stat: '190 matches between 1 and 6 am' },
  ],
  tots: [
    { slot: 'st', nick: 'VARELO9', stat: '2,100 goals' },
    { slot: 'lw', nick: 'zeta_fc', stat: '3.6 s per answer' },
    { slot: 'rw', nick: 'Truenazo', stat: '2.0 goals / match' },
    { slot: 'cam', nick: 'marzen10', stat: '480 wins vs people' },
    { slot: 'cm', nick: 'kitolo_7', stat: '13,000 correct answers' },
    { slot: 'dm', nick: 'Brisa_4', stat: '90 % wins' },
    { slot: 'lb', nick: 'nubecito', stat: '540 clean sheets' },
    { slot: 'cb1', nick: 'Dunaro', stat: '93 % correct' },
    { slot: 'cb2', nick: 'pabli.uy', stat: '94 % vs people' },
    { slot: 'rb', nick: 'Olvido22', stat: '1,000 matches' },
    { slot: 'gk', nick: 'aurora.gk', stat: '0.25 conceded / match' },
    { slot: 'mgr', nick: 'kitolo_7', stat: 'Every daily, 140 days' },
  ],
};

export async function fetchSeason2Pack(): Promise<S2Pack | null> {
  try {
    const res = await fetch('/api/dev/season2-pack', { cache: 'no-store' });
    if (!res.ok) return null;
    const pack = (await res.json()) as S2Pack;
    return pack && pack.players && Array.isArray(pack.wins) ? { ...pack, real: true } : null;
  } catch {
    return null;
  }
}

/** Wrapped is for active players only (owner 10 Dec): 20+ days, the Season 2 Regular bar. Below it, straight to the badge. */
export const WRAPPED_MIN_DAYS = 20;
export const hasWrapped = (p: S2Player | undefined): p is S2Player & { wrapped: S2Wrapped } => !!p?.wrapped && p.wrapped.days.length >= WRAPPED_MIN_DAYS;

/**
 * The Wrapped is open for 2 weeks after the season closes (owner 10 Dec): it plays on the first login inside the window
 * and can be watched again from the profile until it ends; then it is gone (the rewards stay for good).
 */
export const WRAPPED_DAYS = 14;
/** Prototype: when Season 2 closed (the real date is the Season 3 launch). */
export const S2_CLOSED_AT = new Date('2026-12-10T00:00:00+04:00');
export const wrappedUntil = (closedAt: Date = S2_CLOSED_AT) => new Date(closedAt.getTime() + WRAPPED_DAYS * 86_400_000);
export const wrappedOpen = (now: Date, closedAt: Date = S2_CLOSED_AT) => now >= closedAt && now < wrappedUntil(closedAt);

/** A player's Season 2 awards (ids), with what everyone of their activity gets. */
export function awardsOf(pack: S2Pack, nick: string): { ids: string[]; wins: S2Win[] } {
  const p = pack.players[nick];
  const wins = pack.wins.filter((w) => w.nick === nick).slice();
  const ids = ['s2-badge'];
  if ((p?.days ?? 0) >= 5) ids.push('s2-frame');
  if ((p?.days ?? 0) >= 20) ids.push('s2-frame-live');
  if (p?.tier) ids.push('s2-tier-frame');
  // Team of the Season comes from the XI (the sample has no s2-tots wins of its own).
  const spot = pack.tots?.find((t) => t.nick === nick);
  if (spot && !wins.some((w) => w.award === 's2-tots')) wins.push({ award: 's2-tots', nick, stat: spot.stat });
  return { ids: [...ids, ...wins.map((w) => w.award)], wins };
}

/** The invented champion's story (the sample pack). */
SAMPLE_PACK.players.VARELO9.wrapped = {
  days: Array.from({ length: 143 }, (_, i) => i).filter((i) => i % 17 !== 5),
  plays: 2600,
  games: 31,
  top: [
    { game: 'Kick Off', plays: 1300 },
    { game: 'Tenable', plays: 210 },
    { game: 'Football Draft', plays: 160 },
    { game: 'Darts 501', plays: 120 },
    { game: 'True or False', plays: 110 },
  ],
  streak: { len: 88, from: '2026-08-02', to: '2026-10-28' },
  bigDay: { date: '2026-10-11', plays: 41 },
  first: '2026-07-21',
  topPlaysPct: 0.1,
  topDaysPct: 0.3,
  qm: { matches: 1100, wins: 902, goals: 2100, correct: 11800, ms: 4300 },
  ttt: { matches: 40, wins: 25 },
  auction: { matches: 12, wins: 4 },
  hours: 64,
  favHour: 21,
  favDow: 7,
  rival: { nick: 'kitolo_7', country: 'GR', n: 14, w: 8, l: 6 },
};
