/** Every home stadium as it looks from the pitch, after the real ground it is inspired by: the shape of each stand,
 * seats, roof, screens and the pieces you know it by. Names stay neutral (a city and a feature), as in the store. */

import type { TimeOfDay } from '../timeOfDay';
import { STAR_PACKS } from '@/features/star-packs/packs.generated';
import { ball, bars, dots, over, word, type Art } from './art';
import type { Pitchside } from './pitchside';
import { PITCHSIDES } from './pitchsides';
import { CORNERS, SIDES, T, topOf, type Corner, type Part, type Side, type StandShape } from './shape';

export interface Roof {
  /** Height above the last row, how far it reaches in, and how much it climbs towards the pitch. */
  up: number;
  reach: number;
  climb: number;
  /** Its underside at the back and at the front edge (a see-through roof is bright all over). */
  under: [string, string];
  edge: string;
  /** Steel: beneath the roof, standing above it, spokes to the edge, or trusses both ways under all of it. */
  steel?: { color: string; at: 'under' | 'over' | 'spokes' | 'grid' };
  /** How deep a grid hangs. */
  deep?: number;
  /** Rises, and reaches further, by place: -1 to 1 along the pitch and across it. */
  lift?: (x: number, z: number) => number;
  pull?: (x: number, z: number) => number;
  /** The opening has corners: 4 is soft, 12 is sharp. */
  square?: number;
  lamps?: boolean;
  /** Rows of floodlights on the front edge, one every so many steps. */
  banks?: number;
  /** Sky between the last row and the roof. */
  open?: boolean;
  /** One roof over stands of different heights: how high and how far back it hangs, whatever is under it. */
  over?: [height: number, back: number];
  /** Climbs to the middle of the side by this much. */
  bow?: number;
  /** A steel girder along its front edge. */
  truss?: { color: string; high: number; /** Its top rail climbs over the roof to the middle of the side by this much. */ bow?: number };
  /** How tall the band on its front edge is. */
  fascia?: number;
  /** What closes the back, bottom to top; `glow`: lit cloth from outside, on steel of this colour. */
  wall?: [string, string];
  glow?: string;
  /** Every other panel in this colour. */
  folds?: string;
  /** How close together the steel stands (1: every step). */
  every?: number;
}

export type Extra =
  | 'screenRing' | 'lid' | 'arch' | 'girders' | 'balconies' | 'lampTowers' | 'pylons' | 'tiedArches' | 'ribs'
  | 'goldLattice' | 'posts' | 'village' | 'mountain' | 'cornerScreens' | 'endScreens' | 'glowEdge' | 'cables' | 'flags' | 'goldRing' | 'crisscross' | 'rimFlags' | 'glassTowers' | 'huts' | 'cornerSlabs' | 'rimBoards' | 'masts' | 'canopies' | 'lightArms';

export interface ScreenAt { on: Part; u?: number; size?: [number, number]; y?: number; /** Further out than the roof's edge. */ out?: number }
export type Moment = 'lid' | 'wall' | 'paper' | 'flares' | 'glow' | 'cards' | 'lights';

export interface Ground {
  id: string;
  time: TimeOfDay;
  seats: [string, string];
  /** Seats by tier, where they differ. */
  seatsTier?: [string, string][];
  /** Stands with seats of another colour. */
  seatsAt?: Partial<Record<Part, [string, string]>>;
  /** What the home fans wear, most common first; other stands' own; or blocks of colour along every stand. */
  shirts: string[];
  shirtsAt?: Partial<Record<Part, string[]>>;
  blocks?: { colors: string[]; count: number };
  /** Rows of colour from the front to the back. */
  rowsOfColor?: string[];
  /** What each tier wears. */
  tierShirts?: string[][];
  /** Words, stripes and badges made of seats; the first that paints a seat wins. */
  art?: Art[];
  /** A stand whose top tier narrows to a hill: that share of its rows. */
  crest?: Partial<Record<Side, { tier: number; share: number }>>;
  /** Lit ribbons on the fronts of these tiers. */
  ribbon?: { tiers: number[]; back: string; text: string; high?: number };
  /** Bars to lean on in a standing terrace. */
  rails?: Partial<Record<Part, string>>;
  stairs?: string;
  /** A running track round the pitch. */
  track?: string;
  /** Share of seats taken. */
  full?: number;
  /** A stand that never stops jumping. */
  wild?: Part[];
  concrete: string;
  /** The balcony fronts. */
  band: string;
  bandHigh?: number;
  /** Boxes behind the lower tiers (null: a dark gangway), and the share of them with the lights on. */
  boxes: string | null;
  boxLit?: number;
  boxFloors?: number;
  pitchWall: string;
  sides: Record<Side, StandShape>;
  corners: Record<Corner, StandShape>;
  /** Stands on an oval: how far the middle of the sides and of the ends stands back. */
  oval?: [number, number];
  /** Ways out among the seats, in the middle of every block: the tier, and the row it opens at. */
  doors?: { tier: number; row: number; on?: Part[] }[];
  /** A line of light along the top of the back wall. */
  rimLight?: string;
  /** A stand shorter than its side: from and to, 0 to 1. */
  span?: Partial<Record<Side, [number, number]>>;
  roofs: Partial<Record<Side, Roof>>;
  cornerRoof?: Roof;
  cornerRoofs?: Partial<Record<Corner, Roof>>;
  /** Where the screens hang: the stand, a share along it, and their size; `y` lifts them. */
  screens?: ScreenAt[];
  extras: Extra[];
  accent: string;
  grass: { light: string; dark: string; cut: 'stripes' | 'along' | 'checks' | 'rings' | 'diamonds' | 'plain'; /** Bands from goal line to goal line, and from touchline to touchline. */ bands?: number; across?: number };
  /** Between the first row and the pitch. */
  side: Pitchside;
  moment: Moment;
}

