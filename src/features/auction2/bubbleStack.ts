/** Where something said over a head is on the screen, in px. The tail of a bubble hangs under it. */
export interface SaidBox { left: number; right: number; top: number; bottom: number; tail?: number }
export interface Said { key: string; lift: number; boxes: readonly SaidBox[] }

/** Whether what is said this far up covers something else. */
export const covers = (boxes: readonly SaidBox[], lift: number, said: Said) => boxes.some((box) => said.boxes.some((other) => (
  box.left < other.right && box.right > other.left
  && box.top - lift < other.bottom - said.lift && box.bottom - lift > other.top - said.lift
)));

/**
 * Where something new is said so that it covers nothing: over its sender's head, or one step up, above what a neighbour is
 * already saying there. Never higher, or a busy table would hide the board: with no room left the oldest one in the way goes.
 * `said` is the oldest first.
 */
export function placeSaid(boxes: readonly SaidBox[], said: readonly Said[]): { lift: number; gone: string[] } {
  const inTheWay = (lift: number) => said.filter((entry) => covers(boxes, lift, entry));
  const low = inTheWay(0);
  if (low.length === 0) return { lift: 0, gone: [] };
  const under = low.filter((entry) => entry.lift === 0);
  const step = Math.max(0, ...under.flatMap((entry) => entry.boxes.flatMap((other) => boxes
    .filter((box) => box.left < other.right && box.right > other.left)
    .map((box) => box.bottom + (box.tail ?? 0) - other.top))));
  // Not past the top of the screen.
  const lift = Math.max(0, Math.min(step, ...boxes.map((box) => box.top)));
  const high = inTheWay(lift);
  const newest = (entries: Said[]) => said.lastIndexOf(entries[entries.length - 1]);
  if (lift > 0 && (high.length === 0 || newest(high) < newest(low))) return { lift, gone: high.map((entry) => entry.key) };
  return { lift: 0, gone: low.map((entry) => entry.key) };
}
