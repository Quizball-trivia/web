"use client";

import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { BOARD, canAct, canDouble, offersFor, type Answer, type BoardEvent, type BoardState } from "../board.rules";
import { secondaryButton } from "../board.style";
import { BuyPanel } from "./BuyPanel";
import { JailPanel } from "./JailPanel";
import { PickRivalPanel } from "./PickRivalPanel";
import { QuestionCard } from "./QuestionCard";
import { StakeCard } from "./StakeCard";
import type { BoardScreenProps } from "./types";
import { WaitPanel } from "./WaitPanel";

/** The question being revealed in this pause: the event the engine tied to it (never an older one from the history). */
export function settledCard(state: BoardState): Extract<BoardEvent, { k: "challenge" | "scout" }> | null {
  if (state.phase.k !== "show" || state.phase.reveal === undefined) return null;
  const id = state.phase.reveal;
  const e = state.events.find((x) => x.id === id);
  return e && (e.k === "challenge" || e.k === "scout") ? e : null;
}

/** On a phone the board steps aside while you decide or watch your answer settle: the card comes first. */
export function panelFocus(state: BoardState, mySeat: number): boolean {
  const p = state.phase;
  if (p.k === "over") return false;
  if (p.k === "roll") return canAct(state, mySeat);
  if (p.k === "show") return settledCard(state) !== null;
  if (p.k === "challenge") return canAct(state, mySeat) || state.turn === mySeat || p.rival === mySeat || (p.all && !state.seats[mySeat].left);
  return canAct(state, mySeat);
}

