/** Career Wheel: eight spins, one footballer's life. Pure rules; what is on the wheels comes from outside (`WheelSet`). */
export interface WheelOption {
  label: string;
  /** How good for a career, 0 to 10. */
  worth: number;
  /** A club or national side: its two colours, and the shirt the player puts on from here. */
  colors?: readonly [string, string];
  shirt?: string;
}
export interface WheelStep { id: string; title: string; options: readonly WheelOption[] }
export interface WheelSet { steps: readonly WheelStep[]; /** From the highest: the name a career gets from `from` points up. */ ranks: ReadonlyArray<{ from: number; title: string }> }

const TAU = 360;
/**
 * The angle (degrees, clockwise) a wheel at `from` must turn to so that option `pick` stands under the pointer at the
 * top. `inside` (0 to 1): where in the segment it stops. Always forward, at least `turns` full turns.
 */
export function stopAt(from: number, count: number, pick: number, inside: number, turns: number): number {
  const size = TAU / count;
  // Segment 0 is centred under the pointer at 0 degrees; its middle 80% keeps clear of the borders.
  const target = -(pick * size) - (inside - 0.5) * size * 0.8;
  const forward = ((target - from) % TAU + TAU) % TAU;
  return from + forward + turns * TAU;
}
/** The option under the pointer at this angle. */
export const under = (angle: number, count: number): number => Math.round((((-angle % TAU) + TAU) % TAU) / (TAU / count)) % count;

/** 40 for the worst life, 99 for the best. */
export function ratingOf(set: WheelSet, picks: readonly number[]): number {
  const got = set.steps.reduce((sum, step, i) => sum + (step.options[picks[i] ?? -1]?.worth ?? 0), 0);
  const best = set.steps.reduce((sum, step) => sum + Math.max(...step.options.map(({ worth }) => worth)), 0);
  return Math.round(40 + 59 * (got / best) ** 1.15);
}
export const rankOf = (set: WheelSet, rating: number): string => set.ranks.find(({ from }) => rating >= from)?.title ?? "";

/** What the player wears after these spins: the last shirt they were given. */
export function shirtOf(set: WheelSet, picks: readonly number[]): { shirt: string | null; colors: readonly [string, string] | null } {
  for (let i = picks.length - 1; i >= 0; i -= 1) {
    const one = set.steps[i]?.options[picks[i]!];
    if (one?.shirt) return { shirt: one.shirt, colors: one.colors ?? null };
  }
  return { shirt: null, colors: null };
}

/** A label in short lines that fit a segment. */
export function linesOf(label: string, width = 12): string[] {
  const lines: string[] = [];
  for (const word of label.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
