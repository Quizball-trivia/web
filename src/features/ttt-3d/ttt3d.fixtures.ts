/**
 * Invented content for the 3D Tic-Tac-Toe prototype. The repository is public: no real player, club, category or answer
 * may appear here — only the playground's invented universe (features/playground/fixtures/universe). Every invented
 * footballer is given invented clubs and invented honours, so each square has a few invented right answers.
 */

import { PLAYERS } from '@/features/playground/fixtures/universe';
import type { AvatarCustomization } from '@/types/game';

export interface TttCategory {
  id: string;
  label: string;
  /** What kind of header it is (a crest colour for clubs, a badge for honours). */
  kind: 'club' | 'honour';
  color: string;
}

export const TTT_CLUBS: TttCategory[] = [
  { id: 'aurora', label: 'Atlético Aurora', kind: 'club', color: '#FF9600' },
  { id: 'brisa', label: 'Real Brisa', kind: 'club', color: '#1CB0F6' },
  { id: 'nube', label: 'Deportivo Nube', kind: 'club', color: '#CE82FF' },
  { id: 'trueno', label: 'Unión Trueno', kind: 'club', color: '#FFE500' },
];

export const TTT_HONOURS: TttCategory[] = [
  { id: 'selva', label: 'Won Liga Selva', kind: 'honour', color: '#58CC02' },
  { id: 'ten', label: 'Wore the No. 10', kind: 'honour', color: '#FFFFFF' },
  { id: 'captain', label: 'Club captain', kind: 'honour', color: '#FFD700' },
  { id: 'boot', label: 'Liga Trueno top scorer', kind: 'honour', color: '#FF6B6B' },
  { id: 'keeper', label: 'Played in goal', kind: 'honour', color: '#8FA6FF' },
  { id: 'cup', label: 'Brisa Cup final', kind: 'honour', color: '#9EE6C9' },
];

export interface TttFootballer {
  name: string;
  clubs: string[];
  honours: string[];
}

/**
 * Footballer i played for clubs i and i+1 (of 4) and holds the honours of i's parity (3 of 6), so every club × honour
 * square has exactly four invented answers.
 */
export const TTT_FOOTBALLERS: TttFootballer[] = PLAYERS.map((name, i) => ({
  name,
  clubs: [TTT_CLUBS[i % 4].id, TTT_CLUBS[(i + 1) % 4].id],
  honours: [0, 2, 4].map((k) => TTT_HONOURS[(i + k) % 6].id),
}));

export interface TttBoard {
  /** Column headers (across the top). */
  cols: [TttCategory, TttCategory, TttCategory];
  /** Row headers (down the left). */
  rows: [TttCategory, TttCategory, TttCategory];
}

const club = (id: string) => TTT_CLUBS.find((c) => c.id === id)!;
const honour = (id: string) => TTT_HONOURS.find((h) => h.id === id)!;

/** One board per game of the series (then round again). */
export const TTT_BOARDS: TttBoard[] = [
  { cols: [club('aurora'), club('brisa'), club('nube')], rows: [honour('selva'), honour('ten'), honour('captain')] },
  { cols: [club('brisa'), club('trueno'), club('aurora')], rows: [honour('boot'), honour('keeper'), honour('cup')] },
  { cols: [club('nube'), club('aurora'), club('trueno')], rows: [honour('captain'), honour('cup'), honour('ten')] },
];

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function findFootballer(name: string): TttFootballer | undefined {
  const key = fold(name);
  return key ? TTT_FOOTBALLERS.find((f) => fold(f.name) === key) : undefined;
}

/** Does this invented footballer fit the square (row honour × column club)? */
export function fits(f: TttFootballer, board: TttBoard, cell: number): boolean {
  const row = board.rows[Math.floor(cell / 3)];
  const col = board.cols[cell % 3];
  const has = (c: TttCategory) => (c.kind === 'club' ? f.clubs.includes(c.id) : f.honours.includes(c.id));
  return has(row) && has(col);
}

/** Name suggestions while typing (every invented name: the list never narrows to the right answers). */
export function suggest(query: string, used: ReadonlySet<string>, limit = 5): string[] {
  const q = fold(query);
  if (!q) return [];
  return TTT_FOOTBALLERS.map((f) => f.name)
    .filter((n) => !used.has(n) && (fold(n).startsWith(q) || fold(n).split(' ').some((w) => w.startsWith(q))))
    .slice(0, limit);
}

/* ── the two seats ───────────────────────────────────────────────────── */

export interface TttLook {
  id: string;
  name: string;
  look: AvatarCustomization;
}

/** Avatar looks you can try on (kit + hair + skin; the kits are the store's). */
export const TTT_LOOKS: TttLook[] = [
  { id: 'green', name: 'Green home', look: { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' } },
  { id: 'blue', name: 'Blue away', look: { skin: 'skin_male_dark_alt', jersey: 'jersey_blue', hair: 'hair_short_twists', shorts: 'shorts_black', socks: 'socks_black' } },
  { id: 'yellow', name: 'Yellow third', look: { skin: 'skin_male_white', jersey: 'jersey_yellow', hair: 'hair_boy_basic' } },
  { id: 'violet', name: 'Violet', look: { skin: 'skin_male_dark', jersey: 'jersey_violet', hair: 'hair_cornrows' } },
  { id: 'neon', name: 'Neon training', look: { skin: 'skin_male_white', jersey: 'jersey_neon_training', hair: 'hair_boy_basic' } },
  { id: 'gold', name: 'Gold champion', look: { skin: 'skin_male_dark_alt', jersey: 'jersey_gold_champion', hair: 'hair_short_twists' } },
];

/** The mock rival and the items he bought (what you see of his). */
export const TTT_RIVAL = {
  name: 'Rival Inventado',
  look: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_short_twists', shorts: 'shorts_navy', socks: 'socks_navy' } as AvatarCustomization,
  ball: 'classicred',
  tifo: 'torch-wave',
  celebration: 'samba',
} as const;
