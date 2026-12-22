"use client";

import { motion } from "motion/react";
import { SeatFriendButton } from "@/features/online-kit/SeatFriendButton";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { BoardCopy } from "../board.copy";
import { TROPHY_ART, TROPHY_LOCKED } from "../board.art";
import { IDLE_LIMIT, rankSeats, type BoardState, type PackIndex } from "../board.rules";
import { poppins, primaryButton, secondaryButton } from "../board.style";
import { Confetti } from "../fx/Confetti";
import { SeatAvatar } from "./SeatAvatar";
import { TrophyRow } from "./TrophyRow";

/** Trophies spring in one by one (s apart). */
const TROPHY_STAGGER_S = 0.25;

/** The end: the winner's trophies, headline, squad, play again. */
/** Places as the server pays them: seats level on trophies, points and money (and both in or both out) share one. */
export function sharedPlaces(state: BoardState): Array<{ seat: number; place: number }> {
  const out: Array<{ seat: number; place: number }> = [];
  rankSeats(state).forEach((seat, i) => {
    const prev = out[i - 1];
    const x = state.seats[seat];
    const y = prev ? state.seats[prev.seat] : null;
    const level = y !== null && x.left === y.left && x.trophies === y.trophies && x.points === y.points && x.money === y.money;
    out.push({ seat, place: level ? prev!.place : i + 1 });
  });
  return out;
}

export function Results({ state, idx, mySeat, avatars, copy, onPlayAgain, coins, coinsNote, exit, friendIds }: {
  state: BoardState; idx: PackIndex; mySeat: number; avatars: AvatarCustomization[]; copy: BoardCopy; onPlayAgain?: () => void;
  coins?: number | null; coinsNote?: string | null; exit?: { label: string; onExit: () => void };
  /** The account to offer "Add friend" for, by seat (seatFriendId). */
  friendIds?: ReadonlyArray<string | null>;
}) {
  const p = state.phase as Extract<BoardState["phase"], { k: "over" }>;
  const winner = p.winner;
  const treble = p.reason === "treble";
  const headline = winner === null ? copy.draw : winner === mySeat ? (treble ? copy.youWon : copy.youWin) : treble ? copy.wonTreble(state.seats[winner].name) : copy.wins(state.seats[winner].name);
  const me = state.seats[mySeat];
  // A player taken out sees why first (not "everyone else left", which describes the others).
  const sub = me?.left ? (me.idle >= IDLE_LIMIT ? copy.end.droppedIdle : copy.end.youLeft)
    : p.reason === "rounds" ? copy.finalWhistle : p.reason === "alone" ? copy.aloneWin : null;
  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-brand-yellow bg-surface-page-alt p-4 text-center sm:p-5">
      <div className="relative mx-auto flex w-fit items-end gap-1">
        {[0, 1, 2].map((i) => (
          <motion.img key={i} src={winner !== null && i < state.seats[winner].trophies ? TROPHY_ART[i] : TROPHY_LOCKED[i]} alt=""
            initial={{ scale: 0.3, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 13, delay: 0.15 + i * TROPHY_STAGGER_S }}
            className={cn("object-contain", i === 2 ? "size-20 sm:size-28" : "size-14 sm:size-20")} />
        ))}
        {winner !== null && <Confetti delay={0.9} count={48} />}
      </div>
      <p className="mt-3 break-words text-xl font-black uppercase leading-tight sm:text-2xl" style={poppins}>{headline}</p>
      {sub && <p className="mt-1 text-sm text-white/60">{sub}</p>}
      {coins ? <p className="mx-auto mt-3 w-fit rounded-full bg-brand-yellow px-4 py-1 text-base font-black text-black" style={poppins}>{copy.end.coins(coins)}</p> : null}
      {!coins && coinsNote ? <p className="mx-auto mt-3 w-fit max-w-full rounded-full bg-white/10 px-4 py-1 text-xs font-bold text-white/80" style={poppins}>{coinsNote}</p> : null}
      {winner !== null && (
        <div className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full bg-surface-page py-1 pl-1 pr-3">
          <SeatAvatar seat={winner} name={state.seats[winner].name} avatar={avatars[winner]} className="size-8" />
          <span className="text-sm font-black">{winner === mySeat ? copy.you : state.seats[winner].name}</span>
          <span className="text-xs text-white/60">{copy.squadCount(state.seats[winner].owned.length)} · {copy.points(state.seats[winner].points)}</span>
        </div>
      )}
      {winner !== null && (
        <ul className="mt-3 flex flex-wrap justify-center gap-1">
          {state.seats[winner].owned.map((id) => <li key={id} className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold">{idx.players.get(id)!.name}</li>)}
        </ul>
      )}
      <p className="mt-5 text-left text-xs font-black uppercase text-brand-yellow" style={poppins}>{copy.finalTable}</p>
      <p className="text-left text-[11px] text-white/55">{copy.rankedBy}</p>
      <ol className="mt-2 grid gap-1 text-left">
        {sharedPlaces(state).map(({ seat: i, place }) => (
          <li key={i} className={cn("flex items-center gap-2 rounded-xl bg-surface-page px-2.5 py-1.5", i === mySeat && "ring-2 ring-brand-yellow")}>
            <span className="w-3 text-center text-xs font-black tabular-nums text-white/50" style={poppins}>{place}</span>
            <SeatAvatar seat={i} name={state.seats[i].name} avatar={avatars[i]} className="size-6" />
            <span className="min-w-0 flex-1 break-words text-sm font-bold leading-tight">{i === mySeat ? copy.you : state.seats[i].name}</span>
            <SeatFriendButton friendId={friendIds?.[i]} name={state.seats[i].name} className="w-9 shrink-0 sm:w-24" />
            <TrophyRow count={state.seats[i].trophies} size="size-4" className="shrink-0" />
            <span className="shrink-0 text-right tabular-nums" style={poppins}>
              <span className="block text-xs font-black">{copy.points(state.seats[i].points)}</span>
              <span className="block text-[10px] font-bold text-brand-yellow">{copy.money(state.seats[i].money)}</span>
            </span>
          </li>
        ))}
      </ol>
      {onPlayAgain && <button type="button" onClick={onPlayAgain} className={cn(primaryButton, "mt-5 w-full")}>{copy.playAgain}</button>}
      {exit && <button type="button" onClick={exit.onExit} className={cn(secondaryButton, "mt-2 w-full")}>{exit.label}</button>}
    </div>
  );
}
