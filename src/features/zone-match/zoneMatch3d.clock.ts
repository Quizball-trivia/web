/**
 * The 3D view's clock, in seconds. The match runs on real time; the dev animation lab swaps in one it can slow down,
 * pause and scrub. `rate` scales the frame delta to match.
 */
export interface SceneClock {
  now(): number;
  rate(): number;
}

export const REAL_CLOCK: SceneClock = { now: () => performance.now() / 1000, rate: () => 1 };

/**
 * Fired on window once the match scene has drawn its first frame (the room keeps the coin toss up until then; the
 * full-time replay starts its goal). Here, not in the scene's module, so listening for it doesn't load Three.js.
 */
export const ZONE_3D_PAINTED = 'zm:3d-painted';
