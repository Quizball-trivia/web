/** Where the ball is in the stage preview, so the footballers and the camera that follows them agree. */
const LOOP = { x: 7.5, z: 2.1, midZ: -9.6, seconds: 17 };
/** The moment shown to visitors who ask for less motion. */
export const STILL_AT = 2.1;

/** The run: a flat loop between the centre of the pitch and the far boards. */
export function playAt(t: number): { x: number; z: number } {
  const a = (t / LOOP.seconds) * Math.PI * 2;
  return { x: Math.sin(a) * LOOP.x, z: LOOP.midZ + Math.sin(a * 2) * LOOP.z };
}
