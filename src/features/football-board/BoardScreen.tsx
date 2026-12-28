"use client";

import { LeaveMatchModal } from "@/features/room/LeaveMatchModal";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence } from "motion/react";
import { CircleHelp, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { boardCopy } from "./board.copy";
import { canAct } from "./board.rules";
import { SoundButton } from "@/features/auction/components/shared/AuctionAudioControl";
import { useBgm } from "@/lib/sounds/useGameSounds";
import { playBoardSfx, preloadBoardSfx } from "./board.sounds";
import { poppins, primaryButton, secondaryButton } from "./board.style";
import { useBoardFx } from "./fx/useBoardFx";
import { ActionPanel, panelFocus } from "./parts/ActionPanel";
import { BoardFrame } from "./parts/BoardFrame";
import { BoardRing } from "./parts/BoardRing";
import { Brand } from "./parts/Brand";
import { EventLog } from "./parts/EventLog";
import { RecentEvents } from "./parts/RecentEvents";
import { RulesSheet } from "./parts/RulesSheet";
import { Results } from "./parts/Results";
import { Standings } from "./parts/Standings";
import { TurnBanner } from "./parts/TurnBanner";
import { YouBar } from "./parts/YouBar";
import type { BoardScreenProps } from "./parts/types";

export type { BoardScreenProps };

/** A phone with little height, as with the browser's bars showing. */
const LOW_PHONE = "(max-height: 760px) and (max-width: 1023px)";
const watchLowPhone = (onChange: () => void) => { const q = window.matchMedia?.(LOW_PHONE); q?.addEventListener("change", onChange); return () => q?.removeEventListener("change", onChange); };
const useLowPhone = () => useSyncExternalStore(watchLowPhone, () => window.matchMedia?.(LOW_PHONE)?.matches ?? false, () => false);

export function BoardScreen(props: BoardScreenProps) {
  const copy = boardCopy(props.locale);
  const { state, mySeat, now } = props;
  const audio = props.audio ?? true;
  const { fx, held, skip, fromId } = useBoardFx(state, { idx: props.idx, mySeat, copy }, audio);

  useEffect(() => {
    if (!audio) return;
    preloadBoardSfx();
  }, [audio]);
  // The last roll and its cards play out before the results take over.
  const over = state.phase.k === "over" && !held;
  useBgm("match", audio && !over);

  const secondsLeft = Math.ceil((state.deadline - now) / 1000);
  const ticking = audio && !held && canAct(state, mySeat) && secondsLeft >= 1 && secondsLeft <= 3;
  const lastTick = useRef<string>("");
  useEffect(() => {
    if (!ticking) return;
    const mark = `${state.version}:${secondsLeft}`;
    if (lastTick.current === mark) return;
    lastTick.current = mark;
    playBoardSfx("tick");
  }, [ticking, secondsLeft, state.version]);

  const [rules, setRulesOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const setRules = (open: boolean) => { setRulesOpen(open); props.onPause?.(open); };
  // On a phone the card you act on comes first (under the banner), the board under it; back to the top when it opens.
  const focus = !held && panelFocus(state, mySeat);
  // While the die and cards play, the order stays as it was, so the board does not jump under a throw.
  const wantFirst = focus || over;
  const [first, setFirst] = useState(wantFirst);
  if (!held && first !== wantFirst) setFirst(wantFirst);
  // A question on a low screen gets the room: what does not help to answer it steps aside until the card is gone.
  const wantAsking = focus && (state.phase.k === "challenge" || state.phase.k === "scout" || state.phase.k === "show");
  const [asking, setAsking] = useState(wantAsking);
  if (!held && asking !== wantAsking) setAsking(wantAsking);
  const tight = useLowPhone() && asking;
  const hideFrom = fromId;
  const top = useRef<HTMLElement>(null);
  // A question to answer brings the page back up. (The room scrolls inside its own frame, not the window.)
  const toAnswer = !held && (state.phase.k === "challenge" || state.phase.k === "scout") && canAct(state, mySeat);
  useEffect(() => {
    if (toAnswer && window.matchMedia("(max-width: 1023px)").matches && (top.current?.getBoundingClientRect().top ?? 0) < -60) top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [toAnswer]);
  const party = state.config.everyoneAnswers;
  const extras = state.config.releaseClause || state.config.doubleOrNothing || state.config.seasonWindow || state.config.rivalCards;

  // Scores, trophies and the final/last-round notice update when the die and the walk have played, not when it is thrown.
  const rolling = held && !!fx?.dice;
  const [shown, setShown] = useState(state);
  if (!rolling && shown !== state) setShown(state);
  const ring = { ...props, copy, fx, held, skip, shown };

  const Wrap = props.bare ? Fragment : BoardFrame;
  return (
    <Wrap>
      <header ref={top} className={cn("flex scroll-mt-3 items-center justify-between gap-2", tight ? "mb-1.5" : "mb-3")}>
        <Brand copy={copy} className="min-w-0 break-words text-[13px] leading-[1.05] min-[380px]:text-sm sm:text-base lg:hidden" />
        <span className="hidden text-sm font-bold text-white/60 lg:block">{copy.tagline}</span>
        <span className="flex shrink-0 items-center gap-1">
          {audio && <SoundButton className="flex size-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/15" />}
          <button type="button" aria-label={copy.rulesTitle} disabled={held} onClick={() => setRules(true)} className="flex size-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/15 disabled:opacity-40"><CircleHelp className="size-4" /></button>
          <span className="whitespace-nowrap rounded-full bg-white/10 px-2 py-1 text-[11px] font-black sm:px-2.5 sm:text-xs" style={poppins}>{copy.round(Math.min(shown.round, shown.config.maxRounds), shown.config.maxRounds)}</span>
          {props.onLeave && !over && <button type="button" aria-label={copy.leave.button} onClick={() => setLeaving(true)} className="flex size-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/15"><LogOut className="size-4" /></button>}
        </span>
      </header>
      {(shown.lastRound || shown.finale) && !over && (
        <p className="mb-2 rounded-xl bg-brand-yellow px-3 py-1.5 text-center text-xs font-black text-black" style={poppins}>
          {shown.lastRound ? copy.lastRoundTag : copy.finaleLine(shown.config.finaleMult)}
        </p>
      )}
      <TurnBanner state={state} mySeat={mySeat} avatars={props.avatars} copy={copy} now={now} hideClock={focus && (state.phase.k === "challenge" || state.phase.k === "scout")} rolling={rolling} tight={tight} />
      {!tight && <YouBar state={shown} mySeat={mySeat} copy={copy} floats={(fx?.floats ?? []).filter((f) => f.seat === mySeat)} className="lg:hidden"
        onTable={() => document.getElementById("treble-table")?.scrollIntoView({ behavior: "smooth", block: "start" })} />}
      <div className={cn("flex flex-col gap-3 lg:grid lg:items-start lg:gap-4", over ? "lg:mx-auto lg:w-full lg:max-w-xl lg:grid-cols-1" : "lg:grid-cols-[minmax(0,1fr)_minmax(360px,42%)]")}>
        {/* At the end the results are the page; the finished board is not needed. */}
        <div className={cn("mx-auto w-full max-w-[760px]", first && "order-2 lg:order-none", over && "hidden")}>
          <BoardRing {...ring} />
          <div className="lg:hidden"><RecentEvents state={state} idx={props.idx} mySeat={mySeat} copy={copy} locale={props.locale} hideFrom={hideFrom} /></div>
        </div>
        <div className="contents lg:grid lg:gap-3">
          <div className={cn(first && "order-1 lg:order-none")}>{over ? <Results {...props} copy={copy} /> : <ActionPanel {...props} copy={copy} held={held} heldText={fx?.dice ? `${copy.doing.rolling}…` : undefined} tight={tight} />}</div>
          {/* The results card has the final table; the live standings would only repeat it. */}
          <div id="treble-table" className={cn("order-3 scroll-mt-2 lg:order-none", over && "hidden")}><Standings state={shown} idx={props.idx} mySeat={mySeat} avatars={props.avatars} copy={copy} fx={fx} /></div>
          {!over && <div className="hidden lg:block"><EventLog {...props} copy={copy} hideFrom={hideFrom} /></div>}
        </div>
      </div>
      <AnimatePresence>{rules && <RulesSheet copy={copy} targets={state.config.targets} party={party} extras={extras} onClose={() => setRules(false)} />}</AnimatePresence>
      {props.online && props.onLeave && <LeaveMatchModal open={leaving} onStay={() => setLeaving(false)} onForfeit={props.onLeave} />}
      {leaving && !props.online && props.onLeave && (
        <div role="dialog" aria-modal aria-label={copy.leave.title} onKeyDown={(e) => { if (e.key === "Escape") setLeaving(false); }} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl bg-surface-page-alt p-5 text-center">
            <p className="text-lg font-black" style={poppins}>{copy.leave.title}</p>
            <p className="mt-2 text-sm text-white/70">{copy.leave.text}</p>
            <button type="button" autoFocus onClick={() => setLeaving(false)} className={cn(primaryButton, "mt-5 w-full")}>{copy.leave.no}</button>
            <button type="button" onClick={() => { setLeaving(false); props.onLeave?.(); }} className={cn(secondaryButton, "mt-2 w-full")}>{copy.leave.yes}</button>
          </div>
        </div>
      )}
    </Wrap>
  );
}