const all = <V,>(v: V): Record<Side, V> => ({ far: v, near: v, left: v, right: v });
const round = (v: StandShape): Record<Corner, StandShape> => ({ farLeft: v, farRight: v, nearLeft: v, nearRight: v });
const ROOF: Roof = { up: 2.6, reach: 13, climb: 1.2, under: ['#39424e', '#8d98a5'], edge: '#e8ecf1', lamps: true };
const GRASS = { light: '#4fae4b', dark: '#3b943d', cut: 'stripes' } as const;

/** Reaches in until it hangs over this line, counted from the pitch (the first row is at 6). */
const until = (shape: StandShape, to: number) => topOf(shape).out + 1.2 - to;

const MADRID = [T(11, 0.5), T(4, 0.72, 0.5, 0.8), T(4, 0.8, 1.2, 1), T(8, 0.95, 1.5, 1.4), T(4, 1.1, 1.3, 1.2)];
const MADRID_ROOF: Roof = { ...ROOF, up: 3.2, reach: until(MADRID, 12), climb: 0.6, square: 7, under: ['#8f99a5', '#dfe5ea'], edge: '#eef1f5', wall: ['#39424e', '#7d8793'], steel: { color: '#eef2f6', at: 'grid' }, deep: 2.6 };
const DOR_SIDE = [T(13, 0.6), T(11, 0.94, 1.3, 1.2)];
const DOR_WALL = [T(25, 0.86)];
const DOR_ROOF: Roof = { ...ROOF, over: [topOf(DOR_WALL).y + 2.6, topOf(DOR_WALL).out + 1.2], reach: until(DOR_WALL, 9), climb: 0.8, square: 14, under: ['#4a4f56', '#787e87'], edge: '#23262b', steel: { color: '#e8c41e', at: 'grid' }, deep: 2.2, banks: 2, lamps: false };
const BA_STEEP = [T(7, 0.8), T(9, 1.12, 1.3, 1.8), T(8, 1.3, 1.3, 1.8)];
const BARCA = [T(9, 0.5), T(12, 0.78, 1.1, 1.2), T(12, 0.9, 1.1, 1.4)];
const BARCA_MAIN = [T(9, 0.5), T(12, 0.78, 1.1, 1.2)];
const BARCA_ROOF: Roof = { ...ROOF, over: [topOf(BARCA_MAIN).y + 5, topOf(BARCA_MAIN).out + 1.6], reach: until(BARCA_MAIN, 7), climb: 3.4, under: ['#24272c', '#454a52'], edge: '#eceef0', fascia: 1.7, wall: ['#24272c', '#3a3f46'], steel: { color: '#cfd4da', at: 'spokes' }, every: 1, lift: (x) => 3.2 * (1 - x * x), pull: (_, z) => Math.max(0.04, Math.min(1, (z - 0.56) / 0.4)) ** 0.8, lamps: false };
const LONDON = [T(13, 0.5), T(4, 0.66, 1.4, 0.8), T(14, 0.92, 1.7, 1.4)];
const LONDON_ROOF: Roof = { ...ROOF, up: 4.2, reach: until(LONDON, 13), climb: 0.4, square: 5, under: ['#59636d', '#8b959f'], edge: '#c7ced5', steel: { color: '#f4f6f8', at: 'grid' }, deep: 2.6, every: 3, open: true, banks: 3, lamps: false };
const MILAN = [T(9, 0.55), T(9, 0.8, 1.6, 1.5), T(9, 0.98, 1.8, 1.5)];
const MILAN_TWO = [T(9, 0.55), T(9, 0.8, 1.6, 1.5)];
const MILAN_ROOF: Roof = { ...ROOF, over: [topOf(MILAN).y + 3.6, topOf(MILAN).out + 1.6], reach: until(MILAN, 9), climb: 0, square: 24, under: ['#a7b0b7', '#e6ecf0'], folds: '#6f7880', edge: '#8e2433', steel: { color: '#23272c', at: 'grid' }, deep: 1.8, truss: { color: '#a3283a', high: -3.6 }, open: true };
const MUNICH = [T(10, 0.56), T(9, 0.82, 1.1, 1.3), T(11, 0.94, 1.1, 1.3)];
const MUNICH_ROOF: Roof = { ...ROOF, up: 3, reach: until(MUNICH, 11), climb: 1.4, square: 3.4, under: ['#3d444b', '#7d868f'], edge: '#e3223a', steel: { color: '#d8283d', at: 'spokes' }, every: 1, open: true };
const LISBON = [T(9, 0.5), T(3, 0.62, 1, 0.9), T(3, 0.66, 1, 0.9), T(11, 0.86, 1.1, 1.3)];
const LISBON_END = [T(9, 0.5), T(3, 0.62, 1, 0.9), T(3, 0.66, 1, 0.9), T(7, 0.86, 1.1, 1.3)];
const LISBON_ROOF: Roof = { ...ROOF, over: [topOf(LISBON).y + 1.4, topOf(LISBON).out + 1.2], reach: until(LISBON, 14), climb: 1.4, bow: 3.4, under: ['#d3dbe0', '#ffffff'], folds: '#e3e9ec', edge: '#d9202b', truss: { color: '#d9202b', high: 1.9 }, steel: { color: '#c8232d', at: 'grid' }, deep: 1.3, open: true };
const PARIS = [T(9, 0.48), T(15, 0.76, 1.5, 1.5)];
const PARIS_ROOF: Roof = { ...ROOF, up: 2.4, reach: until(PARIS, 10), climb: -0.4, square: 2.6, under: ['#4f5459', '#7b8186'], edge: '#1c2f66', fascia: 2.3, banks: 1, lamps: false };
const MARS_SIDE = [T(12, 0.58), T(12, 0.8, 0.6, 1), T(9, 0.9, 1.6, 1.2)];
const MARS_END = [T(26, 0.62)];
const MARS_ROOF: Roof = { ...ROOF, over: [20.8, 37.4], reach: 26, climb: 1.8, square: 2.5, lift: (x) => 14 * (1 - x * x), under: ['#c3cdd5', '#f4f8fa'], edge: '#ffffff', fascia: 1, steel: { color: '#2b3036', at: 'grid' }, deep: 1.5, every: 1, banks: 2, lamps: false, wall: ['#b9c7d1', '#f2f7fa'], glow: '#2b3036' };
const IST = [T(15, 0.6), T(12, 1, 3.5, 1.8)];
const IST_ROOF: Roof = { ...ROOF, up: 3.2, reach: until(IST, 11), climb: 0.8, square: 14, under: ['#4a5159', '#767e87'], edge: '#ddd8ce', truss: { color: '#e6e1d6', high: 3, bow: 2.6 }, steel: { color: '#b9b4a8', at: 'grid' }, deep: 1.4, every: 3, open: true };
const PIR = [T(24, 0.78)];
const PIR_ROOF: Roof = { ...ROOF, reach: until(PIR, 11), climb: 2, under: ['#414950', '#6c757e'], edge: '#dfe4e8', truss: { color: '#e6ebef', high: 2.1 }, steel: { color: '#8a929a', at: 'grid' }, deep: 1.2, every: 3, banks: 3, lamps: false };
const MEX = [T(12, 0.5), T(3, 0.7, 1.4, 1), T(16, 0.92, 1.6, 1.4)];
const MEX_ROOF: Roof = { ...ROOF, up: 3.6, reach: until(MEX, 11), climb: 0.8, square: 2.4, under: ['#34373c', '#5b5f65'], edge: '#8f9398', fascia: 1.3, open: true };
const RIO = [T(17, 0.46), T(11, 0.78, 1.5, 1.6)];
const RIO_END = [T(26, 0.86)];
const RIO_ROOF: Roof = { ...ROOF, over: [topOf(RIO).y + 4.2, topOf(RIO).out + 1.2], reach: until(RIO, 9), climb: 1.4, square: 2.2, under: ['#c4cfd6', '#ffffff'], edge: '#ffffff', folds: '#8fa0ad', steel: { color: '#7d8a95', at: 'spokes' }, every: 1, banks: 2, lamps: false, open: true };
const DESERT = [T(10, 0.52), T(6, 0.7, 1.2, 1.2), T(12, 0.92, 1.2, 1.4)];
const DESERT_ROOF: Roof = { ...ROOF, up: 4, reach: until(DESERT, 11), climb: 1.8, square: 2.3, under: ['#ecdfbb', '#fffdf6'], folds: '#d8cfb8', edge: '#f6ead0', steel: { color: '#f3e9d2', at: 'grid' }, deep: 1.8, every: 2 };
const TBI = [T(8, 0.46), T(15, 0.72, 1.7, 1)];
const TBI_ROOF: Roof = { ...ROOF, up: 2.2, reach: 16, climb: 1.4, under: ['#3f464d', '#767f88'], edge: '#dfe3e6', steel: { color: '#aeb6bd', at: 'spokes' }, every: 1, banks: 4, lamps: false, open: true };
const OLD_ROOF: Roof = { up: 2, reach: 11.5, climb: -0.8, under: ['#2b2f35', '#4c545d'], edge: '#eef0ea', steel: { color: '#5c6670', at: 'under' }, lamps: false };
const OLD_MAIN = [T(11, 0.44), T(7, 0.66, 1.5, 1.4)];
const OLD_END = [T(15, 0.46)];
const ROAD = [T(8, 0.5), T(15, 0.8, 1.9, 1.3)];
const ROAD_ROOF: Roof = { ...ROOF, reach: 12, climb: 1, under: ['#0f1c46', '#33478f'], edge: '#E3B23C', steel: { color: '#E3B23C', at: 'spokes' } };

