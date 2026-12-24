/**
 * Season 2 awards (owner 10 Dec; docs/season3/SEASON2-AWARDS-2026-12-10.md, local): what every Season 2 player gets,
 * the season's trophies, a champion for every game and the special medals. Rules only — who won comes from the data
 * (a local pack in development, the season close in production), never from code. Names are ours.
 */

import type { AwardDef } from '@/features/awards/catalog';
import type { TrophyId } from '@/features/awards/art/trophies';

export const S2 = { season: 2, from: '20 Jul 2026', to: 'Season 3 launch', plate: 'S2' } as const;

/** The medal art's emblems (drawn in art.tsx). */
export type MedalIcon = 'armband' | 'lightning' | 'book' | 'compass' | 'calendar' | 'star' | 'crown' | 'moon' | 'sunrise' | 'shield' | 'flag';

export type S2Group = 'everyone' | 'trophy' | 'game' | 'medal';

export interface S2Award extends AwardDef {
  s2: S2Group;
  /** Medals: the emblem and its enamel colour. */
  icon?: MedalIcon;
  enamel?: string;
  /** Game champions: the game's name on the cup's plate (short). */
  gameName?: string;
  /** The title it gives ("S2 Champion"). */
  title?: string;
}

type Base = Pick<S2Award, 'id' | 'name' | 'how' | 'perSeason' | 'items'> & Partial<S2Award>;
const trophy = (t: TrophyId, metal: 'gold' | 'silver' | 'bronze', d: Base): S2Award => ({
  when: 'close', group: 'overall', level: 5, rarity: metal === 'gold' ? 'iconic' : 'legendary', trophy: t, metal, plate: S2.plate, seasonNo: S2.season, s2: 'trophy', ...d,
});
const medal = (icon: MedalIcon, enamel: string, d: Base): S2Award => ({ when: 'close', group: 'special', level: 3, rarity: 'legendary', seasonNo: S2.season, s2: 'medal', icon, enamel, ...d });

/** 1. For everyone who played (stacked by how much they played). */
export const EVERYONE: S2Award[] = [
  { id: 's2-badge', s2: 'everyone', when: 'close', group: 'special', level: 1, rarity: 'common', name: 'Season 2', how: 'Played at least once in Season 2', perSeason: 'every player', title: 'Season 2', items: [{ kind: 'pin', name: 'Season 2 badge' }, { kind: 'title', name: 'Season 2' }] },
  { id: 's2-frame', s2: 'everyone', when: 'close', group: 'special', level: 2, rarity: 'rare', name: 'Season 2 frame', how: 'Played on 5+ days of Season 2', perSeason: 'a few thousand', items: [{ kind: 'frame', name: 'Season 2 frame' }] },
  { id: 's2-frame-live', s2: 'everyone', when: 'close', group: 'special', level: 3, rarity: 'epic', name: 'Season 2 Regular', how: 'Played on 20+ days of Season 2', perSeason: 'a few hundred', title: 'S2 Regular', items: [{ kind: 'frame', name: 'Season 2 frame, animated' }, { kind: 'title', name: 'S2 Regular' }] },
  { id: 's2-tier-frame', s2: 'everyone', when: 'close', group: 'special', level: 2, rarity: 'epic', name: 'Final rank frame', how: 'Placed in ranked Kick Off: your final tier, stamped "S2"', perSeason: 'every placed player', items: [{ kind: 'frame', name: 'S2 · Kick Off · {tier}' }] },
];

