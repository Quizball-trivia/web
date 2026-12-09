/**
 * What a game adds to the stage on its own (the 3D variants, /dev/stage-games): a camera shot it can take over (the
 * director's camera comes back when it lets go), and a 60 fps burst while its own 3D pieces move. No three.js here, so
 * a 2D chunk can import it.
 */

export interface StageShot {
  pos: [number, number, number];
  look: [number, number, number];
  /** Vertical field of view (degrees); omitted: the stage's own. */
  fov?: number;
}

let burstUntil = 0;
const clock = () => performance.now() / 1000;

/** Draw at 60 fps for the next `seconds` (a game's own piece is moving: a dart, a die, a runner). */
export function stageBurst(seconds = 1.5) {
  burstUntil = Math.max(burstUntil, clock() + seconds);
}

export const stageBursting = () => clock() < burstUntil;
