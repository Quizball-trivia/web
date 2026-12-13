/**
 * The sale: what the room does once the hammer has landed. Pure timing and geometry, so the room (the managers, drawn
 * in 2D) and its 3D scene (the lamps) agree on the same beats. Times are seconds after the hammer started to fall.
 */

/** The second knock lands here (AuctionRoom plays it, and the crowd, at these beats). */
export const SALE_LANDS_S = 0.55;
/** The room goes back to normal by now. */
export const SALE_ENDS_S = 3.4;

const clamp01 = (k: number) => Math.max(0, Math.min(1, k));
const smooth = (k: number) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** How much of the sale is on (0–1): in as the hammer lands, held, then out. */
export function saleGlow(t: number): number {
  if (t < SALE_LANDS_S || t >= SALE_ENDS_S) return 0;
  return Math.min(smooth((t - SALE_LANDS_S) / 0.3), 1 - smooth((t - (SALE_ENDS_S - 0.7)) / 0.7));
}

/**
 * A manager's lamp during the sale: the winner's flares and flickers like camera flashes, the rest of the room dims so
 * the eye goes to him. `base` is what the lamp was at.
 */
export function saleLamp(base: number, t: number, winner: boolean): number {
  const glow = saleGlow(t);
  if (glow === 0) return base;
  return winner ? base + glow * (42 + 14 * Math.sin(t * 19)) : base * (1 - 0.62 * glow);
}

/** The manager the winner outbid last: the one who drops his shoulders. Null when nobody else bid. */
export function runnerUpSeatId(bids: readonly { seatId: string }[], winnerSeatId: string | null | undefined): string | null {
  if (!winnerSeatId) return null;
  for (let i = bids.length - 1; i >= 0; i -= 1) {
    if (bids[i].seatId !== winnerSeatId) return bids[i].seatId;
  }
  return null;
}

/** How far the beaten manager has slumped (0–1): a beat after the hammer, held while the winner celebrates. */
export function beatenSlump(t: number): number {
  if (t < SALE_LANDS_S + 0.1 || t >= SALE_ENDS_S) return 0;
  return Math.min(smooth((t - SALE_LANDS_S - 0.1) / 0.45), 1 - smooth((t - (SALE_ENDS_S - 0.6)) / 0.6));
}

export interface ConfettiPiece {
  /** Where it lands, in the winner's own heights (x right, y down from his head). */
  x: number;
  y: number;
  /** How high it is thrown first (heights, up). */
  lift: number;
  turn: number;
  delay: number;
  /** Seconds in the air. */
  life: number;
  /** Index into the burst's colours. */
  color: number;
  wide: boolean;
}

/** A small deterministic generator: the same lot throws the same confetti on every screen. */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export const hashSeed = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** The confetti thrown over the winner: up and out from his head, then down past his feet. */
export function confettiBurst(seed: number, count = 26, colors = 3): ConfettiPiece[] {
  const random = mulberry(seed);
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    return {
      x: side * (0.12 + random() * 0.62),
      y: 0.55 + random() * 0.6,
      lift: 0.25 + random() * 0.45,
      turn: side * (180 + random() * 540),
      delay: random() * 0.22,
      life: 1.5 + random() * 0.8,
      color: i % colors,
      wide: random() > 0.5,
    };
  });
}
