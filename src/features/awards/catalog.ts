/**
 * Season honours prototype (/dev/awards). Rules: docs/season3/AWARDS-WHEN-AND-WHY.md (owner 7 Dec): things you complete
 * during the season give what you wear or use; results after the season give trophies you lift; the era gives one.
 * Names are ours: no FIFA / UEFA / France Football names, marks or trophy shapes. Earned only, never sold.
 */

import type { ItemRarity } from '@/features/store/rarity';

export type AwardLevel = 1 | 2 | 3 | 4 | 5;

/** What the award puts in your collection (each one is drawn by the prototype's art). */
export type AwardItemKind =
  | 'trophy' | 'frame' | 'title' | 'ball' | 'boots' | 'gloves' | 'kit' | 'celebration' | 'armband' | 'sticker' | 'album_cover'
  | 'game_item' | 'stand_name' | 'statue'
  // Completion rewards (COMPLETION-AWARDS-DESIGN.md): a pin (the page crest, the “100” seal), your featured sticker, a card animation, a pack.
  | 'pin' | 'featured_sticker' | 'card_animation' | 'pack';

export interface AwardItem {
  kind: AwardItemKind;
  name: string;
}

/**
 * When it is decided. 'season': the moment you complete it, during the season (the shared unlock plays then).
 * 'close': results, awarded once from the final standings (the "Season 3 results" run on your first visit after).
 * 'era': across 4 seasons, at the close of every 4th (the Ball of the Era).
 */
export type AwardWhen = 'season' | 'close' | 'era';

/** How results are grouped on Awards Night and in the cabinet (during-season awards: 'complete'). */
export type AwardGroup = 'complete' | 'game' | 'overall' | 'position' | 'special' | 'era';

export interface AwardDef {
  id: string;
  /** The stage's words in the player's language (season awards); English defaults otherwise. */
  labels?: { night?: string; seasonLine?: string; goesTo?: string; team?: string };
  when: AwardWhen;
  group: AwardGroup;
  /** The trophy you lift (results only), keyed into the art's trophy registry. */
  trophy?: string;
  /** Metal of that trophy. */
  metal?: 'gold' | 'silver' | 'bronze';
  /** The engraving on its plate when it isn't this season's ("S2", a game's name); default "S3". */
  plate?: string;
  /** The season it belongs to when not this one (the Awards Night and envelope say "Season 2"); default 3. */
  seasonNo?: number;
  name: string;
  level: AwardLevel;
  rarity: ItemRarity;
  /** What you complete. */
  how: string;
  /** Rough people per season (28-day prod data, AWARDS review §3). */
  perSeason: string;
  items: AwardItem[];
  /** Completion family (COMPLETION-AWARDS-DESIGN.md §2); results have none. */
  family?: 'album' | 'games' | 'cabinet' | 'everyday' | 'locker' | 'road' | 'capstone';
  /** Shown on the way to another award, not an award of its own (Hall of Famer's 100 seal). */
  milestone?: boolean;
  /** Owner hasn't approved the idea yet. */
  proposal?: boolean;
  /** One per game (GOAT of a game): the game it belongs to. */
  game?: GoatGame;
}

/** The ranked games whose GOAT item is drawn in the prototype, with that game's golden item. */
export const GOAT_GAMES = [
  { id: 'quiz-match', name: 'Kick Off', item: 'Golden Whistle' },
  { id: 'tic-tac-toe', name: 'Tic Tac Toe', item: 'Golden Grid' },
  { id: 'darts-501', name: 'Darts 501', item: 'Golden Darts' },
  { id: 'tenable', name: 'Tenable', item: 'Golden Board' },
  { id: 'football-draft', name: 'Football Draft', item: 'Golden Notebook' },
  { id: 'played-for-both', name: 'Played for Both', item: 'Golden Crests' },
  { id: 'minesweeper', name: 'Minesweeper', item: 'Golden Flag' },
  { id: 'what-minute', name: 'What Minute?', item: 'Golden Stopwatch' },
  { id: 'closest-wins', name: 'Closest Wins', item: 'Golden Tape' },
  { id: 'name-chain', name: 'Name Chain', item: 'Golden Chain' },
] as const;
export type GoatGame = (typeof GOAT_GAMES)[number]['id'];

