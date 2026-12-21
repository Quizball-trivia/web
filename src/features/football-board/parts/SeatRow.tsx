"use client";

import { RectangleVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { BoardCopy } from "../board.copy";
import { trophiesFor, type BoardState, type PackIndex } from "../board.rules";
import { poppins, seatTone } from "../board.style";
import { Floats } from "../fx/Floats";
import type { FxFloat } from "../fx/useBoardFx";
import { PointsBar } from "./PointsBar";
import { SeatAvatar } from "./SeatAvatar";
import { SquadChips } from "./SquadChips";
import { TrophyRow } from "./TrophyRow";

/** One standings row: avatar, name, points bar and next trophy, squad chips, points, money, trophies; tap to see the squad. */
export function SeatRow({ state, idx, seat: i, rank, mySeat, avatar, copy, floats, open, onToggle }: {
  state: BoardState; idx: PackIndex; seat: number; rank?: number; mySeat: number; avatar?: AvatarCustomization; copy: BoardCopy; floats: FxFloat[]; open: boolean; onToggle: () => void;
}) {
  const seat = state.seats[i];
  const me = i === mySeat;
  const targets = state.config.targets;
  // Trophies are handed out at New season: points can be ahead of the trophies actually won (several at once).
  const claimNow = trophiesFor(seat.points, targets) - seat.trophies;
  const claimable = seat.trophies < targets.length && claimNow > 0;
  const next = targets[seat.trophies];
  const hint = state.phase.k === "over" ? "" : seat.trophies >= targets.length ? copy.trebleDone
    : claimable ? copy.claimTrophy(copy.trophies[seat.trophies], claimNow) : next !== undefined ? copy.nextTrophy(copy.trophies[seat.trophies], next - seat.points) : "";
  return (
    <li className={cn("relative rounded-xl bg-surface-page-alt", me && "ring-2 ring-brand-yellow", !me && state.turn === i && state.phase.k !== "over" && "ring-2 ring-brand-blue", seat.left && "opacity-50")}>
      <span aria-hidden className={cn("absolute inset-y-3 left-0 w-1 rounded-r-full", seatTone(i))} />
      <button type="button" onClick={onToggle} className="flex w-full items-center gap-2 px-2.5 py-2 text-left" aria-expanded={open}>
        {rank !== undefined && <span className="w-3 shrink-0 text-center text-xs font-black tabular-nums text-white/50" style={poppins}>{rank}</span>}
        <SeatAvatar seat={i} name={seat.name} avatar={avatar} className={cn("relative size-8 ring-2", me ? "ring-brand-yellow" : "ring-white/60")} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span dir="auto" className="truncate text-sm font-black">{me ? copy.you : seat.name}</span>
            {seat.jail > 0 && <RectangleVertical aria-label={copy.squares.jail} className="size-3 shrink-0 fill-brand-red text-brand-red" />}
            {seat.left && <span className="text-[10px] font-bold text-brand-red-light">{copy.left}</span>}
          </span>
          <PointsBar points={seat.points} targets={targets} />
          {hint && <span className={cn("mt-0.5 block text-[10px]", claimable ? "font-bold text-brand-yellow" : "text-white/55")}>{hint}</span>}
          <SquadChips state={state} idx={idx} seat={i} copy={copy} />
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm font-black tabular-nums" style={poppins}>{copy.points(seat.points)}</span>
          <span className={cn("block text-xs font-bold tabular-nums", seat.money < 0 ? "text-brand-red-light" : "text-brand-yellow")}>{copy.money(seat.money)}</span>
          <span className="mt-0.5 flex items-center justify-end gap-1">
            <TrophyRow count={Math.max(seat.trophies, 0)} />
            <span className="text-[10px] font-black tabular-nums text-white/60" style={poppins}>{copy.trophyCount(seat.trophies)}</span>
          </span>
        </span>
      </button>
      <Floats floats={floats} />
      {open && (
        <ul className="flex flex-wrap gap-1 border-t border-white/10 px-2.5 py-2">
          {seat.owned.length === 0 && <li className="text-xs text-white/50">{copy.emptySquad}</li>}
          {seat.owned.map((id) => {
            const p = idx.players.get(id)!;
            return <li key={id} className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold"><span className="size-2 rounded-full bg-brand-green" />{p.name} <span className="text-white/50">{p.points}</span></li>;
          })}
        </ul>
      )}
    </li>
  );
}
