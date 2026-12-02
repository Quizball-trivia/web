import { ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import type { BoardState, PackIndex } from "../board.rules";
import { poppins, TONE_TEXT } from "../board.style";
import { describeEvent } from "../board.text";

/** The last eight events (desktop column). */
export function EventLog({ state, idx, mySeat, copy, locale, hideFrom = null }: { state: BoardState; idx: PackIndex; mySeat: number; copy: BoardCopy; locale: string; hideFrom?: number | null }) {
  return (
    <section className="rounded-2xl bg-surface-page-alt p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-black uppercase text-white/60" style={poppins}><ScrollText className="size-3.5" />{copy.log}</p>
      <ol className="mt-2 grid gap-1">
        {/* While the die rolls, what it rolled stays out of the log. */}
        {[...state.events].filter((e) => hideFrom === null || e.id < hideFrom).reverse().slice(0, 8).map((e) => {
          const d = describeEvent(e, state, idx, mySeat, copy, locale);
          return <li key={e.id} className={cn("text-xs leading-snug", TONE_TEXT[d.tone])}>{d.text}</li>;
        })}
      </ol>
    </section>
  );
}
