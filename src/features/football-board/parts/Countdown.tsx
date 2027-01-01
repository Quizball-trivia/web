import { cn } from "@/lib/utils";
import type { BoardState } from "../board.rules";
import { poppins } from "../board.style";

/** Seconds left on the current clock; red from 5. */
export function Countdown({ state, now }: { state: BoardState; now: number }) {
  if (state.phase.k === "over" || state.phase.k === "show") return null;
  const left = Math.max(0, Math.ceil((state.deadline - now) / 1000));
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-black tabular-nums", left <= 5 ? "bg-brand-red text-play-ink" : "bg-brand-blue text-white ring-2 ring-white/70")} style={poppins}>{left}s</span>;
}
