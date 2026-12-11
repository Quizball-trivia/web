import type { FrameRef } from '@/features/flair/FlairFrame';
import type { Tier } from '@/features/flair/catalog';
import type { SealMetal } from '@/features/flair/PlayerTitle';
import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { CLUB, PLAYERS } from '@/features/playground/fixtures/universe';
import type { AvatarCustomization } from '@/types/game';
import { AWARDS, DEMO_EARNED, DEMO_PROGRESS, GOAT_GAMES, awardById, type AwardDef, type GoatGame } from '../catalog';

export type Mode = 'demo' | 'all' | 'new';
export type View = 'self' | 'other';
/** Running: only the during-season awards are given; results (`when: 'close'` / `'era'`) come at the season close. */
export type Phase = 'running' | 'over';
export const SEASON_CLOSE = '28 Feb 2027';

/** The invented demo player. */
export const NICK = 'VARELO9';
export const DEMO_CLUB = CLUB.aurora;
export const DEMO_LOOK: AvatarCustomization = YOU_PRESET.look as AvatarCustomization;
export const GRAND_SLAM_JERSEY = 'jersey_gold_champion';

/**
 * What each state has earned. `unlocked`: awards the demo player got in the "You get it" tab (with what they need).
 * An award whose prerequisites are not all earned is never earned (Perfect Season needs every ring award, so with
 * Ever-present still running it is not earned yet).
 */
export function earnedIn(mode: Mode, phase: Phase, unlocked: readonly string[] = []): Set<string> {
  const ids = mode === 'demo' ? DEMO_EARNED : mode === 'all' ? AWARDS.map((a) => a.id) : [];
  // Ever-present completes on the season's last day, so while it runs it is still a bar.
  const set = new Set(ids.filter((id) => phase === 'over' || (awardById(id)?.when === 'season' && id !== 'ever-present')));
  if (mode === 'demo') withPrereqs(unlocked).forEach((id) => set.add(id));
  return pruneUnmet(set);
}

/** An award with everything it needs. */
export function withPrereqs(ids: readonly string[]): string[] {
  const out = new Set<string>();
  const add = (id: string) => {
    if (out.has(id)) return;
    out.add(id);
    (PREREQS[id] ?? []).forEach(add);
  };
  ids.forEach(add);
  return [...out];
}

function pruneUnmet(set: Set<string>): Set<string> {
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of set) {
      if ((PREREQS[id] ?? []).some((p) => !set.has(p))) {
        set.delete(id);
        changed = true;
      }
    }
  }
  return set;
}

const EVER_PRESENT_SO_FAR = { have: 88, of: 120 };
/** Progress toward the during-season awards. */
export const PROGRESS: Record<Mode, Record<string, { have: number; of: number }>> = {
  demo: { ...DEMO_PROGRESS, 'ever-present': EVER_PRESENT_SO_FAR },
  all: { ...Object.fromEntries(Object.entries(DEMO_PROGRESS).map(([id, p]) => [id, { have: p.of, of: p.of }])), 'complete-cabinet': { have: 122, of: 122 }, 'ever-present': EVER_PRESENT_SO_FAR },
  new: {
    'album-page': { have: 4, of: 9 }, collector: { have: 12, of: 108 }, 'all-extras': { have: 0, of: 12 }, 'hall-of-famer': { have: 6, of: 100 },
    'complete-cabinet': { have: 6, of: 122 }, 'every-title': { have: 1, of: 29 }, 'full-locker': { have: 3, of: 40 }, 'road-complete': { have: 4, of: 50 },
    'grand-slam': { have: 0, of: 10 }, 'perfect-season': { have: 0, of: 8 }, treble: { have: 0, of: 3 }, 'ever-present': { have: 1, of: 120 },
  },
};

