"use client";

import { LeaveMatchModal } from "@/features/room/LeaveMatchModal";
import { Fragment, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { CircleHelp, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { boardCopy } from "./board.copy";
import { canAct } from "./board.rules";
import { playBoardMusic, playBoardSfx, preloadBoardSfx, setBoardMusicOn, setBoardSfxOn, stopBoardMusic } from "./board.sounds";
import { poppins, primaryButton, secondaryButton } from "./board.style";
import { useBoardFx } from "./fx/useBoardFx";
import { ActionPanel, panelFocus } from "./parts/ActionPanel";
import { AudioToggles } from "./parts/AudioToggles";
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

function useAudioPref(key: string): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try { return typeof window === "undefined" || window.localStorage.getItem(key) !== "off"; } catch { return true; }
  });
  return [on, (v: boolean) => { setOn(v); try { window.localStorage.setItem(key, v ? "on" : "off"); } catch { /* per-browser convenience only */ } }];
}

export function BoardScreen(props: BoardScreenProps) {
  const copy = boardCopy(props.locale);
  const { state, mySeat, now } = props;
  const audio = props.audio ?? true;
  const [music, setMusic] = useAudioPref("tablero-music");
  const [sound, setSound] = useAudioPref("tablero-sound");
  const { fx, held, skip, fromId } = useBoardFx(state, { idx: props.idx, mySeat, copy }, audio);

  useEffect(() => { setBoardSfxOn(sound); }, [sound]);
  useEffect(() => { setBoardMusicOn(music); }, [music]);
  useEffect(() => {
    if (!audio) return;
    preloadBoardSfx();
    return () => stopBoardMusic();
  }, [audio]);
  // The last roll and its cards play out before the results take over.
  const over = state.phase.k === "over" && !held;
  const tense = state.finale || state.lastRound || state.seats.some((s) => s.trophies >= 2) || state.round >= state.config.maxRounds - 2;
  useEffect(() => {
    if (!audio) return;
    if (over) stopBoardMusic();
    else playBoardMusic(tense ? "tense" : "calm");
  }, [audio, over, tense]);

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
  const hideFrom = fromId;
  useEffect(() => {
    if (focus && window.matchMedia("(max-width: 1023px)").matches && window.scrollY > 80) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [focus, state.phase.k]);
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
      <header className="mb-3 flex items-center justify-between gap-2">
        <Brand copy={copy} className="min-w-0 break-words text-[13px] leading-[1.05] min-[380px]:text-sm sm:text-base lg:hidden" />
        <span className="hidden text-sm font-bold text-white/60 lg:block">{copy.tagline}</span>
        <span className="flex shrink-0 items-center gap-1">
          {audio && <AudioToggles copy={copy} music={music} sound={sound} setMusic={setMusic} setSound={setSound} />}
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
      <TurnBanner state={state} mySeat={mySeat} avatars={props.avatars} copy={copy} now={now} hideClock={focus && (state.phase.k === "challenge" || state.phase.k === "scout")} rolling={rolling} />
      <YouBar state={shown} mySeat={mySeat} copy={copy} floats={(fx?.floats ?? []).filter((f) => f.seat === mySeat)} className="lg:hidden"
        onTable={() => document.getElementById("treble-table")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
      <div className={cn("flex flex-col gap-3 lg:grid lg:items-start lg:gap-4", over ? "lg:mx-auto lg:w-full lg:max-w-xl lg:grid-cols-1" : "lg:grid-cols-[minmax(0,1fr)_minmax(360px,42%)]")}>
        {/* At the end the results are the page; the finished board is not needed. */}
        <div className={cn("mx-auto w-full max-w-[760px]", first && "order-2 lg:order-none", over && "hidden")}>
          <BoardRing {...ring} />
          <div className="lg:hidden"><RecentEvents state={state} idx={props.idx} mySeat={mySeat} copy={copy} locale={props.locale} hideFrom={hideFrom} /></div>
        </div>
        <div className="contents lg:grid lg:gap-3">
          <div className={cn(first && "order-1 lg:order-none")}>{over ? <Results {...props} copy={copy} /> : <ActionPanel {...props} copy={copy} held={held} heldText={fx?.dice ? `${copy.doing.rolling}…` : undefined} />}</div>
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
