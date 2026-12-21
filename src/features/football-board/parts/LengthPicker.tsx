import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { GAME_LENGTHS, lengthMinutes, type GameLength } from "../board.rules";
import { poppins } from "../board.style";

/** Quick / Normal / Long, with the minutes for this many players. */
export function LengthPicker({ copy, seats, length, onLength }: { copy: BoardCopy; seats: number; length: GameLength; onLength: (l: GameLength) => void }) {
  return (
    <fieldset className="text-left">
      <legend className="sr-only">{copy.lengthTitle}</legend>
      <p className="px-1 text-xs font-black uppercase text-brand-yellow" style={poppins}>{copy.lengthTitle}</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {GAME_LENGTHS.map((l) => (
          <button key={l} type="button" aria-pressed={length === l} onClick={() => onLength(l)}
            className={cn("rounded-xl px-2 py-2.5 text-center transition", length === l ? "border-2 border-brand-yellow bg-brand-yellow text-black" : "border-2 border-brand-blue bg-transparent text-white hover:bg-white/5")}>
            <span className="block text-sm font-black uppercase" style={poppins}>{copy.lengths[l]}</span>
            <span className={cn("block text-[11px] font-semibold", length === l ? "text-black/70" : "text-white/60")}>{copy.lengthHelp(lengthMinutes(seats, l))}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