type Def = Omit<AwardDef, 'when' | 'group'>;
const during = (d: Def): AwardDef => ({ ...d, when: 'season', group: 'complete' });
const result = (group: AwardGroup, d: Def): AwardDef => ({ ...d, when: 'close', group });

/** 1. During the season: complete it, get it now (things you wear or use). */
const DURING: AwardDef[] = [
  during({ id: 'album-page', family: 'album', name: 'Page Complete', level: 1, rarity: 'common', how: 'Finish a page of the Shmanini album (9 / 9)', perSeason: 'thousands', items: [{ kind: 'pack', name: '1 free pack' }, { kind: 'pin', name: 'Page crest' }] }),
  during({ id: 'collector', family: 'album', name: 'Collector', level: 3, rarity: 'epic', how: 'All 108 Shmanini stickers (all 12 pages)', perSeason: 'a few hundred', items: [{ kind: 'frame', name: 'Album frame' }, { kind: 'album_cover', name: 'Gold album cover' }, { kind: 'sticker', name: 'Album Gold sticker' }, { kind: 'title', name: 'Collector' }] }),
  during({ id: 'all-extras', family: 'album', name: 'Holo Me', level: 3, rarity: 'legendary', how: 'All 12 Extras', perSeason: 'dozens', items: [{ kind: 'featured_sticker', name: 'Your sticker · No. 00' }] }),
  ...GOAT_GAMES.map((g) => during({ id: `goat-${g.id}`, family: 'games', name: `GOAT · ${g.name}`, level: 3, rarity: 'legendary', how: `Reach GOAT tier in ${g.name}`, perSeason: 'a few dozen', items: [{ kind: 'game_item', name: g.item }], game: g.id })),
  during({ id: 'treble', family: 'games', name: 'Treble', level: 4, rarity: 'legendary', how: 'GOAT in 3 games', perSeason: 'a handful', items: [{ kind: 'frame', name: 'Sash frame (your 3 games)' }] }),
  during({ id: 'grand-slam', family: 'games', name: 'Grand Slam', level: 5, rarity: 'iconic', how: 'GOAT in all 10 games', perSeason: '0–3', items: [{ kind: 'kit', name: 'Golden kit' }, { kind: 'frame', name: 'Ten frame' }] }),
  during({ id: 'hall-of-famer', family: 'cabinet', milestone: true, name: '100 badges', level: 1, rarity: 'epic', how: '100 different badges, on the way to Full Cabinet', perSeason: 'dozens', items: [{ kind: 'pin', name: '“100” seal on your badge list' }] }),
  during({ id: 'complete-cabinet', family: 'cabinet', name: 'Full Cabinet', level: 4, rarity: 'legendary', how: 'Every badge earnable this season', perSeason: 'a handful', items: [{ kind: 'frame', name: 'Cabinet frame (your 3 pins on its shelf)' }, { kind: 'title', name: 'Full Cabinet' }] }),
  during({ id: 'every-title', family: 'cabinet', name: 'Every Title', level: 3, rarity: 'legendary', how: 'Every title earnable this season', perSeason: 'a handful', items: [{ kind: 'title', name: 'Name on the Shirt (woven label)' }] }),
  during({ id: 'ever-present', family: 'everyday', name: 'Ever-present', level: 3, rarity: 'legendary', how: 'Play every day of the season (completes on the last day)', perSeason: '20–40', items: [{ kind: 'armband', name: 'Teal day-count band' }] }),
  during({ id: 'full-locker', family: 'locker', name: 'Full Locker', level: 3, rarity: 'legendary', how: 'Every earn-only item + 1 item per slot bought with coins from play', perSeason: 'dozens', items: [{ kind: 'card_animation', name: 'Locker door' }] }),
  during({ id: 'road-complete', family: 'road', name: 'Road Complete', level: 2, rarity: 'epic', how: 'Season Road level 50 (its own finisher rewards)', perSeason: 'hundreds', items: [{ kind: 'frame', name: 'Finisher frame' }, { kind: 'title', name: 'Finisher' }, { kind: 'celebration', name: 'Road celebration' }] }),
  during({ id: 'perfect-season', family: 'capstone', name: 'Perfect Season', level: 5, rarity: 'iconic', how: 'Every award above in one season', perSeason: '0–3', items: [{ kind: 'frame', name: 'White card (every tag sewn on)' }, { kind: 'statue', name: 'Your statue at your stadium gate' }, { kind: 'title', name: 'Perfect Season S3' }] }),
];