/** Where the player stands in the results races (season running). `lead`: would win if it ended now. */
export interface Standing { id: string; text: string; lead?: boolean }
export const STANDINGS: Record<Mode, Standing[]> = {
  demo: [
    { id: 'cup-darts-501', text: 'Darts 501 Season Cup: #2' },
    { id: 'golden-boot', text: 'Golden Boot race: #4' },
    { id: 'the-wall', text: 'The Wall race: #3' },
    { id: 'playmaker', text: 'Playmaker race: #9' },
    { id: 'golden-ball', text: 'Golden Ball race: #23' },
  ],
  all: [
    { id: 'golden-ball', text: 'Golden Ball race: #1', lead: true },
    { id: 'cup-quiz-match', text: 'Season Cups: #1 in all 10 games', lead: true },
    { id: 'golden-boot', text: 'Golden Boot race: #1', lead: true },
    { id: 'golden-glove', text: 'Golden Glove race: #1', lead: true },
    { id: 'the-wall', text: 'The Wall race: #1', lead: true },
    { id: 'nations-globe', text: 'Nations Globe: Argentina #1, you are captain', lead: true },
    { id: 'super-golden-ball', text: 'Ball of the Era: season 1 of 4 (S3–S6), #1', lead: true },
  ],
  new: [
    { id: 'breakthrough', text: 'Breakthrough race: #212 new player' },
    { id: 'challenger-cup', text: 'Challenger Cup: counts from week 6' },
  ],
};

/** The game art each GOAT game uses on the profile (the Play page's panel slugs). */
export const GAME_SLUG: Record<GoatGame, string> = {
  'quiz-match': 'match',
  'tic-tac-toe': 'mini-football-grid',
  'darts-501': 'football-darts-501',
  tenable: 'tenable',
  'football-draft': 'football-draft',
  'played-for-both': 'shared-player',
  minesweeper: 'buscaminas',
  'what-minute': 'minuto',
  'closest-wins': 'daily-statSniper',
  'name-chain': 'name-chain',
};
export function gameDef(id: GoatGame) {
  return GOAT_GAMES.find((g) => g.id === id)!;
}

export type Metal = 'gold' | 'silver' | 'bronze';
export const METAL: Record<Metal, { base: string; light: string; dark: string; ink: string }> = {
  gold: { base: '#D4AF37', light: '#F1CB70', dark: '#A8740F', ink: '#3A2A00' },
  silver: { base: '#C3CBD6', light: '#E9EEF4', dark: '#7F8DA0', ink: '#1F2A38' },
  bronze: { base: '#C4844A', light: '#E2A875', dark: '#7E4A20', ink: '#2A1406' },
};
export function metalOf(a: AwardDef): Metal {
  if (a.metal) return a.metal;
  return a.rarity === 'iconic' || a.rarity === 'legendary' ? 'gold' : a.rarity === 'epic' ? 'silver' : 'bronze';
}

/** Invented season numbers for the sheet's "one of N". */
const ONE_OF: Record<string, number> = {
  'album-page': 3412, collector: 286, 'all-extras': 41, 'hall-of-famer': 37, 'complete-cabinet': 5, 'every-title': 4, 'full-locker': 33,
  'road-complete': 412, treble: 6, 'grand-slam': 2, 'ever-present': 27, 'perfect-season': 1, 'team-of-season': 11,
};
export const oneOf = (a: AwardDef) => ONE_OF[a.id] ?? (a.when === 'season' ? 24 + ((a.id.length * 7) % 19) : 1);
export const oneOfText = (a: AwardDef) => {
  const n = oneOf(a);
  return n === 1 ? 'One of one this season' : `One of ${n.toLocaleString('en')} this season`;
};

/** During-season awards carry the day they were completed; results the season's close. */
const WON: Record<string, string> = {
  'album-page': '14 Dec 2026', 'goat-darts-501': '3 Jan 2027', 'goat-tenable': '19 Jan 2027', 'goat-tic-tac-toe': '2 Feb 2027', treble: '2 Feb 2027',
  'hall-of-famer': '21 Jan 2027', 'road-complete': '11 Feb 2027', collector: '9 Feb 2027', 'all-extras': '17 Feb 2027', 'complete-cabinet': '25 Feb 2027',
};
export const wonOn = (a: AwardDef) => (a.when === 'season' ? WON[a.id] ?? '26 Feb 2027' : a.when === 'era' ? `${SEASON_CLOSE} · after 4 seasons` : `${SEASON_CLOSE} · season close`);

