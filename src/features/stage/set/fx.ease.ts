/** The sets' easings (no three.js: DOM pins use them too). */

export const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
export const easeOut = (k: number) => 1 - (1 - clamp01(k)) ** 3;
export const easeInOut = (k: number) => { const u = clamp01(k); return u * u * (3 - 2 * u); };
/** Overshoots a little and settles on 1. */
export const backOut = (k: number) => { const u = clamp01(k) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
/** A heavy thing dropped: lands on 1 and bounces twice. */
export const drop = (k: number) => {
  const u = clamp01(k);
  if (u < 0.55) return (u / 0.55) ** 2;
  if (u < 0.82) return 1 - 0.12 * (1 - ((u - 0.685) / 0.135) ** 2);
  return 1 - 0.03 * (1 - ((u - 0.91) / 0.09) ** 2);
};
