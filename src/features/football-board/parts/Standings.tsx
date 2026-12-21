"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { BoardCopy } from "../board.copy";
import { rankSeats, type BoardState, type PackIndex } from "../board.rules";
import { poppins, seatTone } from "../board.style";
import { Floats } from "../fx/Floats";
import type { Fx } from "../fx/useBoardFx";
import { SeatAvatar } from "./SeatAvatar";
import { SeatRow } from "./SeatRow";
import { TrophyRow } from "./TrophyRow";

/** Every seat, best first. On a phone a compact table (one line each) until "Table" opens the full rows with squads. */
export function Standings({ state, idx, mySeat, avatars, copy, fx }: { state: BoardState; idx: PackIndex; mySeat: number; avatars: AvatarCustomization[]; copy: BoardCopy; fx?: Fx | null }) {
  const [open, setOpen] = useState<number | null>(null);
  const [full, setFull] = useState(false);
  const order = rankSeats(state);
  const floats = (i: number) => (fx?.floats ?? []).filter((f) => f.seat === i);
  const rows = (
    <ol className="grid gap-1.5">
      {order.map((i, rank) => (
        <SeatRow key={i} rank={rank + 1} state={state} idx={idx} seat={i} mySeat={mySeat} avatar={avatars[i]} copy={copy} floats={floats(i)}
          open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
      ))}
    </ol>
  );
  return (
    <>
      <div className="hidden lg:block">{rows}</div>
      <div className="lg:hidden">
        {full ? rows : (
          <ol className="grid gap-1 rounded-xl bg-surface-page-alt p-2">
            {order.map((i, rank) => {
              const seat = state.seats[i];
              return (
                <li key={i} className={cn("relative flex items-center gap-2 rounded-lg px-1.5 py-1", i === mySeat && "bg-surface-page ring-1 ring-brand-yellow", state.turn === i && i !== mySeat && "bg-surface-page", seat.left && "opacity-50")}>
                  <span aria-hidden className={cn("absolute inset-y-1.5 left-0 w-0.5 rounded-r-full", seatTone(i))} />
                  <span className="w-3 text-center text-[11px] font-black tabular-nums text-white/50" style={poppins}>{rank + 1}</span>
                  <SeatAvatar seat={i} name={seat.name} avatar={avatars[i]} className="size-6" />
                  <span dir="auto" className="min-w-0 flex-1 truncate text-xs font-bold rtl:text-right">{i === mySeat ? copy.you : seat.name}</span>
                  {/* Narrow phones: trophies as a count, so points and money always fit. */}
                  <TrophyRow count={seat.trophies} size="size-4" className="hidden shrink-0 min-[360px]:flex" />
                  <span className="shrink-0 text-[11px] font-black tabular-nums text-white/70 min-[360px]:hidden" style={poppins}>{seat.trophies}/3</span>
                  <span className="shrink-0 text-right text-xs font-black tabular-nums" style={poppins}>{copy.points(seat.points)}</span>
                  <span className="shrink-0 text-right text-[11px] font-bold tabular-nums text-brand-yellow">{copy.money(seat.money)}</span>
                  {i !== mySeat && <Floats floats={floats(i)} />}
                </li>
              );
            })}
          </ol>
        )}
        <button type="button" onClick={() => setFull(!full)} aria-expanded={full} className="mt-1.5 w-full rounded-lg py-1.5 text-xs font-bold text-white/60 hover:bg-white/5">
          {full ? copy.less : `${copy.table} · ${copy.squad}`}
        </button>
      </div>
    </>
  );
}
