/**
 * Where the managers stand in the auction house, for any table from two to ten. Pure numbers (metres), no three.js:
 * the scene places its lights and rings on these spots and the room pins the 2D avatars to them.
 *
 * The ranked table is four, and its three layouts are kept exactly as they were drawn. Every other size is worked
 * out here: a line while it fits, two staggered rows on a wide screen, and on a phone a second row up on a gallery,
 * because a tall screen has height to spare and no width.
 */

/** x across, z towards the camera, and the height of the floor under the manager's feet (0 unless on the gallery). */
export type RoomSpot = [x: number, z: number, y?: number];
/** 'wide': a desktop. 'short': wide but low (a phone on its side). 'tall': a phone held upright. */
export type RoomShape = 'wide' | 'short' | 'tall';
/** A frame on the back wall: centre and size, in metres. */
export interface WallRect { x: number; y: number; width: number; height: number }
/** What hangs on the wall: the lot, and on a wide screen the manager's squad beside it. */
export interface RoomLayout { display: WallRect; squad: WallRect | null }

export interface RoomSeating {
  spots: RoomSpot[];
  /** Where the lectern stands: [x, y, z]. Raised behind the line when someone stands where it would be on the floor. */
  lectern: [number, number, number];
  /** The gallery the back row stands on (tall screens with more than four): centre x, front-to-back centre z, and size. */
  gallery: { x: number; z: number; width: number; height: number; depth: number } | null;
  layout: RoomLayout;
}

export const ROOM_MAX_SEATS = 10;

/** The ranked four (x across, z towards the camera): in a line on a wide screen. */
export const ROOM_SPOTS: [number, number][] = [[-4.0, 2.2], [-1.7, 1.4], [1.7, 1.4], [4.0, 2.2]];
/** On a wide, low screen (a phone on its side): the line moves right, the lot hangs beside it instead of above. */
const SHORT_SHIFT = 2.2;
const ROOM_SPOTS_SHORT: [number, number][] = [[-1.8, 2.2], [0.5, 1.4], [3.9, 1.4], [6.2, 2.2]];
/** On a tall (phone) screen: shoulder to shoulder, so all four fit the width. */
const ROOM_SPOTS_TALL: [number, number][] = [[-2.4, 1.8], [-0.8, 1.8], [0.8, 1.8], [2.4, 1.8]];

const LAYOUT_WIDE: RoomLayout = {
  display: { x: -4.5, y: 5.0, width: 6.6, height: 4.125 },
  // The squad is the bigger board: it is what a manager reads between bids. It hangs clear of the lectern and low,
  // just over the heads of the two managers in front of it.
  squad: { x: 4.4, y: 5.15, width: 7.0, height: 6.9 },
};
/** Wide but low: the lot alone, low on the wall to the left of the managers. */
const LAYOUT_SHORT: RoomLayout = { display: { x: -6.6, y: 2.3, width: 4.8, height: 3.0 }, squad: null };
const LAYOUT_TALL: RoomLayout = { display: { x: 0, y: 5.1, width: 6.4, height: 4.0 }, squad: null };

/** How high the gallery floor is: the front row's heads end below the back row's name plates. */
export const ROOM_GALLERY_HEIGHT = 2.3;
/** With a gallery the lot hangs this much higher, over the heads of the row standing on it. */
const GALLERY_DISPLAY_LIFT = 2.2;
const LAYOUT_TALL_GALLERY: RoomLayout = { display: { ...LAYOUT_TALL.display, y: LAYOUT_TALL.display.y + GALLERY_DISPLAY_LIFT }, squad: null };

const LECTERN_FLOOR_Z = -1.2;
const LECTERN_RAISED: [number, number] = [0.9, -2.6];

/** `count` places in a line, `step` apart, centred on `centre`. */
function line(count: number, step: number, centre = 0): number[] {
  return Array.from({ length: count }, (_, index) => centre + (index - (count - 1) / 2) * step);
}

/** A wide screen, any size but four: a shallow arc up to five, then two rows, each manager in the gap of the other row. */
function wideSpots(count: number): RoomSpot[] {
  if (count <= 5) {
    // The same arc the four stand on: the ends a step nearer the camera than the middle.
    return line(count, Math.min(3.4, 8.8 / Math.max(1, count - 1))).map((x) => [x, 1.4 + 0.8 * Math.min(1, Math.abs(x) / 4) ** 2]);
  }
  const step = Math.min(1.3, 9.9 / (count - 1));
  return line(count, step).map((x, index) => [x, index % 2 === 0 ? 2.3 : 0.2]);
}

/**
 * The rows a table stands in on an upright phone, from the top of the screen down, as places in the table's order:
 * the gallery first, then the floor.
 */
export function tallRows(count: number): number[][] {
  const places = Array.from({ length: count }, (_, index) => index);
  if (count <= 4) return [places];
  const front = count - Math.ceil(count / 2);
  return [places.slice(front), places.slice(0, front)];
}

