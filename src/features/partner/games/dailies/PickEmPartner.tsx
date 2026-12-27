"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { footballText } from "@/components/game/FootballText";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { playCopy } from "../../game-kit/play/playCopy";
import { PaperCheck, PaperCross } from "../../game-kit/play/shapes";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { PartnerDailyShell, type PartnerDailyBoardContext } from "./PartnerDailyShell";
import type { PickEmItem, PickEmReveal } from "./dailyPlay.types";

/** Pick Em = the "imposter" daily: select every option that fits; points only for exactly the right set. */
export function PickEmPartner(props: PartnerGameScreenProps) {
  return (
    <PartnerDailyShell<PickEmItem>
      {...props}
      gameId="pick-em"
      revealMs={3_000}
      renderBoard={(ctx) => <Board key={`${ctx.play.playId}:${ctx.play.index}:${ctx.controller.epoch}`} {...ctx} />}
    />
  );
}

const TURN_MS = 130;

type Mark = "hit" | "missed" | "wrong" | "out" | null;

/** Paper tiles that turn yellow when picked; the right ones are then turned up one by one. */
function Board({ play, item, controller, settle }: PartnerDailyBoardContext<PickEmItem>) {
  const texts = playCopy(controller.lang);
  const reveal = play.reveal as PickEmReveal | null;
  const still = useReducedMotion() ?? false;
  const [selected, setSelected] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [turned, setTurned] = useState(0);

  const order = useMemo(() => {
    if (!reveal) return [];
    const right = item.options.filter((o) => reveal.correctOptionIds.includes(o.id)).map((o) => o.id);
    return [...right, ...reveal.picked.filter((id) => !right.includes(id))];
  }, [reveal, item.options]);

  useEffect(() => {
    if (!reveal) return;
    const done = () => settle({ right: reveal.correct, late: reveal.picked.length === 0 && !submitted });
    const step = still ? 0 : TURN_MS;
    const timers = order.map((id, i) => window.setTimeout(() => {
      setTurned(i + 1);
      if (still) return;
      const right = reveal.correctOptionIds.includes(id);
      playSfx("playPin", { rate: right ? 1 + i * 0.08 : 0.6 });
    }, i * step));
    timers.push(window.setTimeout(done, order.length * step + 180));
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal !== null]);

  const locked = play.resolved || submitted || controller.busy;
  const markOf = (id: string): Mark => {
    if (!reveal) return null;
    const at = order.indexOf(id);
    if (at < 0) return "out";
    if (at >= turned) return null;
    if (!reveal.correctOptionIds.includes(id)) return "wrong";
    return reveal.picked.includes(id) ? "hit" : "missed";
  };
  const picks = reveal ? reveal.picked : selected;

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center gap-4">
      <div className="shrink-0 text-center">
        <p className={cn("text-balance font-black leading-tight", item.prompt.length > 90 ? "text-xl" : "text-2xl lg:text-3xl")}>{footballText(item.prompt)}</p>
        <p className="mt-1.5 text-sm font-semibold text-white/75">{texts.pickAll}</p>
      </div>
      <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-2.5 max-lg:max-h-[470px] lg:max-h-[320px] lg:grid-cols-5 lg:gap-3">
        {item.options.map((option, i) => {
          const mark = markOf(option.id);
          const on = picks.includes(option.id);
          return (
            <motion.button
              key={option.id}
              type="button"
              data-testid="daily-imposter-option"
              data-state={mark ?? (on ? "picked" : "idle")}
              aria-pressed={on}
              disabled={locked}
              onClick={() => {
                if (locked) return;
                playSfx("playPop", { rate: on ? 0.8 : 1 + selected.length * 0.05 });
                setSelected((prev) => (prev.includes(option.id) ? prev.filter((x) => x !== option.id) : [...prev, option.id]));
              }}
              initial={still ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, scale: mark === "hit" || mark === "wrong" ? [1, 1.08, 1] : 1, rotate: on && !mark ? (i % 2 ? 1.5 : -1.5) : 0 }}
              transition={{ duration: 0.24, delay: reveal || on ? 0 : i * 0.025 }}
              className={cn(
                "relative flex min-h-[52px] [@media(max-height:640px)]:min-h-11 items-center justify-center rounded-[18px] px-3 py-2 text-center font-extrabold leading-tight transition-[background-color,color,opacity] duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 lg:min-h-[96px]",
                option.text.length > 18 ? "text-[15px] max-[359px]:text-[13px]" : "text-[17px] max-[359px]:text-[14px] lg:text-lg",
                mark === "hit" ? "bg-[var(--leaf)] text-[var(--navy)]"
                  : mark === "missed" ? "bg-[var(--navy)] text-[var(--leaf)] outline-dashed outline-[3px] -outline-offset-[3px] outline-[var(--leaf)]"
                  : mark === "wrong" ? "bg-[var(--coral)] text-[var(--navy)]"
                  : on ? "bg-[var(--sun)] text-[var(--navy)]"
                  : "bg-[var(--cream)] text-[var(--navy)] enabled:hover:bg-white",
                mark === "out" && "opacity-30",
              )}
            >
              <span className="[overflow-wrap:anywhere]">{option.text}</span>
              {(mark ? mark === "hit" || mark === "wrong" : on) && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className="absolute -right-1.5 -top-1.5 z-10 flex size-7 items-center justify-center rounded-full border-[3px] border-[var(--navy)] bg-[var(--cream)] text-[var(--navy)]">
                  {mark === "wrong" ? <PaperCross className="size-3.5" /> : <PaperCheck className="size-3.5" />}
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>
      <button
        type="button"
        data-testid="daily-imposter-submit"
        disabled={locked}
        onClick={() => {
          if (locked) return;
          setSubmitted(true);
          playSfx("playLock");
          void controller.answer({ optionIds: selected });
        }}
        className="h-16 w-full shrink-0 rounded-[20px] bg-[var(--sun)] text-lg font-black text-[var(--navy)] transition-[filter,opacity] hover:brightness-105 disabled:bg-white/10 disabled:text-white/60 lg:mx-auto lg:max-w-[420px]"
      >
        {texts.confirm(picks.length)}
      </button>
    </div>
  );
}