/** The during-season awards: the ten golden game items, then everything else you complete. */
export const GOAT_IDS = GOAT_GAMES.map((g) => `goat-${g.id}`);
export const THIS_SEASON = AWARDS.filter((a) => a.when === 'season' && !a.game).map((a) => a.id);
/** The results shelves (AWARDS-WHEN-AND-WHY §3–4). */
export const SHELVES: { id: string; name: string; ids: string[] }[] = [
  { id: 'game', name: 'Season Cups', ids: AWARDS.filter((a) => a.group === 'game').map((a) => a.id) },
  { id: 'overall', name: 'Overall', ids: AWARDS.filter((a) => a.group === 'overall').map((a) => a.id) },
  { id: 'position', name: 'Best by position', ids: AWARDS.filter((a) => a.group === 'position').map((a) => a.id) },
  { id: 'special', name: 'Specials', ids: AWARDS.filter((a) => a.group === 'special').map((a) => a.id) },
  { id: 'era', name: 'Era', ids: AWARDS.filter((a) => a.group === 'era').map((a) => a.id) },
];
export const RESULT_IDS = SHELVES.flatMap((s) => s.ids);
export const isResult = (a: AwardDef) => a.when !== 'season';

/** The trophy you hold by default: your highest-level result (the era and the Golden Ball first among equals). */
const HOLD_FIRST = ['super-golden-ball', 'golden-ball'];
export function defaultHold(earned: Set<string>): string | null {
  const won = AWARDS.filter((a) => isResult(a) && earned.has(a.id));
  won.sort((x, y) => y.level - x.level || rankOf(x.id) - rankOf(y.id));
  return won[0]?.id ?? null;
}
const rankOf = (id: string) => (HOLD_FIRST.includes(id) ? HOLD_FIRST.indexOf(id) : HOLD_FIRST.length);

/** An honour frame as the flair system draws earned frames: the stamped season frame, its metal from the tier band. */
const METAL_TIER: Record<Metal, Tier> = { gold: 'GOAT', silver: 'Starting11', bronze: 'Academy' };
export function frameOf(id: string | null): FrameRef | null {
  const a = id ? awardById(id) : undefined;
  const item = a?.items.find((i) => i.kind === 'frame');
  if (!a || !item) return null;
  const metal = metalOf(a);
  if (a.id === 'golden-ball') return { kind: 'season', tier: 'GOAT', season: 3, stamp: { top: 'Golden Ball · S3', bottom: NICK } };
  if (a.id === 'grand-slam') return { kind: 'season', tier: 'GOAT', season: 3, stamp: { top: 'Grand Slam · S3', bottom: 'All 10 GOAT' } };
  return { kind: 'season', tier: METAL_TIER[metal], season: 3, stamp: { top: 'Season 3', bottom: item.name.replace(/ S3$/, '') } };
}
export function titleOf(id: string | null): { text: string; seal: SealMetal } | null {
  const a = id ? awardById(id) : undefined;
  const item = a?.items.find((i) => i.kind === 'title');
  if (!a || !item) return null;
  return { text: item.name, seal: a.rarity === 'epic' ? 'silver' : 'gold' };
}

export type Worn = 'boots' | 'gloves' | 'armband' | 'kit';
export interface Loadout {
  frame: string | null;
  title: string | null;
  worn: Worn[];
  /** GOAT items switched off in their game. */
  off: string[];
  /** The results trophy your figure holds (AWARDS-WHEN-AND-WHY §5). */
  hold: string | null;
  /** Full Locker's card animation: the card swings out like a locker door. */
  locker?: boolean;
  /** Holo Me: your No. 00 sticker in the featured-sticker slot. */
  holo?: boolean;
}
/** What the player wears by default: the first earned pick of each kind, so it never shows an award not earned. */
export function defaultLoadout(mode: Mode, phase: Phase, earned: Set<string>): Loadout {
  const hold = defaultHold(earned);
  const first = (...ids: string[]) => ids.find((id) => earned.has(id)) ?? null;
  const kit: Worn[] = earned.has('grand-slam') ? ['kit'] : [];
  const extras = { locker: earned.has('full-locker'), holo: earned.has('all-extras') };
  if (mode === 'new') return { frame: null, title: null, worn: [], off: [], hold };
  if (phase === 'running') return mode === 'demo'
    ? { frame: first('treble'), title: first('collector'), worn: [], off: [], hold }
    : { frame: first('perfect-season', 'grand-slam'), title: first('every-title'), worn: kit, off: [], hold, ...extras };
  return mode === 'demo'
    ? { frame: first('treble'), title: first('golden-boot'), worn: ['boots', 'armband'], off: [], hold }
    : { frame: first('golden-ball', 'perfect-season'), title: first('perfect-season', 'every-title'), worn: ['boots', 'armband', ...kit], off: [], hold, ...extras };
}
export const WORN_BY_KIND: Partial<Record<string, Worn>> = { boots: 'boots', gloves: 'gloves', armband: 'armband', kit: 'kit' };

