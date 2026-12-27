"use client";

import { useEffect } from "react";
import { Eye } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "@/contexts/LocaleContext";
import type { TriviaMinesBoardView, TriviaMinesEvent, TriviaMinesPartnerMode } from "@/features/trivia-mines/TriviaMinesLive";
import { decimalText } from "@/lib/i18n/typography";
import { secondsShort } from "@/lib/i18n/secondsShort";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { PaperButton } from "../../game-kit/play/PaperButton";
import { PlayFrame } from "../../game-kit/play/PlayFrame";
import { PaperCheck, PaperCross } from "../../game-kit/play/shapes";
import { toPartnerLocale } from "../../partnerCopy";
import { DefenderShirt, MinesBoard } from "./MinesBoard";

let onScreen = false;
let spottedTimer = 0;

export function playMinesEvent(event: TriviaMinesEvent) {
  // An answer may still arrive after the player has left.
  if (!onScreen) return;
  // Every safe patch in a row sounds a little higher.
  if (event.type === "safe") playSfx("minesSafe", { rate: Math.min(1.8, 1 + (event.opened - 1) * 0.06) });
  else if (event.type === "tackled") playSfx("minesTackle");
  else if (event.type === "scout") playSfx("minesScout");
  else if (event.type === "banked") playSfx("gameBank");
  else {
    playSfx(event.correct ? "playRight" : "playWrong");
    if (event.flagged) spottedTimer = window.setTimeout(() => playSfx("minesSpotted"), 1400);
  }
}

const BUTTON = "flex h-16 flex-1 items-center justify-center gap-2 rounded-[20px] px-2 text-base font-black leading-tight transition-[filter,background-color,opacity] enabled:hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 lg:flex-none";

