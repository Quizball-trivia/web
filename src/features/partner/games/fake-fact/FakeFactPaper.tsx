"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DfArtwork, DfPortrait } from "@/features/dato-falso/DatoFalsoCard";
import type { DatoFalsoCopy } from "@/features/dato-falso/datoFalso.copy";
import type { DfCard } from "@/features/dato-falso/datoFalso.view";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { Rays } from "../../game-kit/play/PlayFrame";
import { PaperCheck } from "../../game-kit/play/shapes";

const TURN_MS = 115;

/** The player's file: their photo, the claim, and five paper facts. The true ones are ticked off one by one, the fake is stamped last. */
export function FakeFactPaper({ card, copy, selected, reveal, pick, disabled, onSelect, onTold }: {
  card: DfCard;
  copy: DatoFalsoCopy;
  selected: string | null;
  reveal: { fake: string } | null;
  pick: string | null;
  disabled: boolean;
  onSelect: (option: string) => void;
  /** Called once every fact has been turned up. */
  onTold: () => void;
}) {
  const still = useReducedMotion() ?? false;
  const order = useMemo(() => (reveal ? [...card.options.map((o) => o.id).filter((id) => id !== reveal.fake), reveal.fake] : []), [card.options, reveal]);
  // A play opened again on its verdict shows it at once.
  const [told] = useState(reveal !== null);
  const [turned, setTurned] = useState(told ? card.options.length : 0);

  useEffect(() => {
    if (!reveal || turned >= order.length) return;
    const step = still ? 0 : TURN_MS;
    const timers = order.map((id, i) => window.setTimeout(() => {
      setTurned(i + 1);
      if (still) return;
      if (id === reveal.fake) playSfx("playStamp");
      else playSfx("playPin", { rate: 1 + i * 0.07 });
    }, (i + 1) * step));
    timers.push(window.setTimeout(onTold, order.length * step + 170));
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal !== null]);

  const [before, key, after] = copy.claims[card.category];
  return (
    <>
      <motion.div initial={still ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} className="flex shrink-0 items-center gap-4 lg:justify-center lg:gap-5">
        <motion.span initial={still ? false : { rotate: -14, scale: 0.7 }} animate={{ rotate: -4, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 15 }} className="shrink-0 rounded-[18px] bg-[var(--cream)] p-1.5">
          <DfPortrait key={card.subject.portrait ?? ""} src={card.subject.portrait} className="size-[72px] rounded-[13px] bg-[var(--sky)] text-[var(--navy)]/60 max-[359px]:size-14 lg:size-[84px]" />
        </motion.span>
        <div className="min-w-0">
          <p className="text-2xl font-black leading-tight text-[var(--cream)] max-[359px]:text-xl lg:text-3xl">{card.subject.name}</p>
          <p className="mt-1 text-balance text-[17px] font-bold leading-tight text-white max-[359px]:text-[15px]">
            {before} <span className="text-[var(--sun)]">{key}</span> {after}
          </p>
        </div>
      </motion.div>
      <ul className="my-4 grid shrink-0 auto-rows-fr gap-2 max-lg:max-h-[430px] max-lg:flex-1 max-[359px]:my-3 max-[359px]:gap-1.5 lg:grid-cols-5 lg:gap-3">
        {card.options.map((option, i) => {
          const open = reveal !== null && order.indexOf(option.id) < turned;
          const fake = open && reveal.fake === option.id;
          const mark = !open ? null : fake ? "fake" : "true";
          const mine = reveal ? pick === option.id : selected === option.id;
          return (
            <li key={option.id} className="min-h-[44px] max-[359px]:min-h-[38px]">
              <motion.button
                type="button"
                data-df-option={option.id}
                data-df-state={mark ?? "open"}
                aria-pressed={mine}
                disabled={disabled || reveal !== null}
                onClick={() => {
                  playSfx("playPop", { rate: 1 + i * 0.05 });
                  onSelect(option.id);
                }}
                initial={still ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0, rotate: fake ? -1.5 : mine && !mark ? 1 : 0, scale: mark && !still ? [1, 1.04, 1] : 1 }}
                transition={{ duration: 0.24, delay: reveal || mine ? 0 : 0.08 + i * 0.045 }}
                className={cn(
                  "relative flex size-full items-center gap-3 rounded-[18px] px-3 py-1 text-left font-extrabold leading-tight text-[var(--navy)] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 lg:min-h-[168px] lg:flex-col lg:justify-center lg:gap-3 lg:px-2 lg:py-3 lg:text-center",
                  mark === "true" ? "bg-[var(--leaf)]" : mark === "fake" ? "bg-[var(--coral)]" : mine ? "bg-[var(--sun)]" : "bg-[var(--cream)] enabled:hover:bg-white",
                )}
              >
                <span className={cn("flex h-full max-h-11 w-12 shrink-0 items-center justify-center rounded-xl lg:h-20 lg:max-h-none lg:w-24", option.art.kind === "shirt" && "bg-[var(--navy)] p-1")}>
                  <DfArtwork art={option.art} className={cn("max-h-full max-w-full", option.art.kind === "text" && "text-[var(--navy)]", option.art.kind === "flag" ? "w-10 lg:w-20" : "size-full")} />
                </span>
                <span className={cn("min-w-0 flex-1 text-[17px] [overflow-wrap:anywhere] max-[359px]:text-[15px] lg:flex-none lg:text-base", fake && "line-through decoration-[3px]")}>{option.label}</span>
                {fake && mine && !told && <Rays show color="var(--sun)" />}
                {mark === "true" && <PaperCheck className="size-6 shrink-0 lg:absolute lg:right-2.5 lg:top-2.5" />}
                {fake && (
                  <motion.span initial={still ? false : { scale: 2.4, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ type: "spring", stiffness: 420, damping: 17 }} className="shrink-0 rounded-lg bg-[var(--navy)] px-2.5 py-1 text-sm font-black uppercase text-[var(--coral)] lg:absolute lg:left-1/2 lg:top-[34%] lg:-translate-x-1/2 lg:text-lg">
                    {copy.fakeStamp}
                  </motion.span>
                )}
                {mine && mark === "true" && <span className="absolute -top-1.5 left-2 rounded-full border-[3px] border-[var(--navy)] bg-[var(--cream)] px-2 py-0.5 text-[11px] font-black lg:left-1/2 lg:-translate-x-1/2 lg:whitespace-nowrap">{copy.yourPick}</span>}
              </motion.button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
