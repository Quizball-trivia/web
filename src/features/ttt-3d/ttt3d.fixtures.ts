/**
 * Invented content for the 3D Tic-Tac-Toe prototype. The repository is public: no real player, club, category or answer
 * may appear here — only the playground's invented universe (features/playground/fixtures/universe). Every invented
 * footballer is given invented clubs and invented honours, so each square has a few invented right answers.
 */

import { PLAYERS } from '@/features/playground/fixtures/universe';
import type { AvatarCustomization } from '@/types/game';
import type { FootballGridCriterionView } from '@/lib/realtime/socket.types';

export interface TttCategory {
  id: string;
  label: string;
  /** What kind of header it is (a crest colour for clubs, a badge for honours). */
  kind: 'club' | 'honour';
  color: string;
  /** Real-data mode only (a local pack): the criterion as the real game draws it. */
  real?: Omit<FootballGridCriterionView, 'id'>;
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
  /** Real-data mode only: the player's id and photo. */
  id?: string;
  image?: string | null;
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
  /** Real-data mode only: each square's right answers (names). */
  answers?: string[][];
}

const club = (id: string) => TTT_CLUBS.find((c) => c.id === id)!;
const honour = (id: string) => TTT_HONOURS.find((h) => h.id === id)!;

/** One board per game of the series (then round again). */
export const TTT_BOARDS: TttBoard[] = [
  { cols: [club('aurora'), club('brisa'), club('nube')], rows: [honour('selva'), honour('ten'), honour('captain')] },
  { cols: [club('brisa'), club('trueno'), club('aurora')], rows: [honour('boot'), honour('keeper'), honour('cup')] },
  { cols: [club('nube'), club('aurora'), club('trueno')], rows: [honour('captain'), honour('cup'), honour('ten')] },
];

/**
 * What the lab plays with: the invented boards, or real boards from a local pack (`.dev-data/ttt-real.json`, gitignored,
 * made from the local database, served by the dev-only `/api/dev/ttt-pack`) so the owner sees real players and their
 * photos. Never committed. The page picks one set before the lab mounts (`setTttContent`).
 */
export interface TttContent {
  boards: TttBoard[];
  footballers: TttFootballer[];
  real: boolean;
}
const INVENTED: TttContent = { boards: TTT_BOARDS, footballers: TTT_FOOTBALLERS, real: false };
export let tttContent: TttContent = INVENTED;
/** The set the lab plays with from now on (null: the invented one). */
export function setTttContent(content: TttContent | null) {
  tttContent = content ?? INVENTED;
}

type RealCriterion = Omit<FootballGridCriterionView, 'labelEn'> & { label: string };

const realCategory = ({ label, ...c }: RealCriterion): TttCategory => ({
  id: c.id,
  label,
  kind: c.family === 'club' ? 'club' : 'honour',
  color: '#FFFFFF',
  real: { ...c, labelEn: label },
});

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isCriterion = (c: unknown): c is RealCriterion => !!c && typeof c === 'object' && isText((c as RealCriterion).id) && isText((c as RealCriterion).label) && isText((c as RealCriterion).family);
const isAxis = (a: unknown): a is RealCriterion[] => Array.isArray(a) && a.length === 3 && a.every(isCriterion) && new Set(a.map((c) => c.id)).size === 3;

/** Parse a pack: every board 3 rows, 3 columns and 9 answer lists naming footballers in the roster; else null. */
export function parseRealPack(raw: unknown): TttContent | null {
  const pack = raw as { boards?: unknown; footballers?: unknown } | null;
  if (!pack || !Array.isArray(pack.boards) || !Array.isArray(pack.footballers) || !pack.boards.length) return null;
  const roster = pack.footballers.filter((f): f is { name: string; id: string; image?: unknown } => !!f && isText(f.name) && isText(f.id));
  if (roster.length !== pack.footballers.length) return null;
  const names = new Set(roster.map((f) => f.name));
  const boards: TttBoard[] = [];
  for (const b of pack.boards as { rows?: unknown; cols?: unknown; answers?: unknown }[]) {
    if (!b || !isAxis(b.rows) || !isAxis(b.cols) || !Array.isArray(b.answers) || b.answers.length !== 9) return null;
    const answers = b.answers as unknown[];
    if (!answers.every((cell) => Array.isArray(cell) && cell.length > 0 && cell.every((n) => isText(n) && names.has(n)))) return null;
    boards.push({ rows: b.rows.map(realCategory) as TttBoard['rows'], cols: b.cols.map(realCategory) as TttBoard['cols'], answers: answers as string[][] });
  }
  const footballers = roster.map((f) => ({ name: f.name, clubs: [], honours: [], id: f.id, image: isText(f.image) ? f.image : null }));
  return { boards, footballers, real: true };
}

/** The local real-data pack, if there is one (dev only); null: play the invented boards. */
export async function fetchRealPack(): Promise<TttContent | null> {
  try {
    const res = await fetch('/api/dev/ttt-pack', { cache: 'no-store' });
    return res.ok ? parseRealPack(await res.json()) : null;
  } catch {
    return null;
  }
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * The footballer a typed name means: the exact name first, then accents and case ignored. Two footballers can share a
 * folded name (two spellings that differ only in an accent): `prefer` picks the one that fits, so a right answer is never judged as its namesake.
 */
export function findFootballer(name: string, prefer?: (f: TttFootballer) => boolean): TttFootballer | undefined {
  const key = fold(name);
  if (!key) return undefined;
  const exact = tttContent.footballers.filter((f) => f.name === name.trim());
  const all = exact.length ? exact : tttContent.footballers.filter((f) => fold(f.name) === key);
  return (prefer && all.find(prefer)) ?? all[0];
}

/** Does this invented footballer fit the square (row honour × column club)? */
export function fits(f: TttFootballer, board: TttBoard, cell: number): boolean {
  if (board.answers) return board.answers[cell]?.includes(f.name) ?? false;
  const row = board.rows[Math.floor(cell / 3)];
  const col = board.cols[cell % 3];
  const has = (c: TttCategory) => (c.kind === 'club' ? f.clubs.includes(c.id) : f.honours.includes(c.id));
  return has(row) && has(col);
}

/** Name suggestions while typing (every invented name: the list never narrows to the right answers). */
export function suggest(query: string, used: ReadonlySet<string>, limit = 5): string[] {
  const q = fold(query);
  if (!q) return [];
  return tttContent.footballers.map((f) => f.name)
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

/** Each invented footballer's face in a claimed square (no photos: one of our avatars, the same one every time). */
const FACE_SKINS = ['skin_male_white', 'skin_male_white_alt', 'skin_male_dark', 'skin_male_dark_alt'];
const FACE_HAIR = ['hair_boy_basic', 'hair_buzz', 'hair_cornrows', 'hair_curly_crop', 'hair_high_afro', 'hair_messy_fringe', 'hair_short_twists', 'hair_side_part', 'hair_side_shave', 'hair_spiky', 'hair_wave', 'hair_mullet'];
const FACE_KITS = ['jersey_green', 'jersey_blue', 'jersey_yellow', 'jersey_violet', 'jersey_red', 'jersey_neon_training'];
export function footballerFace(name: string): AvatarCustomization {
  let h = 7;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return { skin: FACE_SKINS[h % FACE_SKINS.length], hair: FACE_HAIR[(h >>> 3) % FACE_HAIR.length], jersey: FACE_KITS[(h >>> 7) % FACE_KITS.length] } as AvatarCustomization;
}