/** A phone held upright: one row up to four, then a front row on the floor and a back row on the gallery. */
function tallSeating(count: number): Pick<RoomSeating, 'spots' | 'gallery'> {
  if (count <= 4) return { spots: line(count, 1.6).map((x) => [x, 1.8]), gallery: null };
  const back = Math.ceil(count / 2);
  const front = count - back;
  // Five in a row stand a little closer, or the room would have to back away too far to hold them.
  const step = back > 4 ? 1.5 : 1.6;
  // Rows of the same size are shifted half a place against each other; unequal rows already are.
  const shift = back === front ? step / 4 : 0;
  const spots: RoomSpot[] = [
    ...line(front, step, -shift).map((x): RoomSpot => [x, 2.0]),
    ...line(back, step, shift).map((x): RoomSpot => [x, 0, ROOM_GALLERY_HEIGHT]),
  ];
  return { spots, gallery: { x: shift, z: 0, width: (back - 1) * step + 1.9, height: ROOM_GALLERY_HEIGHT, depth: 1.8 } };
}

/**
 * The room for a table of `count` on a screen of this shape. Four is the ranked table: its spots, lectern and
 * boards are the original ones, untouched.
 */
export function roomSeating(count: number, shape: RoomShape): RoomSeating {
  const seats = Math.max(1, Math.min(ROOM_MAX_SEATS, Math.floor(count)));
  const tall = shape === 'tall';
  let spots: RoomSpot[];
  let gallery: RoomSeating['gallery'] = null;
  if (seats === 4) spots = tall ? ROOM_SPOTS_TALL : shape === 'short' ? ROOM_SPOTS_SHORT : ROOM_SPOTS;
  else if (tall) ({ spots, gallery } = tallSeating(seats));
  else spots = wideSpots(seats).map(([x, z]) => [shape === 'short' ? x + SHORT_SHIFT : x, z]);

  const xs = spots.map((spot) => spot[0]);
  const centre = (Math.min(...xs) + Math.max(...xs)) / 2;
  // On the floor only while nobody stands in front of it (the four leave it a gap in the middle of their line).
  const blocked = spots.some((spot) => Math.abs(spot[0] - centre) < 1.2);
  const lectern: [number, number, number] = gallery
    // Behind the gallery, high enough for the gavel to show over the heads of the back row.
    ? [centre, ROOM_GALLERY_HEIGHT + 1.2, LECTERN_RAISED[1]]
    // On a wide screen the squad board hangs low over the middle of the room: the raised lectern goes under the lot instead.
    : tall || blocked ? [shape === 'wide' ? LAYOUT_WIDE.display.x : centre, LECTERN_RAISED[0], LECTERN_RAISED[1]] : [centre, 0, LECTERN_FLOOR_Z];
  const layout = tall ? (gallery ? LAYOUT_TALL_GALLERY : LAYOUT_TALL) : shape === 'short' ? LAYOUT_SHORT : LAYOUT_WIDE;
  return { spots, lectern, gallery, layout };
}

/**
 * The narrowest gap, in screen pixels, between two managers whose name plates could touch: those standing on the
 * same floor. A name plate is never wider than this.
 */
export function plateGap(spots: readonly RoomSpot[], feetX: readonly number[]): number {
  let gap = Infinity;
  for (let a = 0; a < spots.length; a += 1) {
    for (let b = a + 1; b < spots.length; b += 1) {
      if (Math.abs((spots[a][2] ?? 0) - (spots[b][2] ?? 0)) > 0.5) continue;
      gap = Math.min(gap, Math.abs(feetX[a] - feetX[b]));
    }
  }
  return gap;
}

/** A room at least this much wider than it is tall seats its managers in one line across; under it, it is an upright one. */
export const WIDE_ROOM = 1.05;

/** The squad board as it is laid out, before it is scaled: its width, and its height without a manager on the bench. */
export const WALL_SQUAD_W = 380;
export const SQUAD_BOARD_H = 374;
/** The space around the squad when it stands beside the room. */
export const SQUAD_BESIDE_GAP = 12;

/**
 * The squad beside the room, for a screen too low to hang it on the wall: how tall it may be and how much of the
 * room's right side it takes. Null where it would crowd the managers or be too small to read (a phone).
 */
export function squadBeside(width: number, above: number, seats: number): { height: number; inset: number } | null {
  const height = above - SQUAD_BESIDE_GAP * 2;
  // More than four managers need the whole width for their name plates.
  if (seats > 4 || width < 1100 || height < 240) return null;
  const inset = Math.round(WALL_SQUAD_W * Math.min(1, height / SQUAD_BOARD_H)) + SQUAD_BESIDE_GAP * 2;
  // What is left must still be a wide room: were it upright, the board could never go back on the wall.
  return width - inset < above * WIDE_ROOM ? null : { height, inset };
}

/**
 * Whether the squad strip fits over the controls of an upright screen. Under this much space above the controls (the strip
 * not counted) it would push the lot up behind the clock, and at a table of more than four the managers would stand too
 * close for their names: such a screen keeps the button in the header.
 */
export function squadStripFits(above: number, seats: number): boolean {
  return above >= (seats > 4 ? 472 : 256);
}