/** 2. The season's trophies (lifted on the night). */
export const TROPHIES_S2: S2Award[] = [
  trophy('golden-ball', 'gold', { id: 's2-champion', name: 'Season 2 Champion', title: 'S2 Champion', how: 'No. 1 of ranked Kick Off at the close', perSeason: '1', items: [{ kind: 'ball', name: 'The Golden Ball (seen in your matches)' }, { kind: 'frame', name: 'Champion frame, engraved' }, { kind: 'title', name: 'S2 Champion' }] }),
  trophy('golden-ball', 'silver', { id: 's2-silver', name: 'Silver Ball', title: 'S2 Silver Ball', how: 'No. 2 of ranked Kick Off', perSeason: '1', items: [{ kind: 'ball', name: 'Silver ball' }, { kind: 'title', name: 'S2 Silver Ball' }] }),
  trophy('golden-ball', 'bronze', { id: 's2-bronze', name: 'Bronze Ball', title: 'S2 Bronze Ball', how: 'No. 3 of ranked Kick Off', perSeason: '1', items: [{ kind: 'ball', name: 'Bronze ball' }, { kind: 'title', name: 'S2 Bronze Ball' }] }),
  trophy('season-cup', 'gold', { id: 's2-peoples', name: "People's Champion", title: "People's Champion", plate: "People's", how: 'Most ranked wins against real people', perSeason: '1', items: [{ kind: 'trophy', name: "People's Cup" }, { kind: 'title', name: "People's Champion" }] }),
  trophy('the-wall', 'gold', { id: 's2-invincible', name: 'Invincible', title: 'Invincible', how: 'Best ranked win rate (200+ matches)', perSeason: '1', items: [{ kind: 'trophy', name: 'Invincible shield' }, { kind: 'title', name: 'Invincible' }] }),
  trophy('boot', 'gold', { id: 's2-record', name: 'Record Breaker', title: 'Record Breaker', how: 'Most goals in one Kick Off', perSeason: '1', items: [{ kind: 'boots', name: 'Golden boots' }, { kind: 'title', name: 'Record Breaker' }] }),
  trophy('breakthrough', 'gold', { id: 's2-breakthrough', name: 'Breakthrough', title: 'S2 Breakthrough', how: 'Best player who joined during Season 2', perSeason: '1', items: [{ kind: 'trophy', name: 'Rising star' }, { kind: 'title', name: 'S2 Breakthrough' }] }),
  trophy('team-of-season', 'gold', { id: 's2-tots', name: 'Team of the Season', title: 'TOTS S2', how: 'One of the season\'s best in every game: each place on the pitch is a game (XI, bench, manager)', perSeason: '19', items: [{ kind: 'trophy', name: 'Team of the Season plaque' }, { kind: 'frame', name: 'TOTS S2 card' }] }),
];

/** 3. A champion for every game (its daily table's total score, or 1st places in rooms). */
export const GAMES_S2: { id: string; name: string; plate: string }[] = [
  { id: 'tic-tac-toe', name: 'Tic Tac Toe', plate: 'Tic Tac Toe' },
  { id: 'auction', name: 'Auction', plate: 'Auction' },
  { id: 'tenable', name: 'Tenable', plate: 'Tenable' },
  { id: 'football-draft', name: 'Football Draft', plate: 'Draft' },
  { id: 'played-for-both', name: 'Played for Both', plate: 'Both' },
  { id: 'minesweeper', name: 'Minesweeper', plate: 'Mines' },
  { id: 'what-minute', name: 'What Minute?', plate: 'Minute' },
  { id: 'darts-501', name: 'Darts 501', plate: 'Darts' },
  { id: 'name-chain', name: 'Name Chain', plate: 'Chain' },
  { id: 'closest-wins', name: 'Closest Wins', plate: 'Closest' },
  { id: 'clues', name: 'Who Am I?', plate: 'Who Am I?' },
  { id: 'codenames', name: 'Codenames', plate: 'Codenames' },
  { id: 'dato-falso', name: 'Dato falso', plate: 'Dato falso' },
  { id: 'connections', name: 'Connections', plate: 'Connect' },
  { id: 'horserace', name: 'Horserace', plate: 'Horserace' },
  { id: 'ultimo', name: 'Último', plate: 'Último' },
  { id: 'guess-the-goal', name: 'Guess the Goal', plate: 'Goal' },
  { id: 'daily-classics', name: 'Daily Classics', plate: 'Dailies' },
];
export const GAME_CUPS: S2Award[] = GAMES_S2.map((g) => ({
  ...trophy('season-cup', 'gold', { id: `s2-cup-${g.id}`, name: `${g.name} Champion`, title: `${g.name} Champion S2`, plate: g.plate, how: `No. 1 of ${g.name} in Season 2`, perSeason: '1', items: [{ kind: 'trophy', name: `${g.name} Cup` }, { kind: 'title', name: `${g.name} Champion S2` }] }),
  level: 4,
  s2: 'game' as const,
  gameName: g.name,
}));

