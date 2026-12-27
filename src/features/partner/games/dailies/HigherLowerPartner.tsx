"use client";

import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { footballText } from "@/components/game/FootballText";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { playCopy } from "../../game-kit/play/playCopy";
import { PaperBall, PaperCheck, PaperCross } from "../../game-kit/play/shapes";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { PartnerDailyShell, type PartnerDailyBoardContext } from "./PartnerDailyShell";
import type { HigherLowerFeedback, HigherLowerItem, HigherLowerReveal } from "./dailyPlay.types";

/** A round is a chain of matchups: pick the higher value each time; one mistake or the clock ends the round. */
export function HigherLowerPartner(props: PartnerGameScreenProps) {
  return (
    <PartnerDailyShell<HigherLowerItem>
      {...props}
      gameId="higher-lower"
      revealMs={2_200}
      renderBoard={(ctx) => <Board key={`${ctx.play.playId}:${ctx.play.index}:${ctx.controller.epoch}`} {...ctx} />}
    />
  );
}

/** How long a passed matchup's values stay up before the next matchup shows. The round's clock keeps running. */
const FLASH_MS = 850;
const ROLL_MS = 420;

type Side = "left" | "right";

/** Two halves of the screen; the bigger number takes over. */
function Board({ play, item, controller, settle }: PartnerDailyBoardContext<HigherLowerItem>) {
  const reveal = play.reveal as HigherLowerReveal | null;
  const [flash, setFlash] = useState<{ left: string; right: string; values: { left: number; right: number }; picked: Side } | null>(null);
  const [pending, setPending] = useState<Side | null>(null);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(id);
  }, [flash]);

  const last = item.passed[item.passed.length - 1];
  // The failing (or final) matchup keeps its values on screen during the reveal.
  const final = play.resolved && last && item.passed.length === item.matchupIndex + 1
    ? { values: { left: last.leftValue, right: last.rightValue }, picked: last.pick as Side }
    : null;
  useEffect(() => {
    if (!reveal) return;
    if (final) playSfx("playCount");
    const id = window.setTimeout(() => {
      if (reveal.cleared) playSfx("playPerfect");
      settle({ right: reveal.cleared, late: !final });
    }, final ? ROLL_MS : 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal !== null]);

  const values = flash?.values ?? final?.values ?? null;
  const picked = flash?.picked ?? final?.picked ?? pending;
  const step = flash ? item.matchupIndex - 1 : item.matchupIndex;
  const names = { left: flash?.left ?? item.left, right: flash?.right ?? item.right };
  const disabled = play.resolved || pending !== null || flash !== null;
  const passed = item.passed.filter((p) => p.correct).length;

  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);

  const pick = async (side: Side) => {
    if (disabled) return;
    setPending(side);
    playSfx("gameTap");
    const shown = { left: item.left, right: item.right };
    const result = await controller.answer<HigherLowerFeedback>({ matchupIndex: item.matchupIndex, pick: side });
    if (gone.current) return;
    setPending(null);
    const feedback = result?.feedback;
    if (feedback?.correct && result && !result.play.resolved) {
      playSfx("playClimb", { rate: Math.min(1.8, 1 + item.matchupIndex * 0.07) });
      setFlash({ ...shown, values: { left: feedback.leftValue, right: feedback.rightValue }, picked: side });
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="shrink-0 text-center">
        <p className="mb-1 text-sm font-bold text-[var(--sun)] lg:text-base">{item.statLabel && item.statLabel !== item.prompt ? item.statLabel : playCopy(controller.lang).whoHasMore}</p>
        <p className={cn("text-balance font-black leading-tight", item.prompt.length > 90 ? "text-lg" : "text-xl lg:text-3xl")}>{footballText(item.prompt)}</p>
        <Stairs total={item.matchupCount} passed={passed} current={play.resolved ? -1 : step} failed={reveal !== null && !reveal.cleared ? passed : -1} />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.16 }} className="relative flex min-h-[220px] flex-1 flex-col gap-2 max-lg:max-h-[520px] lg:max-h-[380px] lg:flex-row lg:gap-3">
          <Half side="left" name={names.left} values={values} picked={picked} disabled={disabled} onPick={pick} />
          <Half side="right" name={names.right} values={values} picked={picked} disabled={disabled} onPick={pick} />
          {!values && (
            <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--navy)] p-1.5"><PaperBall className="size-14 [@media(max-height:640px)]:size-8" /></span>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Half({ side, name, values, picked, disabled, onPick }: {
  side: Side;
  name: string;
  values: { left: number; right: number } | null;
  picked: Side | null;
  disabled: boolean;
  onPick: (side: Side) => void;
}) {
  const wins = values !== null && values[side] >= values[side === "left" ? "right" : "left"];
  const mine = picked === side;
  return (
    <motion.button
      type="button"
      data-testid="daily-highlow-pick"
      data-side={side}
      disabled={disabled}
      onClick={() => onPick(side)}
      initial={false}
      animate={{ flexGrow: values ? (wins ? 1.7 : 1) : mine ? 1.12 : 1 }}
      transition={{ type: "spring", stiffness: 210, damping: 22, delay: values ? ROLL_MS / 1000 * 0.7 : 0 }}
      className={cn(
        "relative flex min-h-0 basis-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-[28px] px-5 text-center text-[var(--navy)] transition-[opacity,filter] duration-300 enabled:hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70",
        side === "left" ? "bg-[var(--sky)]" : "bg-[var(--coral)]",
        values && !wins && "opacity-45",
        !values && picked && !mine && "opacity-60",
      )}
    >
      <span className={cn("text-balance font-black leading-[1.05] [overflow-wrap:anywhere]", name.length > 16 ? "text-2xl lg:text-3xl" : "text-3xl lg:text-4xl")}>{name}</span>
      {values && <Rolling value={values[side]} />}
      {values && mine && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 16, delay: ROLL_MS / 1000 * 0.8 }} className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-[var(--cream)]">
          {wins ? <PaperCheck className="size-6 text-[var(--leaf-ink)]" /> : <PaperCross className="size-6 text-[var(--navy)]" />}
        </motion.span>
      )}
    </motion.button>
  );
}

function Rolling({ value }: { value: number }) {
  const still = useReducedMotion() ?? false;
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) return;
    const run = animate(0, value, { duration: ROLL_MS / 1000, ease: "easeOut", onUpdate: (v) => setShown(v) });
    return () => run.stop();
  }, [value, still]);
  // Fractions (a rating) keep their decimals once the count has landed.
  const text = shown === value ? value : Math.round(shown);
  return <span className="text-5xl font-black leading-none tabular-nums lg:text-6xl">{text.toLocaleString("en-GB").replace(/,/g, " ")}</span>;
}

/** The chain as stairs: one step up for every matchup got right. */
function Stairs({ total, passed, current, failed }: { total: number; passed: number; current: number; failed: number }) {
  return (
    <div className="mx-auto mt-3 flex h-8 max-w-[300px] items-end gap-1" role="img" aria-label={`${passed}/${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("flex-1 rounded-t-[4px] transition-colors duration-300", i === failed ? "bg-[var(--coral)]" : i < passed ? "bg-[var(--sun)]" : i === current ? "bg-[var(--cream)]" : "bg-white/15")} style={{ height: `${28 + (i / Math.max(1, total - 1)) * 72}%` }} />
      ))}
    </div>
  );
}
