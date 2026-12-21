import { botMove } from "../board.bots";
import { act, createGame, indexPack, STANDARD_RULES, tick, type BoardPack, type BoardState } from "../board.rules";

/** Every state of one bots-only game (for checks over a whole game). */
export function simulateStates(pack: BoardPack, seats: number, seed: number): BoardState[] {
  const idx = indexPack(pack);
  let now = 0;
  let s = createGame(pack, Array.from({ length: seats }, (_, i) => `P${i}`), seed, now, STANDARD_RULES);
  let r = seed;
  const random = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const out = [s];
  for (let step = 0; step < 3000 && s.phase.k !== "over"; step++) {
    now = Math.max(now + 500, s.opensAt);
    if (s.phase.k === "show") { now = s.deadline; s = tick(s, idx, now); out.push(s); continue; }
    for (let i = 0; i < seats; i++) {
      const move = botMove(s, idx, i, 0.6, random);
      if (!move) continue;
      now = Math.max(now, s.opensAt);
      s = act(s, idx, i, move, now);
      out.push(s);
    }
  }
  return out;
}
