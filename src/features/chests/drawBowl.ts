/** The Cup Draw bowl, shared by the store card picture and the draw: one glass half-sphere and the balls inside. */
export const BOWL = { cx: 180, rim: 196, r: 128 } as const;
export const BALL_R = 18;
/** Ball centres stay within this radius of the bowl's centre, so a ball never crosses the glass. */
const INNER = BOWL.r - BALL_R - 3;
const STEP = BALL_R * 2 + 1;
const ROW_GAP = Math.round(STEP * 0.866);

/** How far a ball centre at height `y` may go either side of the middle and still sit inside the glass. */
export function innerSpan(y: number): number {
  return Math.sqrt(Math.max(0, INNER ** 2 - (y - BOWL.rim) ** 2));
}

/**
 * The balls as they settle: a nested pile resting on the curved glass (2 at the bottom, then 5, then 6), every ball
 * inside it. Top row first, so the first entries are the ones a hand can reach.
 */
export const BOWL_BALLS: ReadonlyArray<readonly [number, number]> = (() => {
  const rows: Array<Array<readonly [number, number]>> = [];
  // The bottom pair rests on the glass; each row above sits in the gaps of the one below (counts alternate even/odd).
  let y = BOWL.rim + Math.floor(Math.sqrt(INNER ** 2 - (STEP / 2) ** 2));
  for (let row = 0; y - BALL_R >= BOWL.rim + 4; row++, y -= ROW_GAP) {
    const span = innerSpan(y);
    let n = row % 2 === 0 ? 2 : 1;
    while (((n + 2 - 1) / 2) * STEP <= span) n += 2;
    rows.push(Array.from({ length: n }, (_, i) => [Math.round(BOWL.cx + (i - (n - 1) / 2) * STEP), y] as const));
  }
  return rows.reverse().flat();
})();

/** The balls in the top two rows: the ones a hand reaching in can take. */
export const REACHABLE = BOWL_BALLS.filter(([, y]) => y <= BOWL_BALLS[0]![1] + ROW_GAP).length;