const LOOKS: Record<string, Omit<Ground, 'side'>> = {
  local: {
    id: 'local', time: 'day', seats: ['#2E6FD6', '#2763C2'], seatsAt: { left: ['#8d8f8c', '#9a9c99'], right: ['#8d8f8c', '#9a9c99'], near: ['#8d8f8c', '#9a9c99'] },
    shirts: ['#2E6FD6', '#f2f2f2', '#37404d', '#5d6b52', '#8a5a3c', '#2E6FD6'], full: 0.62, concrete: '#8a939c', band: '#2763C2', boxes: null, pitchWall: '#f0f2f4',
    sides: { far: [T(7, 0.5)], near: [T(3, 0.3)], left: [T(4, 0.3)], right: [T(3, 0.3)] }, corners: round([]), span: { far: [0.22, 0.78], left: [0.12, 0.88], right: [0.2, 0.8] },
    roofs: { far: { up: 1.9, reach: 7.4, climb: 0.9, under: ['#4a525b', '#79838d'], edge: '#2E6FD6', steel: { color: '#c5ccd3', at: 'under' } } },
    extras: ['village', 'lampTowers', 'posts', 'huts'], accent: '#2E6FD6', grass: { light: '#76933f', dark: '#6b8839', cut: 'stripes', bands: 16 }, moment: 'flares',
  },
  tbilisi: {
    id: 'tbilisi', time: 'dusk', seats: ['#4a76b4', '#5a83bd'], shirts: ['#4674b6', '#e6ebf0', '#7d9cc2'], concrete: '#d8d3c8', band: '#e9e6dd', bandHigh: 1.1, boxes: '#ffe2ad', boxLit: 0.2, pitchWall: '#cfcac0', track: '#a34a3d',
    art: [{ on: ['left', 'right', ...CORNERS], loose: true, paint: dots([['#3f6fb3', 5], ['#83a2c8', 3], ['#e4e9ee', 3], ['#8f9ba8', 1]]) }, { on: ['far', 'near'], loose: true, paint: dots([['#3f6fb3', 4], ['#83a2c8', 2], ['#e4e9ee', 6], ['#8f9ba8', 1]]) }],
    sides: all(TBI), corners: round(TBI), roofs: all(TBI_ROOF), cornerRoof: TBI_ROOF, screens: [{ on: 'right', size: [13, 6], out: 8 }], oval: [3.4, 4.8], doors: [{ tier: 1, row: 5 }], extras: ['mountain'], accent: '#ffffff', grass: { light: '#43903f', dark: '#357a37', cut: 'stripes', bands: 18 }, moment: 'lights',
  },
  istanbul: {
    ribbon: { tiers: [1], back: '#5e1022', text: '#ffffff' }, stairs: '#d9a02e', art: [{ on: ['far'], tiers: [0], paint: word('İSTANBUL', '#F2AE1C', { u: [0.07, 0.93], v: [0.34, 0.92] }), read: true }, { on: ['near'], tiers: [0], paint: bars(['#c9ccd0', null, null], 3.2, { slant: 0.6 }) }, { on: ['far'], tiers: [1], paint: ({ u, v }) => (u > 0.74 && u < 0.86 && v > 0.2 && v < 0.9 ? '#F2AE1C' : null), read: true }],
    id: 'istanbul', time: 'night', seats: ['#9c1a2c', '#861524'], shirts: ['#A31529', '#A31529', '#8C1B28', '#7a1122', '#E08A1E', '#A31529'], wild: ['left', 'farLeft', 'nearLeft'], concrete: '#6b727c', band: '#5e1a26', boxes: '#ffdf9a', boxLit: 0.16, boxFloors: 2, pitchWall: '#7c0a20',
    sides: all(IST), corners: round(IST), roofs: all(IST_ROOF), cornerRoof: { ...IST_ROOF, every: 5 }, screens: [{ on: 'left', size: [14, 6.8], y: 1.4, out: 0.2 }, { on: 'right', size: [14, 6.8], y: 1.4, out: 0.2 }], doors: [{ tier: 1, row: 4 }], extras: ['flags', 'glassTowers'], accent: '#F9B200', grass: { light: '#64b03c', dark: '#4e9733', cut: 'checks', bands: 18, across: 12 }, moment: 'flares',
  },
  piraeus: {
    id: 'piraeus', time: 'night', seats: ['#C62633', '#B01F2C'], shirts: ['#C62633', '#C62633', '#A81E2A', '#C62633', '#d8323f'], art: [{ on: ['right', 'farRight', 'nearRight'], paint: bars(['#ffffff', '#C62633'], 3.4) }, { on: ['far'], paint: (at) => (at.h > 0.5 ? bars(['#ffffff', null, null], 2.6)(at) : null) }], wild: ['right'], concrete: '#b9bdc2', band: '#C62633', boxes: '#ffe2ad', pitchWall: '#A81E2A',
    sides: all(PIR), corners: round(PIR), roofs: all(PIR_ROOF), cornerRoof: { ...PIR_ROOF, every: 5 }, oval: [0.8, 0.8], doors: [{ tier: 0, row: 12 }], screens: [{ on: 'farLeft', size: [8, 4.4], y: -0.6 }, { on: 'nearRight', size: [8, 4.4], y: -0.6 }], extras: ['flags', 'masts'], accent: '#C62633', grass: { light: '#57b03d', dark: '#429733', cut: 'stripes', bands: 19 }, moment: 'flares',
  },
  buenosaires: {
    stairs: '#e8c94a', ribbon: { tiers: [1, 2], back: '#1c3b8a', text: '#ffffff', high: 0.8 },
    art: [
      { on: ['left'], tiers: [2], paint: over(word('BAIRES', '#F6C21C', { u: [0.05, 0.95], v: [0.06, 0.98], squeeze: 2.2 }), () => '#1b2766'), read: true },
      { on: ['left'], tiers: [1], paint: over(word('12', '#1a2560', { u: [0.36, 0.64], v: [0.1, 0.95], squeeze: 6.5 }), () => '#EDBB1A'), read: true },
      { on: ['left', 'right'], tiers: [0], loose: true, paint: dots([['#1c3b8a', 5], ['#16307a', 3], ['#F6C21C', 1]]) },
    ],
    id: 'buenosaires', time: 'night', seats: ['#F2BE1A', '#d9a80f'], seatsTier: [['#4FA8CF', '#4598bd'], ['#F2BE1A', '#d9a80f'], ['#1e2a6b', '#19245c']], seatsAt: { far: ['#a9bccb', '#9caebd'] }, shirts: ['#1c4aa8', '#F6C21C', '#1c4aa8', '#F6C21C', '#173f92', '#ffffff'], tierShirts: [['#4FA8CF', '#4FA8CF', '#2f6fc0', '#F6C21C', '#4FA8CF'], ['#F6C21C', '#F6C21C', '#ffd84d', '#EDBB1A', '#1c4aa8'], ['#1e2a6b', '#1e2a6b', '#24358a', '#1e2a6b', '#F6C21C']], wild: ['left', 'right'], concrete: '#d8d2c2', band: '#1c3b8a', boxes: '#ffdf9a', boxLit: 0.12, pitchWall: '#1c3b8a',
    sides: { far: [T(7, 0.55)], near: BA_STEEP, left: BA_STEEP, right: BA_STEEP }, corners: { farLeft: [], farRight: [], nearLeft: BA_STEEP, nearRight: BA_STEEP }, span: { far: [-0.12, 1.12] }, roofs: {}, screens: [{ on: 'left', size: [13, 6.2] }],
    extras: ['balconies', 'cornerSlabs', 'lightArms', 'flags'], accent: '#F6C21C', grass: { light: '#5c8a35', dark: '#568231', cut: 'stripes', bands: 18 }, moment: 'paper',
  },
  mexico: {
    ribbon: { tiers: [1, 2], back: '#12161a', text: '#57d49a' }, seatsTier: [['#b3202c', '#9d1b26'], ['#8d9396', '#7f8588'], ['#2c3760', '#242e50']], tierShirts: [['#b8232f', '#0b6b40', '#c8303a', '#e9ebe6', '#a01d28'], ['#0b6b40', '#2a3a34', '#dfe6e2'], ['#28345a', '#2c3960', '#222c4c', '#e2e5e8', '#303d68', '#0f5a38', '#28345a']],
    art: [{ on: [...SIDES, ...CORNERS], tiers: [0], paint: ({ x, v }) => (Math.floor(x / 4 + 99) % 3 === (v > 0.5 ? 1 : 0) ? '#cdd2d5' : null) }, { on: [...SIDES, ...CORNERS], tiers: [2], paint: ({ x, v }) => (Math.floor(x / 5.2 + 100) % 3 === (v > 0.62 ? 2 : v > 0.3 ? 1 : 0) ? '#d5d9dd' : null) }],
    id: 'mexico', time: 'day', seats: ['#a5aca7', '#949c97'], shirts: ['#0b6b40', '#e9ebe6', '#0f5a38', '#1d2b26', '#dfe6e2', '#0b7a48', '#2a3a34', '#128a55', '#c8303a'], concrete: '#cdbfa8', band: '#0f8a55', bandHigh: 0.9, boxes: '#cfd8d2', boxLit: 0.1, pitchWall: '#cfc6b4',
    sides: all(MEX), corners: round(MEX), roofs: all(MEX_ROOF), cornerRoof: MEX_ROOF, oval: [3.6, 4], doors: [{ tier: 2, row: 5 }], screens: [{ on: 'left', size: [11, 5], y: -1.6, out: 2.6 }, { on: 'right', size: [11, 5], y: -1.6, out: 2.6 }], extras: ['rimFlags'], accent: '#F7D417', grass: { light: '#6cb23f', dark: '#549634', cut: 'checks', bands: 18, across: 12 }, moment: 'paper',
  },
  lisbon: {
    ribbon: { tiers: [1, 2, 3], back: '#b3161f', text: '#ffffff', high: 0.7 },
    art: [{ on: ['far'], tiers: [0], paint: word('LISBOA', '#ffffff', { u: [0.2, 0.8], v: [0.42, 1] }), read: true }, { on: ['far'], tiers: [3], paint: word('LISBOA', '#ffffff', { u: [0.14, 0.86], v: [0.1, 0.9] }), read: true }, { on: ['near', 'right', 'nearRight'], tiers: [3], paint: bars(['#ffffff', null, null, null], 2.6, { slant: 0.9 }) }, { on: ['near', 'right', 'nearRight'], tiers: [0], paint: bars(['#ffffff', null, null, null], 2.6, { slant: 0.9 }) }],
    id: 'lisbon', time: 'dusk', seats: ['#D3202A', '#C01B25'], shirts: ['#D3202A', '#D3202A', '#dd2f38', '#B21A24', '#D3202A'], concrete: '#aeb6bd', band: '#e4e8eb', bandHigh: 0.35, boxes: '#ffe9bf', boxLit: 0.2, pitchWall: '#2a2f35',
    sides: all(LISBON), corners: round(LISBON_END), crest: { far: { tier: 3, share: 0.4 }, near: { tier: 3, share: 0.4 }, left: { tier: 3, share: 0.4 }, right: { tier: 3, share: 0.4 } }, roofs: all(LISBON_ROOF), cornerRoof: { ...LISBON_ROOF, bow: 0, lift: (x, z) => -3 * Math.max(0, 1 - Math.abs(Math.abs(x) - Math.abs(z)) * 3), every: 5 }, screens: [{ on: 'farLeft', size: [8, 4.4], y: -1 }, { on: 'nearRight', size: [8, 4.4], y: -1 }], oval: [1.4, 1.4], doors: [{ tier: 3, row: 3, on: ['near', 'left', 'right'] }], extras: ['tiedArches'], accent: '#D3202A', grass: { light: '#3f9340', dark: '#317d36', cut: 'stripes', bands: 18 }, moment: 'glow',
  },
  milan: {
    stairs: '#c9b04a',
    id: 'milan', time: 'night', seats: ['#B4303A', '#9f2932'], seatsAt: { far: ['#D8532B', '#c44a26'], left: ['#1F5FA8', '#1b5394'], right: ['#1F7A55', '#1b6c4b'], farLeft: ['#1F5FA8', '#1b5394'], farRight: ['#1F7A55', '#1b6c4b'], nearLeft: ['#1F5FA8', '#1b5394'], nearRight: ['#1F7A55', '#1b6c4b'] },
    shirts: ['#B4303A', '#B4303A', '#26262b', '#C8202C', '#8c2730'], shirtsAt: { far: ['#D8532B', '#D8532B', '#c44a26', '#26262b', '#e8703f'], left: ['#1F5FA8', '#1450b8', '#17181d', '#1F5FA8'], farLeft: ['#1F5FA8', '#1450b8', '#17181d', '#1F5FA8'], nearLeft: ['#1F5FA8', '#1450b8', '#17181d'], right: ['#1F7A55', '#1F7A55', '#17181d', '#2a9268'], farRight: ['#1F7A55', '#1F7A55', '#17181d', '#2a9268'], nearRight: ['#1F7A55', '#17181d', '#2a9268'] }, wild: ['left', 'right'], concrete: '#b9b2a4', band: '#c8c2b5', bandHigh: 1, boxes: null, pitchWall: '#8a8273',
    sides: { far: MILAN_TWO, near: MILAN, left: MILAN, right: MILAN }, corners: { farLeft: MILAN, farRight: MILAN, nearLeft: MILAN, nearRight: MILAN }, roofs: all(MILAN_ROOF), cornerRoof: MILAN_ROOF, screens: [{ on: 'far', u: 0.08, size: [9, 4.8], y: -0.6 }, { on: 'near', u: 0.08, size: [9, 4.8], y: -0.6 }], doors: [{ tier: 1, row: 4 }, { tier: 2, row: 4 }], extras: ['girders', 'canopies'], accent: '#D4202C', grass: { light: '#7bb43c', dark: '#67a035', cut: 'stripes', bands: 18 }, moment: 'flares',
  },
  paris: {
    ribbon: { tiers: [1], back: '#1d3fa8', text: '#ffffff', high: 0.85 }, art: [{ on: ['far', 'near'], paint: ({ u }) => (Math.abs(u - 0.5) < 0.09 ? '#C8202F' : Math.abs(u - 0.5) < 0.15 ? '#f2f4f8' : null) }, { on: ['farRight', 'nearLeft'], paint: bars([null, null, null, null, null, '#C8202F', '#f2f4f8', '#C8202F'], 1.5) }],
    id: 'paris', time: 'night', seats: ['#1d2f66', '#18285a'], shirts: ['#17306f', '#1b3578', '#17306f', '#152a62', '#17306f', '#17306f', '#1c3a86', '#d5dcea'], wild: ['left'], concrete: '#6f767d', band: '#1b2f66', boxes: '#ffe2ad', boxLit: 0.15, pitchWall: '#13234d',
    sides: all(PARIS), corners: round(PARIS), roofs: all(PARIS_ROOF), cornerRoof: PARIS_ROOF, screens: [{ on: 'farRight', size: [6, 3.2], out: 7, y: -9 }, { on: 'nearLeft', size: [6, 3.2], out: 7, y: -9 }], oval: [2.6, 2.8], doors: [{ tier: 1, row: 6 }], extras: ['ribs'], accent: '#ffffff', grass: { light: '#86bb45', dark: '#6ca63b', cut: 'checks', bands: 20, across: 12 }, moment: 'lights',
  },
  munich: {
    ribbon: { tiers: [1, 2], back: '#b3142a', text: '#ffffff', high: 0.6 },
    art: [
      { on: ['right'], paint: ball(7.4, [9, '#1b2f6e'], [10.8, '#ffffff'], 30), read: true },
      { on: ['far'], tiers: [0], paint: word('MÜNCHEN', '#D1202F', { u: [0.08, 0.92], v: [0.36, 0.98], back: '#b9c0c7' }), read: true },
      { on: ['far'], tiers: [1], paint: word('QUIZBALL', '#ffffff', { u: [0.1, 0.9], v: [0.08, 0.94], back: '#C8202F' }), read: true },
      { on: ['near'], tiers: [0], paint: word('SERVUS MÜNCHEN', '#D1202F', { u: [0.06, 0.94], v: [0.2, 0.92], back: '#b9c0c7' }), read: true },
    ],
    id: 'munich', time: 'night', seats: ['#B7343E', '#a32c36'], shirts: ['#D1202F', '#D1202F', '#ffffff', '#b01624', '#ffffff'], tierShirts: [['#aab1b8', '#c0c6cc', '#9aa1a9', '#aab1b8', '#D1202F'], ['#D1202F', '#D1202F', '#b01624', '#C8202F'], ['#aab1b8', '#9aa1a9', '#c0c6cc', '#aab1b8', '#b01624']], seatsTier: [['#8F959C', '#848a91'], ['#C8202F', '#b51c2a'], ['#8F959C', '#848a91']], stairs: '#b9242f', wild: ['right'], concrete: '#8E99A6', band: '#1b2030', bandHigh: 0.4, boxes: null, pitchWall: '#7f878f',
    sides: all(MUNICH), corners: round(MUNICH), roofs: all(MUNICH_ROOF), cornerRoof: { ...MUNICH_ROOF, every: 2 }, screens: [{ on: 'farLeft', size: [8.4, 4.8] }, { on: 'farRight', size: [8.4, 4.8] }], oval: [1, 1.4], rimLight: '#e3223a', doors: [{ tier: 2, row: 4, on: ['far', 'near', 'left'] }], extras: ['glowEdge'], accent: '#e3223a', grass: { light: '#62bd35', dark: '#4ba52b', cut: 'stripes', bands: 18 }, moment: 'glow',
  },
  dortmund: {
    ribbon: { tiers: [1], back: '#15161a', text: '#FFD400', high: 0.7 }, rails: { left: '#F0C814', farLeft: '#F0C814', nearLeft: '#F0C814' },
    art: [{ on: ['far'], tiers: [0], paint: bars(['#F2C811', '#1e2024'], 3) }, { on: ['near', 'nearRight'], tiers: [0], paint: bars(['#F2C811', '#1e2024', '#1e2024'], 2.2, { slant: 1.1 }) }, { on: ['farRight'], tiers: [0], paint: bars(['#F2C811', '#1e2024'], 3) }],
    id: 'dortmund', time: 'night', seats: ['#2b2d32', '#222428'], seatsAt: { left: ['#4a4a46', '#3d3d3a'], farLeft: ['#4a4a46', '#3d3d3a'], nearLeft: ['#4a4a46', '#3d3d3a'], right: ['#5a5e63', '#4f5358'] },
    shirts: ['#F2C811', '#232528', '#F2C811', '#2b2d32', '#FFD400', '#1b1b1b', '#3a3d42'], shirtsAt: { left: ['#FFD400', '#FFD400', '#F2C811', '#FFD400', '#2a2a2a'], farLeft: ['#FFD400', '#FFD400', '#F2C811', '#2a2a2a'], nearLeft: ['#FFD400', '#FFD400', '#F2C811', '#2a2a2a'] }, wild: ['left'], concrete: '#8d9299', band: '#FFD400', bandHigh: 0.4, boxes: '#ffe7a0', boxLit: 0.2, pitchWall: '#23262b',
    sides: { far: DOR_SIDE, near: DOR_SIDE, left: DOR_WALL, right: DOR_SIDE }, corners: { farLeft: DOR_WALL, farRight: DOR_SIDE, nearLeft: DOR_WALL, nearRight: DOR_SIDE },
    roofs: all(DOR_ROOF), cornerRoof: { ...DOR_ROOF, every: 5 }, screens: [{ on: 'farRight', size: [8, 4.6], y: -1.4 }, { on: 'nearLeft', size: [8, 4.6], y: -1.4 }], doors: [{ tier: 1, row: 4 }], extras: ['pylons', 'flags'], accent: '#FFD400', grass: { light: '#4b9f3d', dark: '#439438', cut: 'stripes', bands: 18 }, moment: 'wall',
  },
  marseille: {
    ribbon: { tiers: [2], back: '#2e8fd0', text: '#ffffff', high: 0.7 },
    art: [
      { on: ['far', 'near'], tiers: [1], paint: over(word('MARSEILLE', '#2f62a3', { u: [0.08, 0.92], v: [0.12, 0.9], squeeze: 2 }), () => '#f1f4f6'), read: true },
      { on: ['far', 'near'], tiers: [0], paint: (at) => (at.v < 0.7 && at.v > 0.16 && Math.abs(((at.u * 7) % 1) - 0.5) < 0.24 && !(at.v > 0.36 && Math.abs(((at.u * 7) % 1) - 0.5) < 0.1) ? '#4d9fd6' : null) },
    ],
    id: 'marseille', time: 'night', seats: ['#F5F7F9', '#dfe7ee'], shirts: ['#ffffff', '#f1f4f6', '#ffffff', '#7cc3ea', '#eef4f8', '#ffffff'], wild: ['left', 'right'], concrete: '#dfe4e8', band: '#2E9BD6', bandHigh: 0.4, boxes: '#ffe9bf', boxLit: 0.12, pitchWall: '#2E9BD6',
    sides: { far: MARS_SIDE, near: MARS_SIDE, left: MARS_END, right: MARS_END }, corners: round(MARS_END), crest: { far: { tier: 2, share: 0.7 }, near: { tier: 2, share: 0.7 } }, roofs: all(MARS_ROOF), cornerRoof: { ...MARS_ROOF, every: 2 }, screens: [{ on: 'farRight', u: 0.2, size: [8.6, 4.8], y: -1 }, { on: 'nearLeft', u: 0.2, size: [8.6, 4.8], y: -1 }], oval: [1, 0.6], extras: ['flags'], accent: '#3FA0DC', grass: { light: '#67b335', dark: '#4f9a2d', cut: 'stripes', bands: 20 }, moment: 'flares',
  },
  madrid: {
    ribbon: { tiers: [1, 3], back: '#13204a', text: '#ffffff', high: 0.6 }, art: [{ on: ['far'], tiers: [0], paint: word('MADRID', '#f4f6fb', { u: [0.1, 0.9], v: [0.4, 1], back: '#1d2b56' }), read: true }],
    id: 'madrid', time: 'night', seats: ['#22335f', '#1b2a50'], shirts: ['#1d2b56', '#22356e', '#1d2b56', '#e9ecf4', '#263c7c', '#1a2648', '#2b4388', '#1d2b56'], concrete: '#4a5569', band: '#1a2233', bandHigh: 0.4, stairs: '#7f8aa0', boxes: '#f5dfb0', boxLit: 0.45, pitchWall: '#16244a',
    sides: all(MADRID), corners: round(MADRID), roofs: all(MADRID_ROOF), cornerRoof: { ...MADRID_ROOF, every: 5 }, doors: [{ tier: 3, row: 2 }], extras: ['screenRing', 'lid'], accent: '#ffffff', grass: { light: '#568a35', dark: '#3f6d28', cut: 'stripes', bands: 18 }, moment: 'lid',
  },
  barcelona: {
    art: [{ on: ['far'], tiers: [1], paint: word('BARCELONA', '#F2C31B', { u: [0.06, 0.94], v: [0.12, 0.9], back: '#1F4FA0' }), read: true }], seatsTier: [['#8C1F3A', '#7f1a34'], ['#1F4FA0', '#1b4590'], ['#7A2440', '#6e1f39']],
    id: 'barcelona', time: 'day', seats: ['#1E4AA1', '#A3194E'], shirts: ['#8C1F3A', '#1F4FA0'], tierShirts: [['#8C1F3A', '#8C1F3A', '#9d2745', '#74182f'], ['#1F4FA0', '#1F4FA0', '#2c62bd', '#1a428a'], ['#7A2440', '#7A2440', '#8f2c4d', '#6a1d37']], concrete: '#a7adb4', stairs: '#b8bdc4', band: '#e8e4da', bandHigh: 0.35, boxes: null, pitchWall: '#2b3038',
    sides: { far: BARCA, left: BARCA, right: BARCA, near: BARCA_MAIN }, corners: { farLeft: BARCA, farRight: BARCA, nearLeft: BARCA_MAIN, nearRight: BARCA_MAIN }, roofs: { near: BARCA_ROOF }, cornerRoofs: { nearLeft: BARCA_ROOF, nearRight: BARCA_ROOF }, screens: [{ on: 'left', size: [13, 4] }, { on: 'right', size: [13, 4] }], oval: [2, 3], doors: [{ tier: 2, row: 5 }], extras: ['rimBoards'], accent: '#F0B51C', grass: { light: '#5ea043', dark: '#4c8d37', cut: 'stripes', bands: 18 }, moment: 'cards',
  },
  rio: {
    ribbon: { tiers: [1], back: '#1450b4', text: '#ffffff' },
    art: [{ on: [...SIDES, ...CORNERS], loose: true, paint: ({ h, n }) => { const k = h + (n - 0.5) * 0.7; return k < 0.4 ? '#EBC63C' : k < 0.58 ? '#f3f4ef' : '#4a8fd0'; } }],
    id: 'rio', time: 'day', seats: ['#E9C53A', '#3F86C6'], shirts: ['#F7D21E'], concrete: '#e9e9e4', band: '#f3f3f0', boxes: '#cfe0ea', boxLit: 0.1, pitchWall: '#f0f1ee',
    sides: { far: RIO, near: RIO, left: RIO_END, right: RIO_END }, corners: round(RIO_END), roofs: all(RIO_ROOF), cornerRoof: { ...RIO_ROOF, every: 2 }, screens: [{ on: 'farLeft', size: [7.4, 4.2] }, { on: 'farRight', size: [7.4, 4.2] }, { on: 'nearLeft', size: [7.4, 4.2] }, { on: 'nearRight', size: [7.4, 4.2] }], oval: [4, 5], doors: [{ tier: 1, row: 3 }], extras: ['cables'], accent: '#ffffff', grass: { light: '#76a843', dark: '#639637', cut: 'stripes', bands: 20 }, moment: 'paper',
  },
  london: {
    ribbon: { tiers: [1, 2], back: '#f3f5f7', text: '#c8102e', high: 0.55 }, art: [{ on: ['left', 'right'], tiers: [0], paint: over(word('LONDON', '#ffffff', { u: [0.05, 0.93], v: [0.24, 0.98] }), word('LONDON', '#16204c', { u: [0.075, 0.955], v: [0.18, 0.92] })), read: true }, { on: ['near'], tiers: [1], paint: ({ u }) => (Math.abs(u - 0.5) < 0.2 ? '#b9bec5' : null) }],
    id: 'london', time: 'night', seats: ['#C8102E', '#B40E29'], shirts: ['#C8102E', '#C8102E', '#d41f3a', '#f0f2f5', '#C8102E', '#A80D26'], concrete: '#8f979f', band: '#2a2f38', bandHigh: 0.5, boxes: '#ffe2ad', boxLit: 0.16, pitchWall: '#A80D26',
    sides: all(LONDON), corners: round(LONDON), roofs: all(LONDON_ROOF), cornerRoof: { ...LONDON_ROOF, every: 5 }, screens: [{ on: 'left', size: [14, 5.8], out: 8.6, y: -3.4 }, { on: 'right', size: [14, 5.8], out: 8.6, y: -3.4 }], oval: [1.4, 1.8], doors: [{ tier: 2, row: 4 }], extras: ['arch'], accent: '#ffffff', grass: { light: '#93c840', dark: '#78ad35', cut: 'checks', bands: 20, across: 12 }, moment: 'lights',
  },
  desert: {
    ribbon: { tiers: [2], back: '#35c4c8', text: '#ffffff', high: 0.8 },
    id: 'desert', time: 'night', seats: ['#e6dfd0', '#d8d0be'], shirts: ['#ece6d8', '#ffffff', '#e2d9c4', '#ece6d8', '#7A1E3A', '#d6cbb2', '#f6f1e6'], concrete: '#c9bfa8', band: '#cfc3a6', bandHigh: 0.4, boxes: '#ffe2a0', boxLit: 0.2, pitchWall: '#e4dac4',
    sides: all(DESERT), corners: round(DESERT), roofs: all(DESERT_ROOF), cornerRoof: { ...DESERT_ROOF, every: 5 }, screens: [{ on: 'left', size: [13, 6], y: -0.6 }, { on: 'right', size: [13, 6], y: -0.6 }], oval: [3.6, 4], rimLight: '#35c4c8', doors: [{ tier: 2, row: 4 }], extras: ['goldLattice', 'cables'], accent: '#e9b949', grass: { light: '#5fa83c', dark: '#4f9534', cut: 'stripes', bands: 19 }, moment: 'glow',
  },
  floodlit: {
    id: 'floodlit', time: 'night', seats: ['#7A1E2A', '#6a1924'], shirts: ['#7A1E2A', '#e8e4da', '#7A1E2A', '#3a3f47', '#5a4636', '#7A1E2A'], wild: ['right'], concrete: '#a44a3a', band: '#f2efe8', boxes: null, pitchWall: '#a44a3a',
    sides: { far: OLD_MAIN, near: OLD_MAIN, left: OLD_END, right: OLD_END }, corners: round([]), roofs: { far: OLD_ROOF, near: OLD_ROOF, left: { ...OLD_ROOF, reach: 13 }, right: { ...OLD_ROOF, reach: 13 } }, extras: ['posts', 'lampTowers', 'village', 'crisscross'], accent: '#f2efe8', grass: { light: '#6aa637', dark: '#558c2d', cut: 'stripes', bands: 18 }, moment: 'paper',
  },
  road: {
    art: [{ on: ['far'], tiers: [1], paint: word('SEASON 3', '#E3B23C', { u: [0.08, 0.92], v: [0.1, 0.9], back: '#1A2E66' }), read: true }], ribbon: { tiers: [1], back: '#0c1a40', text: '#ffd877' },
    id: 'road', time: 'night', seats: ['#1A2E66', '#14275E'], shirts: ['#E3B23C', '#1A2E66', '#E3B23C', '#ffffff', '#24408c'], concrete: '#2a3a70', band: '#E3B23C', boxes: '#ffdf9a', pitchWall: '#0C1A40',
    sides: all(ROAD), corners: round(ROAD), roofs: all(ROAD_ROOF), cornerRoof: ROAD_ROOF, extras: ['goldRing', 'cornerScreens', 'lampTowers'], accent: '#E3B23C', grass: { ...GRASS, cut: 'rings' }, moment: 'glow',
  },
};
const pitchside = (id: string) => PITCHSIDES[id];
/** A Star Pack's night: the ground it is played in, its seats, crowd, boards and flags in the pack's colours. */
const STAR_LOOKS = STAR_PACKS.map(({ id, ground, colors: [a, b] }): Ground => {
  const base = LOOKS[ground]!;
  return {
    ...base, id: `star_${id}`, time: 'night', seats: [a, b], seatsTier: undefined, seatsAt: undefined, art: undefined, shirtsAt: undefined, blocks: undefined, rowsOfColor: undefined, tierShirts: undefined, shirts: [a, b, a, '#ffffff', b, a, '#E3B23C'], band: '#E3B23C', accent: '#E3B23C',
    ...(base.ribbon ? { ribbon: { ...base.ribbon, back: '#0c1a40', text: '#ffd877' } } : {}),
    side: { ...pitchside(ground), flag: '#E3B23C', boards: [[a, b], ['#0c1a40', '#ffd877']] },
  };
});
export const GROUNDS: Record<string, Ground> = Object.fromEntries([...STAR_LOOKS.map((look) => [look.id, look] as const), ...Object.entries(LOOKS).map(([id, look]) => [id, { ...look, side: PITCHSIDES[id] }] as const)]);
export const groundOf = (id: string | null | undefined): Ground | null => (id ? GROUNDS[id] ?? null : null);
