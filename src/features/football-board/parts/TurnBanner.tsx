"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { BoardCopy } from "../board.copy";
import { canAct, type BoardState } from "../board.rules";
import { poppins, seatTone } from "../board.style";
import { Countdown } from "./Countdown";
import { SeatAvatar } from "./SeatAvatar";

/** Who is on turn and what they are doing: yellow when you must act (your turn, or a card you answer on theirs),
 *  otherwise dark with the seat's colour as a stripe, so white text stays readable on every seat colour. */
export function TurnBanner({ state, mySeat, avatars, copy, now, hideClock, rolling, tight }: {
  state: BoardState; mySeat: number; avatars: AvatarCustomization[]; copy: BoardCopy; now: number; hideClock?: boolean;
  /** The die and the walk are still playing: the banner does not give away where they end, and no clock runs yet. */
  rolling?: boolean;
  /** A question on a low screen: one small line. */
  tight?: boolean;
}) {
  if (state.phase.k === "over") return null;
  const t = state.turn;
  const p = state.phase;
  const answerOnTheirs = !rolling && t !== mySeat && p.k === "challenge" && canAct(state, mySeat);
  const mine = t === mySeat || answerOnTheirs;
  const k = p.k;
  const doing = rolling ? copy.doing.rolling : k === "roll" ? (t === mySeat ? copy.doing.roll : copy.doing.rolling)
    : k === "challenge" || k === "scout" ? copy.doing.answer : k === "buy" ? copy.doing.buy : k === "pick" ? copy.doing.pick
    : k === "jail" ? copy.doing.jail : k === "stake" ? copy.doing.stake : copy.doing.wait;
  const head = answerOnTheirs ? (p.rival === mySeat ? copy.challenged : copy.answerNow) : t === mySeat ? copy.yourTurn : copy.turnOf(state.seats[t].name);
  // What someone is doing is said in the third person; on your own turn the panel says what to do.
  const sub = answerOnTheirs ? (p.rival === mySeat ? copy.challengedSub(state.seats[t].name) : copy.answerNowSub(state.seats[t].name)) : t !== mySeat ? doing : !rolling && k === "roll" ? doing : null;
  return (
    // The height is the wrapper's, so the question under it does not move when the old banner is gone.
    <div className={cn(tight ? "mb-1.5 h-9 overflow-hidden" : "mb-2")}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={`${t}-${answerOnTheirs}`} initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.3 }}
        className={cn("flex items-center gap-3 overflow-hidden rounded-2xl px-3", tight ? "h-9" : "py-2", mine ? "bg-brand-yellow text-black" : "bg-brand-blue text-white")}>
        {!mine && <span aria-hidden className={cn("-my-2 -ml-3 w-1.5 self-stretch", seatTone(t))} />}
        <SeatAvatar seat={t} name={state.seats[t].name} avatar={avatars[t]} plain className={cn("ring-2", tight ? "size-7" : "size-10", mine ? "ring-black/70" : "ring-white")} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-black uppercase leading-tight lg:text-lg" style={poppins}>{head}</span>
          {sub && !tight && <span className="line-clamp-2 block text-xs font-bold leading-tight opacity-80">{sub}</span>}
        </span>
        {!hideClock && !rolling && <Countdown state={state} now={now} />}
      </motion.div>
    </AnimatePresence>
    </div>
  );
}