/** 2. After the season: results we award from the final standings (trophies you lift). */
const RESULTS: AwardDef[] = [
  ...GOAT_GAMES.map((g) => result('game', { id: `cup-${g.id}`, name: `${g.name} Season Cup`, trophy: 'season-cup', metal: 'gold', level: 4, rarity: 'iconic', how: `No. 1 in ${g.name}'s final table`, perSeason: '1', items: [{ kind: 'trophy', name: `${g.name} Season Cup` }, { kind: 'title', name: `No. 1 · ${g.name}` }], game: g.id })),
  result('overall', { id: 'golden-ball', name: 'Golden Ball', trophy: 'golden-ball', metal: 'gold', level: 5, rarity: 'iconic', how: 'Best season overall (ranked Season Score)', perSeason: '1', items: [{ kind: 'ball', name: 'The Golden Ball' }, { kind: 'frame', name: 'Golden Ball S3 · engraved' }, { kind: 'stand_name', name: 'Stand named after you' }, { kind: 'sticker', name: 'Legends of S3 sticker' }] }),
  result('overall', { id: 'silver-ball', name: 'Silver Ball', trophy: 'golden-ball', metal: 'silver', level: 5, rarity: 'legendary', how: '2nd best season overall', perSeason: '1', items: [{ kind: 'ball', name: 'Silver Ball' }, { kind: 'frame', name: 'Silver Ball S3' }] }),
  result('overall', { id: 'bronze-ball', name: 'Bronze Ball', trophy: 'golden-ball', metal: 'bronze', level: 5, rarity: 'legendary', how: '3rd best season overall', perSeason: '1', items: [{ kind: 'ball', name: 'Bronze Ball' }, { kind: 'frame', name: 'Bronze Ball S3' }] }),
  result('overall', { id: 'team-of-season', name: 'Team of the Season', trophy: 'team-of-season', metal: 'gold', level: 4, rarity: 'legendary', how: 'Top 11 Season Score', perSeason: '11', items: [{ kind: 'trophy', name: 'Team of the Season plaque' }, { kind: 'frame', name: 'Team of the Season' }] }),
  result('position', { id: 'golden-boot', name: 'Golden Boot', trophy: 'boot', metal: 'gold', level: 5, rarity: 'iconic', how: 'Most ranked wins', perSeason: '1', items: [{ kind: 'trophy', name: 'Golden Boot' }, { kind: 'boots', name: 'Golden boots' }, { kind: 'title', name: 'Golden Boot S3' }] }),
  result('position', { id: 'silver-boot', name: 'Silver Boot', trophy: 'boot', metal: 'silver', level: 4, rarity: 'legendary', how: '2nd most ranked wins', perSeason: '1', items: [{ kind: 'trophy', name: 'Silver Boot' }, { kind: 'boots', name: 'Silver boots' }] }),
  result('position', { id: 'bronze-boot', name: 'Bronze Boot', trophy: 'boot', metal: 'bronze', level: 4, rarity: 'legendary', how: '3rd most ranked wins', perSeason: '1', items: [{ kind: 'trophy', name: 'Bronze Boot' }, { kind: 'boots', name: 'Bronze boots' }] }),
  result('position', { id: 'golden-glove', name: 'Golden Glove', trophy: 'glove', metal: 'gold', level: 5, rarity: 'iconic', how: 'Most perfect matches', perSeason: '1', items: [{ kind: 'trophy', name: 'Golden Glove' }, { kind: 'gloves', name: 'Golden gloves' }, { kind: 'title', name: 'Golden Glove S3' }] }),
  result('position', { id: 'playmaker', name: 'Playmaker', trophy: 'playmaker', metal: 'gold', level: 4, rarity: 'iconic', how: 'Best average rank across all 10 games', perSeason: '1', items: [{ kind: 'trophy', name: 'Playmaker trophy' }, { kind: 'title', name: 'Playmaker S3' }] }),
  result('position', { id: 'the-wall', name: 'The Wall', trophy: 'the-wall', metal: 'gold', level: 4, rarity: 'iconic', how: 'Best ranked win rate (300+ ranked matches)', perSeason: '1', items: [{ kind: 'trophy', name: 'The Wall shield' }, { kind: 'title', name: 'The Wall S3' }] }),
  result('special', { id: 'challenger-cup', name: 'Challenger Cup', trophy: 'challenger-cup', metal: 'silver', level: 4, rarity: 'iconic', how: 'Most places climbed in the overall table from week 6 to close (100+ ranked matches)', perSeason: '1', items: [{ kind: 'trophy', name: 'Challenger Cup' }, { kind: 'title', name: 'Challenger S3' }] }),
  result('special', { id: 'nations-globe', name: 'Nations Globe', trophy: 'nations-globe', metal: 'gold', level: 4, rarity: 'iconic', how: "Best country (its top 20 members' Season Score); its best player is captain", perSeason: '1 country', items: [{ kind: 'trophy', name: 'Nations Globe' }, { kind: 'armband', name: 'Captain armband' }, { kind: 'frame', name: 'Gold star over your flag' }] }),
  result('special', { id: 'breakthrough', name: 'Breakthrough', trophy: 'breakthrough', metal: 'gold', level: 4, rarity: 'legendary', how: 'Best new player of the season', perSeason: '1', items: [{ kind: 'trophy', name: 'Rising star' }, { kind: 'frame', name: 'Breakthrough' }, { kind: 'title', name: 'Breakthrough S3' }] }),
];

