/**
 * The search table's drawing: one tilted plane (a round table, our square board on it), seen in perspective. Lengths
 * are hundredths of the scene's width (cqw), so it scales as one picture. CSS draws the plane with the same numbers
 * this file projects with, so tokens, chairs, hands and the 3D die meet where the board shows them.
 */

/** The seated figure's art units (the avatar's upper-body canvas, legs below). */
export const UNIT = { w: 496, h: 840 } as const;

export const TILT = 50;
export const PERSPECTIVE = 170;
export const TABLE_D = 73;
export const BOARD_SIDE = 47;
/** One unit of the die's world: its pitch, 4 × 4 squares of the board, is 4. */
export const DIE_UNIT = BOARD_SIDE / 6;
/** The table's middle, from the top of the scene. */
export const CY = 49;
export const SCENE_H = 92;

const RAD = (TILT * Math.PI) / 180;

/** A point on the table (from its middle, +v towards the viewer) → where it shows, and how big things are there. */
export function onTable(u: number, v: number): { x: number; y: number; k: number } {
  const k = PERSPECTIVE / (PERSPECTIVE - v * Math.sin(RAD));
  return { x: 50 + u * k, y: CY + v * Math.cos(RAD) * k, k };
}

interface Spot {
  tone: string;
  /** Degrees round the table from its far side. */
  angle: number;
  width: number;
  /** Which of the sitter's art heights is level with the table's edge. */
  lap: number;
  /** How far outside the edge the sitter's middle is. */
  out: number;
  /** Beside the table (the whole chair and the legs show) or behind it. */
  side: boolean;
  /** Where the die waits for this seat's roll (the die's world). */
  offer: { x: number; z: number };
}

function seatAt({ tone, angle, width, lap, out, side, offer }: Spot) {
  const a = (angle * Math.PI) / 180;
  const rim = onTable((Math.sin(a) * TABLE_D) / 2, (-Math.cos(a) * TABLE_D) / 2);
  const x = rim.x + Math.sign(angle) * out;
  const top = rim.y - (lap / UNIT.w) * width;
  /** The avatars look to our right: those on the right are mirrored, so everyone looks at the table. */
  const mirrored = angle > 0;
  const die = onTable(offer.x * DIE_UNIT, offer.z * DIE_UNIT);
  const artX = ((die.x - (x - width / 2)) / width) * UNIT.w;
  return {
    x, tone, side, mirrored, offer,
    /** The waiting die in the sitter's own (unmirrored) art units: where the finger goes. */
    dieAt: { x: mirrored ? UNIT.w - artX : artX, y: ((die.y - 1.2 - top) / width) * UNIT.w },
    dieOnScreen: die,
    /** Beside the table hair reaches higher than the art's top edge. */
    plateTop: top - width * 0.06 - (side ? 5 : 3.6),
    /** The middle of the chair's back (a side chair is turned, see Chair): over it an empty place waits. */
    backrestX: side ? x + (Math.sign(angle) * 31 * width) / UNIT.w : x,
    box: { left: `${x - width / 2}cqw`, top: `${top}cqw`, width: `${width}cqw`, aspectRatio: `${UNIT.w} / ${UNIT.h}` },
  };
}

/** Clockwise from the player: two beside the table, two behind it. The near side stays open, so no face is hidden. */
export const SEATS = [
  seatAt({ tone: "--brand-blue", angle: -97, width: 31, lap: 428, out: 4.6, side: true, offer: { x: -1.55, z: 0.1 } }),
  seatAt({ tone: "--brand-orange", angle: -35, width: 27, lap: 405, out: 0, side: false, offer: { x: -0.75, z: -1.5 } }),
  seatAt({ tone: "--brand-purple", angle: 35, width: 27, lap: 405, out: 0, side: false, offer: { x: 0.75, z: -1.5 } }),
  seatAt({ tone: "--brand-cyan", angle: 97, width: 31, lap: 428, out: 4.6, side: true, offer: { x: 1.55, z: 0.1 } }),
] as const;