export interface DemoRank {
  game: GoatGame;
  tier: Tier | null;
  rank: number | null;
  rp: number;
  /** % to the next tier; null at the top tier. */
  progress: number | null;
  next?: { tier: Tier; rpToGo: number };
  placement?: { played: number; required: number };
}
const GOAT_ROW = (game: GoatGame, rank: number, rp: number): DemoRank => ({ game, tier: 'GOAT', rank, rp, progress: null });
export const RANKS: Record<Mode, DemoRank[]> = {
  demo: [
    GOAT_ROW('darts-501', 2, 3410),
    GOAT_ROW('tenable', 9, 3355),
    GOAT_ROW('tic-tac-toe', 31, 3120),
    { game: 'quiz-match', tier: 'Legend', rank: 212, rp: 2840, progress: 64, next: { tier: 'GOAT', rpToGo: 360 } },
    { game: 'football-draft', tier: 'World-Class', rank: 540, rp: 2290, progress: 38, next: { tier: 'Legend', rpToGo: 410 } },
  ],
  all: GOAT_GAMES.map((g, i) => GOAT_ROW(g.id, i === 0 ? 1 : 2 + ((i * 5) % 17), 3920 - i * 61)),
  new: [{ game: 'quiz-match', tier: null, rank: null, rp: 0, progress: null, placement: { played: 2, required: 5 } }],
};

export const STATS: Record<Mode, { label: string; value: string }[]> = {
  demo: [{ label: 'Matches', value: '1,284' }, { label: 'Win rate', value: '63%' }, { label: 'Wins', value: '809' }, { label: 'Win streak', value: '7' }],
  all: [{ label: 'Matches', value: '2,906' }, { label: 'Win rate', value: '78%' }, { label: 'Wins', value: '2,267' }, { label: 'Win streak', value: '23' }],
  new: [{ label: 'Matches', value: '2' }, { label: 'Win rate', value: '50%' }, { label: 'Wins', value: '1' }, { label: 'Win streak', value: '1' }],
};
export const STREAK: Record<Mode, number> = { demo: 88, all: 88, new: 1 };

const CLUB_ACCENT = ['#C0392B', '#2E86DE', '#7D3C98'];
/** Invented stickers for the album strip. */
export const STICKERS = PLAYERS.slice(0, 9).map((name, i) => ({
  num: i + 1,
  initials: name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase(),
  accent: CLUB_ACCENT[i % 3],
}));
export const ALBUM: Record<Mode, { have: number; total: number }> = { demo: { have: 108, total: 108 }, all: { have: 108, total: 108 }, new: { have: 12, total: 108 } };

/* ── Completion cabinet (COMPLETION-AWARDS-DESIGN §4): invented counts and the items still missing. ── */

/** Each GOAT game's sash colour (Treble frame). */
export const GAME_COLOR: Record<GoatGame, string> = {
  'quiz-match': '#2E9E5B', 'tic-tac-toe': '#1CB0F6', 'darts-501': '#D93A3A', tenable: '#F2B705', 'football-draft': '#7D5BD6',
  'played-for-both': '#E46A2E', minesweeper: '#5A6B7B', 'what-minute': '#14A3A0', 'closest-wins': '#C2407A', 'name-chain': '#8A9A2B',
};