/** 3. Across seasons: given at the close of every 4th season, only if deserved. */
const ERA: AwardDef[] = [
  { id: 'super-golden-ball', when: 'era', group: 'era', name: 'Ball of the Era', trophy: 'super-golden-ball', metal: 'gold', level: 5, rarity: 'iconic', how: 'Best total Season Score over 4 seasons, and at least one Golden Ball in them', perSeason: '1 per 4 seasons, or none', items: [{ kind: 'trophy', name: 'Ball of the Era' }, { kind: 'title', name: 'Ball of the Era · S3–S6' }] },
];

export const AWARDS: AwardDef[] = [...DURING, ...RESULTS, ...ERA];

/** Retired on 7 Dec (Quadruple dropped; No. 1 became the Season Cups): kept so older ids still resolve. */
const RETIRED: AwardDef[] = [
  result('game', { id: 'number-one', name: 'No. 1', level: 4, rarity: 'iconic', how: 'Top of a game’s ranking at season close', perSeason: '1 per game', items: [{ kind: 'game_item', name: 'Engraved golden item' }] }),
  during({ id: 'quadruple', name: 'Quadruple', level: 4, rarity: 'legendary', how: 'GOAT in 4 games', perSeason: 'a handful', items: [{ kind: 'trophy', name: 'Quadruple trophy' }] }),
];

export const awardById = (id: string) => AWARDS.find((a) => a.id === id) ?? RETIRED.find((a) => a.id === id);

/** The demo player (invented) and what they earned this season, for the profile and in-game views. */
export const DEMO_EARNED: string[] = ['album-page', 'collector', 'hall-of-famer', 'goat-darts-501', 'goat-tenable', 'goat-tic-tac-toe', 'treble', 'road-complete', 'ever-present', 'cup-darts-501', 'golden-boot', 'the-wall'];

/** Progress toward the during-season awards for the demo player (the profile shows these as bars). */
export const DEMO_PROGRESS: Record<string, { have: number; of: number }> = {
  'album-page': { have: 9, of: 9 },
  collector: { have: 108, of: 108 },
  'all-extras': { have: 7, of: 12 },
  'hall-of-famer': { have: 100, of: 100 },
  'complete-cabinet': { have: 117, of: 122 },
  'every-title': { have: 21, of: 29 },
  'full-locker': { have: 31, of: 40 },
  'road-complete': { have: 50, of: 50 },
  'grand-slam': { have: 3, of: 10 },
  'perfect-season': { have: 2, of: 8 },
};