/** Freecroco's Trivia Mines: a paper pitch to run over instead of the site's grid of tiles. */
export function PartnerMinesView({ view, labels, onFinished, onExit, onLeave }: { view: TriviaMinesBoardView; /** Back in the middle of a play: settles it first. */ onLeave: () => void } & Pick<TriviaMinesPartnerMode, "labels" | "onFinished" | "onExit">) {
  const { t, locale } = useLocale();
  const lang = toPartnerLocale(locale);
  const { state, busy, error, secondsLeft, selected, answerResult } = view;
  const settled = state.status !== "active";

  useEffect(() => {
    onScreen = true;
    return () => { onScreen = false; window.clearTimeout(spottedTimer); };
  }, []);
  const returned = state.status === "expired";
  const number = (value: number) => value.toLocaleString(lang === "ru" ? "ru-RU" : lang === "ka" ? "ka-GE" : "en-GB");
  const points = state.status === "lost" ? 0 : state.status === "cashed" ? state.payout_coins ?? state.pot_coins : state.pot_coins;
  const say = (value: { en: string; ka: string; ru?: string }) => value[lang] || value.en;

  return (
    <PlayFrame onBack={onLeave} backLabel={t("common.back")} score={points} scoreLabel={labels.points} locale={lang} data-testid="trivia-mines-partner">
      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:gap-x-12">
        <div className="flex min-h-12 shrink-0 items-center justify-between gap-3 lg:col-start-2 lg:mt-[8dvh]">
          {settled
            ? <p className={cn("text-2xl font-black leading-tight", state.status === "lost" ? "text-[var(--coral)]" : "text-[var(--sun)]")}>{returned ? labels.points : state.status === "cashed" ? t("triviaMines.banked") : t("triviaMines.tackled")}</p>
            : <motion.p key={state.opened.length} initial={{ scale: state.opened.length ? 1.2 : 1 }} animate={{ scale: 1 }} className="origin-left text-4xl font-black leading-none tabular-nums text-[var(--sun)]">+{number(state.next_pot_coins - state.pot_coins)}</motion.p>}
          <div className="text-end">
            <div className="flex justify-end gap-1">{Array.from({ length: state.defender_count }, (_, n) => <DefenderShirt key={n} faded={n < state.flagged.length} className="size-7" />)}</div>
            <p className="mt-1 text-base font-black tabular-nums text-[var(--cream)]">{decimalText(state.mult_bp / 10000, 2, locale)}×</p>
          </div>
        </div>

        {/* A partner frame is short: the board shrinks with its height so the buttons under it stay in view. */}
        <MinesBoard state={state} locked={settled || state.phase !== "picking" || busy} onPick={view.pick} className="mx-auto w-full max-w-[min(100%,max(300px,calc(100dvh_-_250px)))] shrink-0 max-lg:my-auto lg:col-start-1 lg:self-center lg:row-span-2 lg:row-start-1 lg:max-w-[min(100%,calc(100dvh_-_130px))]" />

        <div className="shrink-0 lg:col-start-2">
          {!settled && state.phase === "picking" && (
            <div className="flex gap-2.5 lg:flex-col-reverse">
              <button type="button" data-testid="trivia-mines-scout" onClick={view.scout} disabled={busy || state.scouts_left <= 0 || state.flagged.length >= state.defender_count} className={cn(BUTTON, "bg-[var(--lilac)] text-[var(--navy)] disabled:opacity-40")}>
                <Eye className="size-6 shrink-0" strokeWidth={2.5} aria-hidden /> {t("triviaMines.scout", { n: String(state.scouts_left) })}
              </button>
              <button type="button" data-testid="trivia-mines-cashout" onClick={view.cashout} disabled={busy || state.opened.length === 0} className={cn(BUTTON, state.opened.length === 0 ? "bg-white/10 text-white/60" : "bg-[var(--sun)] text-[var(--navy)]")}>
                {labels.cashOut(number(state.pot_coins))}
              </button>
            </div>
          )}
          {error && !settled && <p role="alert" className="mt-3 text-center text-sm font-bold text-[var(--coral)]">{error}</p>}
          <AnimatePresence>
            {state.phase === "question" && state.question && (
              <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ type: "spring", stiffness: 320, damping: 28 }} className="rounded-[26px] bg-[var(--lilac)] p-4 text-[var(--navy)] max-lg:fixed max-lg:inset-x-2 max-lg:bottom-2 max-lg:z-40 max-lg:max-h-[85dvh] max-lg:overflow-y-auto">
                <p className="mb-2 flex items-center justify-between text-sm font-extrabold"><span>{t("triviaMines.scoutQuestion")}</span><span className={cn("rounded-full bg-[var(--navy)] px-3 py-1 text-base font-black tabular-nums", secondsLeft <= 3 ? "text-[var(--coral)]" : "text-[var(--cream)]")}>{secondsShort(secondsLeft, locale)}</span></p>
                <p className="mb-3 text-lg font-black leading-snug">{say(state.question.prompt)}</p>
                <div className="grid gap-2">
                  {state.question.options.map((option) => {
                    const mark = !answerResult ? (selected === option.id ? "picked" : "idle") : option.id === answerResult.correct ? "correct" : selected === option.id ? "wrong" : "dim";
                    return (
                      <button key={option.id} type="button" data-testid="trivia-mines-option" disabled={Boolean(selected)} onClick={() => view.answer(option.id)} className={cn("flex min-h-12 items-center justify-between rounded-2xl px-4 py-2.5 text-left text-base font-extrabold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--navy)]", mark === "correct" ? "bg-[var(--leaf)]" : mark === "wrong" ? "bg-[var(--coral)]" : mark === "picked" ? "bg-[var(--sun)]" : mark === "dim" ? "bg-[var(--cream)]/45" : "bg-[var(--cream)] hover:bg-white")}>
                        {say(option.text)}
                        {mark === "correct" && <PaperCheck className="size-5 shrink-0" />}
                        {mark === "wrong" && <PaperCross className="size-5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {answerResult && <p role="status" className="mt-2.5 text-center text-base font-extrabold">{answerResult.outcome === "correct" ? t("triviaMines.scoutHit") : answerResult.outcome === "late" ? t("triviaMines.scoutLate") : t("triviaMines.scoutMiss")}</p>}
              </motion.div>
            )}
          </AnimatePresence>
          {returned && (
            // Left before touching the board: the play was returned, so there are no points and no result to send.
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[26px] bg-[var(--cream)] p-4 text-center text-[var(--navy)]" data-testid="trivia-mines-play-returned">
              <p className="text-lg font-black">{labels.playReturned}</p>
              <p className="mt-1 text-sm font-semibold">{labels.playReturnedBody}</p>
              <PaperButton className="mt-3 h-14" onClick={view.playAgain}>{labels.play}</PaperButton>
              <button type="button" onClick={onExit} className="mt-2 h-11 w-full rounded-full text-sm font-extrabold hover:bg-[var(--navy)]/10">{labels.exit}</button>
            </motion.div>
          )}
          {settled && !returned && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <PaperButton data-testid="trivia-mines-finish" onClick={() => onFinished(state)}>{labels.finish}</PaperButton>
            </motion.div>
          )}
        </div>
      </div>
    </PlayFrame>
  );
}