/** Invented stand-ins for the album's pages (codes and colours) before the album loads. */
export const PAGES: { code: string; color: string; hem: string }[] = [
  { code: 'AUR', color: '#D93A3A', hem: '#F4F1EA' }, { code: 'BRI', color: '#1CB0F6', hem: '#0E1B3D' }, { code: 'NUB', color: '#7D5BD6', hem: '#F4F1EA' },
  { code: 'VAL', color: '#2E9E5B', hem: '#E8B923' }, { code: 'MAR', color: '#0E1B3D', hem: '#F4F1EA' }, { code: 'SOL', color: '#F2B705', hem: '#B5361C' },
  { code: 'COR', color: '#C2407A', hem: '#F4F1EA' }, { code: 'PIN', color: '#1F6E43', hem: '#F4F1EA' }, { code: 'RIO', color: '#E46A2E', hem: '#0E1B3D' },
  { code: 'LUZ', color: '#14A3A0', hem: '#F4F1EA' }, { code: 'ORO', color: '#B88A1C', hem: '#0E1B3D' }, { code: 'XTR', color: '#1645FF', hem: '#F4F1EA' },
];
/** Pages finished (9 stickers each). */
export const pagesDone = (mode: Mode) => Math.floor((PROGRESS[mode].collector?.have ?? 0) / 9);

/** Locker slots for Full Locker (each: its earn-only items plus one bought with coins from play). */
export const LOCKER_SLOTS = ['Kit', 'Boots', 'Ball', 'Frame', 'Title', 'Celebration', 'Stadium', 'Card back'];

/** Invented names for what is still missing, per award ("5 left · see which"). */
const MISSING_POOL: Record<string, string[]> = {
  collector: Array.from({ length: 96 }, (_, i) => `No. ${String(13 + i).padStart(3, '0')} · page ${(Math.floor((12 + i) / 9) % 12) + 1}`),
  'all-extras': ['Extra 03 · Rooftop Kick', 'Extra 06 · Rain Derby', 'Extra 08 · Midnight Final', 'Extra 10 · Kit Swap', 'Extra 12 · Lantern Night', 'Extra 01 · First Boots', 'Extra 02 · Tunnel Walk', 'Extra 04 · Ball Boy', 'Extra 05 · Mud Bath', 'Extra 07 · Corner Flag', 'Extra 09 · Bus Parade', 'Extra 11 · Lap of Honour'],
  'complete-cabinet': ['Clean Sheet · gold', 'Comeback · silver', 'Specialist · History', 'Utility Player', 'Professor · gold', 'Lightning Counter · gold', 'On Fire · gold', 'Mastery · Football Draft', 'All-Rounder', 'Promoted', 'Title Contender', 'Perfect Match · gold'],
  'every-title': ['Night Owl', 'Derby Day', 'Late Winner', 'The Metronome', 'Golden Hour', 'Box-to-Box', 'Iron Lung', 'Last Line', 'Super Sub', 'Number Nine', 'Cool Head', 'Shot Stopper'],
  'full-locker': ['Boots · Volt Strike (earn-only)', 'Ball · Lantern 26 (earn-only)', 'Celebration · Knee Slide (earn-only)', 'Card back · Chalkboard (coins)', 'Stadium · Harbour Ground (coins)', 'Kit · Away Teal (earn-only)', 'Frame · Kickabout (coins)', 'Title · Wall Builder (earn-only)', 'Boots · Night Runner (coins)', 'Ball · Street 99 (coins)', 'Kit · Third Stripe (coins)', 'Celebration · Salute (coins)'],
};
/** The first missing items (at most `max`) and how many more there are. */
export function missingOf(id: string, left: number, max = 8): { shown: string[]; more: number } {
  const pool = MISSING_POOL[id] ?? [];
  const shown = pool.slice(0, Math.min(left, max));
  return { shown, more: Math.max(0, left - shown.length) };
}

/**
 * The Perfect Season ring (§2, §5): every award in §2 except the 100 seal, each family's nested steps counted once
 * (Page Complete inside Collector, the GOATs and Treble inside Grand Slam). Eight segments; Games has 10 notches.
 */
export const RING = ['collector', 'all-extras', 'grand-slam', 'complete-cabinet', 'every-title', 'ever-present', 'full-locker', 'road-complete'] as const;

/** What each award needs earned first (Treble only needs any 3 GOATs, so it has none here). */
const PREREQS: Record<string, readonly string[]> = {
  'perfect-season': RING,
  'grand-slam': [...GOAT_IDS, 'treble'],
  collector: ['album-page'],
};

/** The cabinet row each during-season award sits in on the profile (`data-family`); Perfect Season has its own panel. */
export function familyOf(id: string): string {
  if (id === 'perfect-season') return 'perfect';
  return awardById(id)?.family ?? 'games';
}