/** 4. Special medals (one person each; the season's stories). */
export const MEDALS: S2Award[] = [
  medal('armband', '#0E9A97', { id: 's2-ever-present', name: 'Ever-present', title: 'Ever-present', how: 'Played every day of the season', perSeason: '1–5', items: [{ kind: 'armband', name: 'Captain armband' }, { kind: 'title', name: 'Ever-present' }] }),
  medal('lightning', '#F2B705', { id: 's2-lightning', name: 'Lightning', title: 'Lightning', how: 'Fastest average answer (200+ Kick Off matches)', perSeason: '1', items: [{ kind: 'card_animation', name: 'Lightning card animation' }, { kind: 'title', name: 'Lightning' }] }),
  medal('book', '#7A4CD9', { id: 's2-encyclopedia', name: 'Encyclopedia', title: 'Encyclopedia', how: 'Most correct Kick Off answers', perSeason: '1', items: [{ kind: 'title', name: 'Encyclopedia' }] }),
  medal('compass', '#1F9D55', { id: 's2-explorer', name: 'Explorer', title: 'Explorer', how: 'Played the most different games', perSeason: '1–2', items: [{ kind: 'title', name: 'Explorer' }] }),
  medal('calendar', '#1645FF', { id: 's2-daily-hero', name: 'Daily Hero', title: 'Daily Hero', how: 'Most daily-game days', perSeason: '1', items: [{ kind: 'title', name: 'Daily Hero' }] }),
  medal('star', '#E0457B', { id: 's2-all-round', name: 'All-Rounder', title: 'All-Rounder', how: 'Top 3 in the most daily games', perSeason: '1', items: [{ kind: 'title', name: 'All-Rounder' }] }),
  medal('crown', '#D93A3A', { id: 's2-room-king', name: 'Room King', title: 'Room King', how: 'Won the most different room games', perSeason: '1', items: [{ kind: 'title', name: 'Room King' }] }),
  medal('moon', '#273A8C', { id: 's2-night-owl', name: 'Night Owl', title: 'Night Owl', how: 'Most matches between 1 and 6 am', perSeason: '1', items: [{ kind: 'title', name: 'Night Owl' }] }),
  medal('sunrise', '#F07B2E', { id: 's2-early-bird', name: 'Early Bird', title: 'Early Bird', how: 'Most matches between 6 and 9 am', perSeason: '1', items: [{ kind: 'title', name: 'Early Bird' }] }),
  medal('shield', '#6B7A90', { id: 's2-old-guard', name: 'Old Guard', title: 'Old Guard', how: 'Oldest account still playing', perSeason: '1', items: [{ kind: 'title', name: 'Old Guard' }] }),
  medal('flag', '#0B7A75', { id: 's2-ambassador', name: 'Ambassador', title: 'Ambassador', how: 'No. 1 of their country (outside Georgia)', perSeason: 'one per country', items: [{ kind: 'title', name: 'No. 1 · {Country}' }] }),
];

export const S2_AWARDS: S2Award[] = [...EVERYONE, ...TROPHIES_S2, ...GAME_CUPS, ...MEDALS];
export const s2Award = (id: string) => S2_AWARDS.find((a) => a.id === id);