/** Picks the panel for the current phase: your move, or what you are waiting for. */
export function ActionPanel(props: BoardScreenProps & { copy: BoardCopy; held: boolean; heldText?: string; tight?: boolean }) {
  const { state, idx, mySeat, locale, onAction, copy, held, now } = props;
  const p = state.phase;
  // Same height as the roll button, so nothing below it moves while the die and the cards play.
  // While the cards play, and until a question's clock really starts (a reload mid-animation has no animation to wait
  // for), the panel holds: an answer before then would be refused.
  const early = (state.phase.k === "challenge" || state.phase.k === "scout") && now < state.opensAt - 250;
  if (held || early) return <div aria-busy className="flex h-11 items-center justify-center rounded-xl bg-surface-page-alt text-xs font-bold text-white/50">{props.heldText ?? "…"}</div>;
  const me = state.seats[mySeat];
  const mine = canAct(state, mySeat);
  const other = state.seats[state.turn]?.name ?? "";
  const c = state.config;
  const secondsLeft = state.deadline === Number.MAX_SAFE_INTEGER ? null : Math.max(0, Math.ceil((state.deadline - now) / 1000));
  const onAnswer = (answer: Answer) => onAction({ k: "answer", answer });
  // A list card is answered one guess at a time; the screen shows the seat's own progress as the server judged it.
  const list = { progress: p.k === "challenge" || p.k === "scout" ? p.lists?.[mySeat] : undefined, onGuess: (text: string) => onAction({ k: "guess", text }) };

  if (p.k === "over") return null;
  if (p.k === "show") {
    const e = settledCard(state);
    if (!e) return null;
    const card = idx.cards.get(e.card)!;
    if (e.k === "scout") {
      const title = e.trial ? copy.trialTitle : copy.scoutTitle;
      const signed = e.trial && e.right ? state.events.find((x) => x.id > e.id && x.k === "buy" && x.seat === e.seat) : undefined;
      const note = signed && signed.k === "buy" ? copy.revealNote.signed(idx.players.get(signed.playerId)!.name) : undefined;
      return <QuestionCard tight={props.tight} key={e.card + state.turn} card={card} title={title} copy={copy} locale={locale} onAnswer={() => {}} reveal={{ right: e.seat === mySeat ? e.right : null, gain: "", note }} />;
    }
    const mineResult = e.seat === mySeat ? { right: e.right, money: e.money, points: e.points ?? 0 }
      : e.rival?.seat === mySeat ? { ...e.rival, points: 0 }
      : e.others?.find((o) => o.seat === mySeat) ? { ...e.others.find((o) => o.seat === mySeat)!, points: 0 } : null;
    const title = e.comeback ? copy.comebackTitle : e.rival ? copy.duelTitle(state.seats[e.seat === mySeat ? e.rival.seat : e.seat].name) : copy.fx.everyone;
    return <QuestionCard tight={props.tight} key={e.card + state.turn} card={card} title={title} copy={copy} locale={locale} onAnswer={() => {}}
      reveal={{ right: mineResult ? mineResult.right : null, gain: mineResult ? (mineResult.money || mineResult.points ? copy.reveal.gain(mineResult.money, mineResult.points) : copy.noChange) : "", note: e.rival ? `${state.seats[e.seat].name} ${e.right ? "✓" : "✗"} · ${state.seats[e.rival.seat].name} ${e.rival.right ? "✓" : "✗"}` : e.comeback ? (e.right ? copy.revealNote.back : state.events.some((x) => x.id > e.id && x.k === "jail" && x.how === "served") ? copy.revealNote.served : copy.revealNote.stays) : undefined }} />;
  }
  if (p.k === "roll") {
    if (!mine) return <WaitPanel text={copy.rolling(other)} />;
    return <button type="button" onClick={() => onAction({ k: "roll" })} className={cn(secondaryButton, "w-full border-brand-blue bg-brand-blue hover:bg-brand-blue/85")}>{copy.roll}</button>;
  }
  if (p.k === "jail") {
    if (!mine) return <WaitPanel text={copy.event.jail.stays(other)} />;
    return <JailPanel copy={copy} turnsLeft={me.jail} bail={c.bail} canPay={me.money >= c.bail} onChoice={(choice) => onAction({ k: "jail", choice })} />;
  }
  if (p.k === "scout") {
    if (!mine) return <WaitPanel text={copy.answering(other)} />;
    const card = idx.cards.get(p.card)!;
    if (p.trial) {
      const youth = offersFor(state, idx, BOARD[p.square].league!).at(-1);
      return <QuestionCard tight={props.tight} key={`${p.card}:${state.turn}:${props.refusals ?? 0}`} card={card} title={copy.trialTitle} help={copy.trialHelp(youth ? idx.players.get(youth.playerId)!.name : "")} copy={copy} locale={locale} secondsLeft={secondsLeft} onAnswer={onAnswer} {...list} />;
    }
    return <QuestionCard tight={props.tight} key={`${p.card}:${state.turn}:${props.refusals ?? 0}`} card={card} title={copy.scoutTitle} help={copy.scoutHelp(c.scouting === "gate" ? "gate" : "discount")} copy={copy} locale={locale} secondsLeft={secondsLeft} onAnswer={onAnswer} {...list} />;
  }
  if (p.k === "stake") {
    if (!mine) return <WaitPanel text={copy.answering(other)} />;
    return <StakeCard copy={copy} kind={idx.cards.get(p.card)!.kind} win={c.challengeWin} loss={c.challengeLoss} points={c.challengePoints * (state.finale && c.finaleOn === "points" ? c.finaleMult : 1)} canDouble={canDouble(state, mySeat)} onStake={(double) => onAction({ k: "stake", double })} />;
  }
  if (p.k === "pick") {
    if (!mine) return <WaitPanel text={copy.waitingPick(other)} />;
    return <PickRivalPanel state={state} mySeat={mySeat} avatars={props.avatars} copy={copy} why={p.why} duelStake={c.duelStake} onPick={(seat) => onAction({ k: "pick", seat })} />;
  }
  if (p.k === "challenge") {
    const card = idx.cards.get(p.card)!;
    const duelWith = p.rival === null ? null : mySeat === state.turn ? state.seats[p.rival].name : other;
    const title = p.reason === "jail" ? copy.comebackTitle : duelWith ? copy.duelTitle(duelWith) : copy.challengeTitle;
    const mult = p.double ? 2 : 1;
    const help = duelWith ? copy.duelHelp(c.duelStake) : p.reason === "jail" ? undefined : `${p.double ? `${copy.doubled} ` : ""}${copy.stakes(c.challengeWin * mult, c.challengeLoss * mult)}`;
    const waiting = mine ? undefined : copy.waitingOthers(state.seats.filter((_, i) => canAct(state, i)).length);
    if (p.all && state.turn !== mySeat && !me.left) {
      return <QuestionCard tight={props.tight} key={`${p.card}:${state.turn}:${props.refusals ?? 0}`} card={card} title={copy.fx.everyone} help={copy.everyoneHelp(c.othersWin)} copy={copy} locale={locale} secondsLeft={secondsLeft} onAnswer={onAnswer} locked={!mine} waiting={waiting} {...list} />;
    }
    if (state.turn === mySeat || p.rival === mySeat) {
      const points = p.rival === null && p.reason !== "jail" && c.challengePoints ? c.challengePoints * mult * (state.finale && c.finaleOn === "points" ? c.finaleMult : 1) : 0;
      const pointsHelp = duelWith || p.reason === "jail" ? help : `${p.double ? `${copy.doubled} ` : ""}${copy.stakes(c.challengeWin * mult, c.challengeLoss * mult, points)}`;
      return <QuestionCard tight={props.tight} key={`${p.card}:${state.turn}:${props.refusals ?? 0}`} card={card} title={p.all ? copy.fx.everyone : title} help={pointsHelp} copy={copy} locale={locale} secondsLeft={secondsLeft} onAnswer={onAnswer} locked={!mine} waiting={waiting} {...list} />;
    }
    return <WaitPanel text={copy.answering(p.rival !== null ? `${other} · ${state.seats[p.rival].name}` : other)} />;
  }
  if (!mine) return <WaitPanel text={copy.waitingBuy(other)} />;
  return <BuyPanel state={state} idx={idx} mySeat={mySeat} copy={copy} locale={locale} phase={p} onBuy={(playerId) => onAction({ k: "buy", playerId })} />;
}
