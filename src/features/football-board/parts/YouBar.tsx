import { Coins } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { rankSeats, trophiesFor, type BoardState } from "../board.rules";
import { poppins } from "../board.style";
import { Floats } from "../fx/Floats";
import type { FxFloat } from "../fx/useBoardFx";
import { TrophyRow } from "./TrophyRow";

/** Your own seat, with the trophy goal wrapping below on narrow screens: rank, money, points, trophies, what the next trophy needs, and your own
 *  money/points changes popping up as they happen. */
export function YouBar({ state, mySeat, copy, floats = [], className, onTable }: { state: BoardState; mySeat: number; copy: BoardCopy; floats?: FxFloat[]; className?: string; onTable?: () => void }) {
  const me = state.seats[mySeat];
  if (!me || state.phase.k === "over") return null;
  const targets = state.config.targets;
  const claim = trophiesFor(me.points, targets) - me.trophies;
  const next = targets[me.trophies];
  // In the last round a lap may no longer be possible: the goal is then the table.
  const goal = state.lastRound && me.trophies < targets.length ? copy.lastRoundTag : me.trophies >= targets.length ? copy.trebleDone : claim > 0 ? copy.youBar.claim(claim) : next !== undefined ? copy.youBar.next(next - me.points, copy.trophies[me.trophies]) : "";
  return (
    <button type="button" onClick={onTable} aria-label={copy.table} className={cn("relative mb-2 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-surface-page-alt px-3 py-1.5 text-left text-xs font-bold", className)}>
      <span className="font-black tabular-nums text-white/50" style={poppins}>{rankSeats(state).indexOf(mySeat) + 1}</span>
      <span className="shrink-0 whitespace-nowrap font-black uppercase text-brand-yellow" style={poppins}>{copy.you}</span>
      <span className="flex items-center gap-1 whitespace-nowrap tabular-nums text-brand-yellow"><Coins aria-hidden className="size-3.5" />{copy.money(me.money)}</span>
      <span className="whitespace-nowrap tabular-nums" style={poppins}>{copy.points(me.points)}</span>
      <TrophyRow count={me.trophies} size="size-4" className="shrink-0" />
      <Floats floats={floats} inline />
      <span className={cn("ms-auto min-w-0 text-end text-[11px] leading-tight [text-wrap:pretty]", claim > 0 ? "text-brand-yellow" : "text-white/60")}>{goal}</span>
    </button>
  );
}
