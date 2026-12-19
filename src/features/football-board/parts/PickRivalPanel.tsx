import { RectangleVertical, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { BoardCopy } from "../board.copy";
import { BOARD, type BoardState } from "../board.rules";
import { poppins } from "../board.style";
import { SeatAvatar } from "./SeatAvatar";
import { TrophyRow } from "./TrophyRow";

/** Pick a rival (head to head or red card): with their trophies, points, money and how far they are from New season. */
export function PickRivalPanel({ state, mySeat, avatars, copy, why, duelStake, onPick }: {
  state: BoardState; mySeat: number; avatars: AvatarCustomization[]; copy: BoardCopy; why: "duel" | "redCard"; duelStake: number; onPick: (seat: number) => void;
}) {
  const rivals = state.seats.map((s, i) => ({ s, i })).filter(({ s, i }) => i !== mySeat && !s.left);
  return (
    <div className={cn("rounded-2xl border-2 bg-surface-page-alt p-4", why === "redCard" ? "border-brand-red" : "border-brand-blue")}>
      <p className="flex items-center gap-2 text-sm font-black uppercase" style={poppins}>
        {why === "redCard" ? <RectangleVertical className="size-4 fill-brand-red text-brand-red" /> : <Swords className="size-4 text-brand-blue" />}{copy.pickTitle[why]}
      </p>
      <p className="mt-0.5 text-xs text-white/60">{why === "duel" ? copy.duelHelp(duelStake) : copy.pickHelp.redCard}</p>
      <ul className="mt-3 grid gap-2">
        {rivals.map(({ s: seat, i }) => (
          <li key={i}>
            <button type="button" data-pick-rival onClick={() => onPick(i)} className="flex w-full items-center gap-3 rounded-xl bg-white/10 p-2.5 text-left transition hover:bg-white/5">
              <SeatAvatar seat={i} name={seat.name} avatar={avatars[i]} className="size-9" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5"><span dir="auto" className="truncate text-sm font-black">{seat.name}</span><TrophyRow count={seat.trophies} size="size-4" className="shrink-0" /></span>
                <span className="block text-[11px] text-white/60">
                  {copy.points(seat.points)} · <span className="text-brand-yellow">{copy.money(seat.money)}</span> · {copy.pickTo((BOARD.length - seat.pos) % BOARD.length || BOARD.length)}
                </span>
              </span>
              <span className={cn("shrink-0 rounded-md px-2 py-1 text-[11px] font-black uppercase", why === "redCard" ? "bg-brand-red text-white" : "bg-brand-blue text-white")}>{copy.pickCue}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
