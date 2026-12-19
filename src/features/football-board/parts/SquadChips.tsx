import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { setsOf, type BoardState, type PackIndex } from "../board.rules";
import { poppins } from "../board.style";

/** A seat's signings at a glance, by league; a full set is yellow (that is where rivals pay rent). */
export function SquadChips({ state, idx, seat, copy }: { state: BoardState; idx: PackIndex; seat: number; copy: BoardCopy }) {
  const byLeague = new Map<string, number>();
  for (const id of state.seats[seat].owned) {
    const l = idx.players.get(id)!.league;
    byLeague.set(l, (byLeague.get(l) ?? 0) + 1);
  }
  if (!byLeague.size) return null;
  const sets = setsOf(state, idx, seat);
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {[...byLeague].map(([l, n]) => (
        <span key={l} title={sets.includes(l) ? copy.setTag : undefined} className={cn("rounded px-1 py-px text-[9px] font-black leading-tight", sets.includes(l) ? "bg-brand-yellow text-black" : "bg-white/10 text-white")} style={poppins}>
          {l === "LEG" ? copy.squaresShort.legend : idx.leagues.get(l)!.short}{n > 1 ? ` ×${n}` : ""}
        </span>
      ))}
    </span>
  );
}
