"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2 } from "lucide-react";
import { footballText } from "@/components/game/FootballText";
import type { RoadToGoalPartnerView } from "@/features/mini-games/components/RoadToGoal";
import { playSfx, preloadSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { PartnerGameIntro } from "../../game-kit/PartnerGameIntro";
import { PlayFrame, VerdictSticker, type StepMark, type Verdict } from "../../game-kit/play/PlayFrame";
import { PaperCheck, PaperCross } from "../../game-kit/play/shapes";
import { partnerCopy, type PartnerLocale } from "../../partnerCopy";
import { partnerGameTitle } from "../../partnerGames";
import { PARTNER_ROAD_TO_GOAL_COPY, ROAD_PAPER_COPY } from "./partnerRoadToGoalCopy";
import { drawRoad } from "./roadScene";

const START_POINTS = 100;

/** Freecroco's Road to Goal: a striker, one defender per question, and the points painted on the grass. */
export function RoadToGoalPaper({ view, locale, onExit }: { view: RoadToGoalPartnerView; locale: PartnerLocale; onExit: () => void }) {
  const copy = ROAD_PAPER_COPY[locale];
  const base = PARTNER_ROAD_TO_GOAL_COPY[locale];
  const { phase, progress, question, selected } = view;
  const zones = view.multipliers.length;
  const number = (value: number) => value.toLocaleString(locale === "ru" ? "ru-RU" : locale === "ka" ? "ka-GE" : "en-GB");
  const last = progress >= zones - 1;
  // While a right answer plays out, the run already holds the zone after it.
  const won = Math.round(view.multipliers[Math.min(progress, zones - 1)] * START_POINTS);

  useEffect(() => { preloadSfx("playDribble", "minesTackle", "gameBank", "playGoal"); }, []);
  const heard = useRef<string>("");
  const later = useRef(0);
  const playLater = (name: Parameters<typeof playSfx>[0], ms: number) => {
    window.clearTimeout(later.current);
    later.current = window.setTimeout(() => playSfx(name), ms);
  };
  useEffect(() => () => window.clearTimeout(later.current), []);
  useEffect(() => {
    const now = `${phase}:${progress}`;
    if (heard.current === now) return;
    const first = heard.current === "";
    heard.current = now;
    // A run opened again on a settled phase has nothing to announce.
    if (first) return;
    if (phase === "correct") {
      playSfx("playRight", { rate: 1 + progress * 0.05 });
      if (last) playLater("playGoal", 560);
      else playLater("playDribble", 120);
    } else if (phase === "tackle") playLater(last ? "playWrong" : "minesTackle", last ? 480 : 60);
    else if (phase === "cashed") playSfx("gameBank");
    else if (phase === "complete") playSfx("playPerfect");
  }, [phase, progress, last]);

  const seconds = Math.ceil(view.remainingMs / 1000);
  const hurry = phase === "question" && selected === null && seconds > 0 && seconds <= 3 ? seconds : null;
  useEffect(() => { if (hurry !== null) playSfx("gameTick"); }, [hurry]);

  if (phase === "idle") {
    if (!view.ready) return <div className="mt-16 flex justify-center"><Loader2 className="size-8 animate-spin text-[var(--sun)]" aria-hidden /></div>;
    return (
      <PartnerGameIntro
        gameId="road-to-goal"
        title={partnerGameTitle("road-to-goal", locale)}
        description={base.copy.subtitle}
        rules={base.copy.introBody ?? ""}
        note={copy.usesPlay}
        startLabel={copy.start}
        backLabel={partnerCopy(locale).backToGames}
        busy={view.busy}
        error={view.error}
        onStart={view.start}
        onBack={onExit}
        startTestId="road-to-goal-kickoff"
      />
    );
  }

  const lost = phase === "tackle" || phase === "tackled";
  const cleared = progress + (phase === "correct" ? 1 : 0);
  const marks: StepMark[] = view.multipliers.map((_, i) => (i < cleared ? "right" : i === progress && lost ? "wrong" : null));
  const answering = phase === "question" || phase === "correct" || phase === "tackle";
  const verdict: Verdict | null = phase === "correct" ? { right: true, text: number(won) } : phase === "tackle" ? { right: false, text: last ? copy.saved : copy.tackled } : null;
  const right = question && question.answer >= 0 ? question.options[question.answer] : null;
  const twoUp = question?.options.every((o) => o.length <= 11) ?? false;

  return (
    <PlayFrame
      data-testid="road-play"
      data-phase={phase}
      onBack={onExit}
      backLabel={partnerCopy(locale).backToGames}
      locale={locale}
      score={lost ? 0 : phase === "cashed" || phase === "complete" ? view.payout : phase === "correct" ? won : view.currentPoints}
      scoreLabel={partnerCopy(locale).pointsLabel}
      steps={{ index: progress, marks }}
      clock={answering ? { left: seconds, total: Math.round(view.durationMs / 1000), stopped: phase !== "question", key: progress } : null}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
        <div className="relative min-h-[120px] flex-1 [@media(max-height:640px)]:min-h-[96px] overflow-hidden rounded-[28px] max-lg:max-h-[430px] lg:h-full">
          <Scene view={view} />
          <VerdictSticker rays={progress} verdict={verdict} />
        </div>

        <div className="flex shrink-0 flex-col justify-center lg:min-h-0">
          <AnimatePresence mode="wait" initial={false}>
            {answering && question ? (
              <motion.div key={`q${progress}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  {question.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={question.image.url} alt="" className="h-20 max-w-[34%] shrink-0 rounded-xl object-contain" />
                  )}
                  <p className={cn("flex-1 text-balance font-extrabold leading-snug [overflow-wrap:anywhere]", question.q.length > 110 ? "text-base" : "text-lg lg:text-2xl")}>{footballText(question.q)}</p>
                </div>
                <div className={cn("grid auto-rows-fr gap-2.5", twoUp && "grid-cols-2")}>
                  {question.options.map((option, i) => {
                    const state = selected === null ? "idle" : question.answer < 0 ? (i === selected ? "picked" : "dim") : i === question.answer ? "correct" : i === selected ? "wrong" : "dim";
                    return (
                      <button
                        key={option}
                        type="button"
                        data-testid="road-to-goal-option"
                        data-state={state}
                        disabled={phase !== "question" || selected !== null}
                        onClick={() => { playSfx("gameTap"); view.answer(i); }}
                        className={cn(
                          "flex min-h-14 items-center justify-between gap-2 rounded-[18px] px-4 py-2 text-left text-[17px] font-extrabold leading-tight text-[var(--navy)] transition-[background-color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 [@media(max-height:640px)]:min-h-11 [@media(max-height:640px)]:text-[15px]",
                          state === "correct" ? "bg-[var(--leaf)]" : state === "wrong" ? "bg-[var(--coral)]" : state === "picked" ? "bg-white" : "bg-[var(--cream)] enabled:hover:bg-white",
                          state === "dim" && "opacity-35",
                        )}
                      >
                        <span className="[overflow-wrap:anywhere]">{option}</span>
                        {state === "correct" && <PaperCheck className="size-5 shrink-0" />}
                        {state === "wrong" && <PaperCross className="size-5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : phase === "decision" ? (
              <motion.div key={`d${progress}`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <Choice testId="road-to-goal-cashout" className="bg-[var(--leaf)]" label={copy.take} value={number(view.currentPoints)} disabled={view.busy} onClick={view.bank} />
                  <Choice testId="road-to-goal-continue" className="bg-[var(--sun)]" label={copy.goFor} value={number(view.nextPoints)} disabled={view.busy} onClick={() => { playSfx("gameTap"); view.goOn(); }} />
                </div>
                <p className="text-center text-sm font-semibold text-white/75">{copy.risk}</p>
              </motion.div>
            ) : (
              <motion.div key="over" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="flex flex-col items-center gap-1 rounded-[28px] bg-[var(--cream)] p-5 text-center text-[var(--navy)]">
                <p className="text-2xl font-black">{lost ? (last ? copy.saved : copy.tackled) : phase === "complete" ? copy.goal : copy.banked}</p>
                <p className="text-5xl font-black leading-tight tabular-nums">{lost ? 0 : `+${number(view.payout)}`}</p>
                {lost && right && <p className="text-base font-bold">{copy.rightWas(right)}</p>}
                <button type="button" data-testid="road-to-goal-finish" onClick={view.finish} className="mt-3 h-14 w-full max-w-[360px] rounded-[18px] bg-[var(--sun)] text-lg font-black transition-[filter] hover:brightness-105">{base.finishLabel}</button>
              </motion.div>
            )}
          </AnimatePresence>
          {view.error && <p role="alert" className="mt-2 text-center text-sm font-bold text-[var(--coral)]">{view.error}</p>}
        </div>
      </div>
    </PlayFrame>
  );
}

function Choice({ label, value, className, testId, disabled, onClick }: { label: string; value: string; className: string; testId: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" data-testid={testId} disabled={disabled} onClick={onClick} className={cn("flex min-h-32 flex-col items-center justify-center gap-1 rounded-[24px] px-3 text-[var(--navy)] transition-[filter,scale] duration-150 hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 disabled:opacity-60 lg:min-h-44 [@media(max-height:640px)]:min-h-24", className)}>
      <span className="text-center text-base font-extrabold leading-tight">{label}</span>
      <span className="text-5xl font-black leading-none tabular-nums">{value}</span>
    </button>
  );
}

function Scene({ view }: { view: RoadToGoalPartnerView }) {
  const still = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ view, began: 0, key: "" });
  useEffect(() => { live.current.view = view; });

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let frame = 0;
    const tick = (now: number) => {
      const { view: v } = live.current, key = `${v.phase}:${v.progress}`;
      if (live.current.key !== key) { live.current.key = key; live.current.began = now; }
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRoad(ctx, w, h, {
        phase: v.phase,
        progress: v.progress,
        points: v.multipliers.map((m) => Math.round(m * START_POINTS)),
        pressure: v.phase === "decision" ? 0 : 1 - Math.min(1, v.remainingMs / v.durationMs),
        since: now - live.current.began,
        time: now,
        still,
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still]);

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