/** The order a player's awards play in on the login night: trophies (smallest first), cups, medals; the Balls last. */
export function nightOrder(ids: readonly string[]): S2Award[] {
  const rank = (a: S2Award) =>
    a.s2 === 'medal' ? 1 : a.s2 === 'game' ? 2 : a.id === 's2-champion' ? 9 : a.id === 's2-silver' || a.id === 's2-bronze' ? 8 : a.id === 's2-tots' ? 7 : 3;
  return ids.map(s2Award).filter((a): a is S2Award => !!a && a.s2 !== 'everyone').sort((a, b) => rank(a) - rank(b));
}

/**
 * Team of the Season across every game (owner 10 Dec: "not only ranked, all game modes"): each place on the pitch is a
 * game, the player in it is one of that game's best of the season, and the 19 places (XI, 7 on the bench, the manager)
 * are filled together so no one appears twice and each stands as near the top of their game as possible. `x`/`y`: the
 * spot on a pitch drawn attacking upwards (% of its width/height); bench and manager sit under it.
 */
export const TOTS_POSITIONS = [
  { slot: 'st', pos: 'ST', role: 'Striker', game: 'Kick Off', why: 'Most goals', x: 50, y: 13 },
  { slot: 'lw', pos: 'LW', role: 'Left wing', game: 'Darts 501', why: 'Pinpoint precision', x: 17, y: 21 },
  { slot: 'rw', pos: 'RW', role: 'Right wing', game: 'What Minute?', why: 'Perfect timing', x: 83, y: 21 },
  { slot: 'cam', pos: 'CAM', role: 'Playmaker', game: 'Codenames', why: 'Finds the hidden link', x: 72, y: 43 },
  { slot: 'cm', pos: 'CM', role: 'Box-to-box', game: 'Auction', why: 'Runs the transfer market', x: 28, y: 43 },
  { slot: 'dm', pos: 'CDM', role: 'Holding mid', game: 'Football Draft', why: 'Builds the team', x: 50, y: 56 },
  { slot: 'lb', pos: 'LB', role: 'Left-back', game: 'Played for Both', why: 'Covers both sides of the pitch', x: 12, y: 70 },
  { slot: 'cb1', pos: 'CB', role: 'Centre-back', game: 'Tic Tac Toe', why: 'Blocks every line', x: 35, y: 75 },
  { slot: 'cb2', pos: 'CB', role: 'Centre-back', game: 'Dato falso', why: 'Spots the fake', x: 65, y: 75 },
  { slot: 'rb', pos: 'RB', role: 'Right-back', game: 'Tenable', why: 'Goes the full distance', x: 88, y: 70 },
  { slot: 'gk', pos: 'GK', role: 'Goalkeeper', game: 'Minesweeper', why: 'Safe hands: never touches a mine', x: 50, y: 90 },
  { slot: 's1', pos: 'SUB', role: 'Bench', game: 'Closest Wins', why: 'Closest to the number', x: 0, y: 0 },
  { slot: 's2', pos: 'SUB', role: 'Bench', game: 'Name Chain', why: 'Keeps the chain going', x: 0, y: 0 },
  { slot: 's3', pos: 'SUB', role: 'Bench', game: 'Who Am I?', why: 'Reads the clues', x: 0, y: 0 },
  { slot: 's4', pos: 'SUB', role: 'Bench', game: 'Connections', why: 'Sees the links', x: 0, y: 0 },
  { slot: 's5', pos: 'SUB', role: 'Bench', game: 'Horserace', why: 'Wins the race', x: 0, y: 0 },
  { slot: 's6', pos: 'SUB', role: 'Bench', game: 'Último', why: 'Has the last word', x: 0, y: 0 },
  { slot: 's7', pos: 'SUB', role: 'Bench', game: 'Guess the Goal', why: 'Knows every goal', x: 0, y: 0 },
  { slot: 'mgr', pos: 'MGR', role: 'Manager', game: 'Daily Classics', why: 'Never misses a daily', x: 0, y: 0 },
] as const;
export type TotsSlot = (typeof TOTS_POSITIONS)[number]['slot'];
const BENCH = new Set<string>(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 'mgr']);
export const isOnPitch = (slot: TotsSlot) => !BENCH.has(slot);
