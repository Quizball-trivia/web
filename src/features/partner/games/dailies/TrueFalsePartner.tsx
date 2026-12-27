"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, animate, type PanInfo } from "motion/react";
import { footballText } from "@/components/game/FootballText";
import { trueFalseOptions } from "@/features/daily/TrueFalseGame";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { PaperCheck, PaperCross } from "../../game-kit/play/shapes";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { PartnerDailyShell, type PartnerDailyBoardContext } from "./PartnerDailyShell";
import type { TrueFalseItem, TrueFalseReveal } from "./dailyPlay.types";

export function TrueFalsePartner(props: PartnerGameScreenProps) {
  return (
    <PartnerDailyShell<TrueFalseItem>
      {...props}
      gameId="true-false"
      renderBoard={(ctx) => <Board key={`${ctx.play.playId}:${ctx.play.index}:${ctx.controller.epoch}`} {...ctx} />}
    />
  );
}

/** How far the card must be thrown to count as an answer. */
const THROW_PX = 90;
const FACE = "absolute inset-0 flex flex-col items-center justify-center rounded-[28px] [backface-visibility:hidden]";

/** A card to throw towards True or False (or tap); it turns over to show the truth. */
function Board({ play, item, controller, settle }: PartnerDailyBoardContext<TrueFalseItem>) {
  const reveal = play.reveal as TrueFalseReveal | null;
  const still = useReducedMotion() ?? false;
  const [picked, setPicked] = useState<boolean | null>(null);
  const options = useMemo(() => trueFalseOptions(item.trueLabel, item.falseLabel), [item.trueLabel, item.falseLabel]);
  const x = useMotionValue(0);
  const tilt = useTransform(x, [-220, 220], [-13, 13]);
  const leftGlow = useTransform(x, [-THROW_PX, -15], [1, 0]);
  const rightGlow = useTransform(x, [15, THROW_PX], [0, 1]);
  const sideOf = (value: boolean) => (options.findIndex((o) => o.value === value) === 0 ? -1 : 1);

  useEffect(() => {
    if (!reveal) return;
    playSfx("playStamp");
    animate(x, 0, { type: "spring", stiffness: 260, damping: 24 });
    const id = window.setTimeout(() => settle({ right: reveal.correct, late: reveal.picked == null }), still ? 0 : 260);
    return () => window.clearTimeout(id);
    // Once per item: the board remounts for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal !== null]);

  const answer = (value: boolean) => {
    if (picked !== null || play.resolved || controller.busy) return false;
    setPicked(value);
    playSfx("playSwipe");
    animate(x, sideOf(value) * 46, { type: "spring", stiffness: 300, damping: 20 });
    void controller.answer({ answer: value });
    return true;
  };
  const drop = (_: unknown, info: PanInfo) => {
    const thrown = Math.abs(info.offset.x) > THROW_PX || Math.abs(info.velocity.x) > 650;
    const side = info.offset.x < 0 ? 0 : 1;
    if (!thrown || !answer(options[side].value)) animate(x, 0, { type: "spring", stiffness: 320, damping: 24 });
  };
  const locked = picked !== null || play.resolved;
  const truth = reveal?.correctAnswer ?? true;
  const text = cn("text-balance font-bold leading-snug [overflow-wrap:anywhere]", item.prompt.length > 100 ? "text-lg" : "text-2xl");

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)_minmax(0,1fr)] lg:items-center lg:gap-8">
      <div className="relative mx-auto min-h-min w-full max-w-[400px] flex-1 [perspective:1200px] max-lg:max-h-[440px] lg:order-2 lg:h-full lg:max-h-[440px] lg:max-w-none">
        {/* The faces lie on top of each other; this copy gives the card the height of its text. */}
        <p aria-hidden data-text={item.prompt} className={cn("invisible min-h-[190px] px-7 py-6 text-center after:content-[attr(data-text)]", text)} />
        {Array.from({ length: Math.min(3, play.itemCount - play.index - 1) }, (_, i) => (
          <span key={i} aria-hidden className={cn("absolute inset-0 rounded-[28px]", i % 2 ? "bg-[var(--cream-shade)]" : "bg-[var(--coral)]")} style={{ transform: `rotate(${i % 2 ? 4.5 + i : -4 - i}deg) scale(0.96)`, zIndex: -i }} />
        ))}
        <motion.div
          className={cn("absolute inset-0 z-10 touch-pan-y", !locked && "cursor-grab active:cursor-grabbing")}
          style={{ x, rotate: tilt }}
          initial={still ? false : { scale: 0.92, y: 18 }}
          animate={reveal && !reveal.correct && !still ? { scale: 1, y: [0, -6, 5, -3, 0] } : { scale: 1, y: 0 }}
          transition={{ duration: 0.4, delay: reveal ? 0.35 : 0 }}
          drag={locked ? false : "x"}
          dragElastic={0.9}
          dragMomentum={false}
          onDragEnd={drop}
        >
          <motion.div className="absolute inset-0 [transform-style:preserve-3d]" initial={false} animate={{ rotateY: reveal ? 180 : 0 }} transition={still ? { duration: 0 } : { duration: 0.42, ease: [0.3, 0.8, 0.3, 1] }}>
            <div className={cn(FACE, "bg-[var(--cream)] px-7 py-6 text-center text-[var(--navy)]")}>
              <motion.span aria-hidden style={{ opacity: leftGlow }} className="absolute right-5 top-5 text-[var(--leaf-ink)]"><PaperCheck className="size-14" /></motion.span>
              <motion.span aria-hidden style={{ opacity: rightGlow }} className="absolute left-5 top-5 text-[var(--coral)]"><PaperCross className="size-14" /></motion.span>
              <p className={text}>{footballText(item.prompt)}</p>
            </div>
            <div className={cn(FACE, "gap-1 [transform:rotateY(180deg)]", truth ? "bg-[var(--cream)] text-[var(--leaf-ink)]" : "bg-[var(--coral)] text-[var(--cream)]")}>
              {reveal && (
                <>
                  {truth ? <PaperCheck className="size-[42%] max-h-40" /> : <PaperCross className="size-[42%] max-h-40" />}
                  <p className="text-3xl font-black text-[var(--navy)]">{truth ? item.trueLabel : item.falseLabel}</p>
                  <span className="h-16" aria-hidden />
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div dir="ltr" className="grid shrink-0 grid-cols-2 gap-3 lg:contents">
        {options.map((option, i) => {
          const chosen = (reveal ? reveal.picked : picked) === option.value;
          return (
            <button
              key={String(option.value)}
              type="button"
              data-testid="daily-tf-option"
              disabled={locked || controller.busy}
              onClick={() => answer(option.value)}
              className={cn(
                "flex h-28 flex-col items-center justify-center gap-1 rounded-[24px] px-2 text-xl font-black text-[var(--navy)] transition-[opacity,scale,filter] duration-200 hover:brightness-105 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 lg:h-52 lg:gap-3 lg:text-2xl",
                option.value ? "bg-[var(--leaf)]" : "bg-[var(--coral)]",
                i === 0 ? "lg:order-1" : "lg:order-3",
                locked && !chosen && "opacity-30",
                chosen && "scale-[1.03]",
              )}
            >
              {option.value ? <PaperCheck className="size-10 lg:size-20" /> : <PaperCross className="size-10 lg:size-20" />}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
