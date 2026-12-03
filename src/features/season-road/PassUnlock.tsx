"use client";

import { useCallback, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { PASS_H, PASS_W, PassArt, PassSeal } from "./art/PassArt";
import { fill, useRoadCopy } from "./copy";
import { useFlairCopy } from "@/features/flair/copy";
import { PASS_ITEMS, passHighlights } from "./pass";
import { usePassCopy } from "./passCopy";
import { RewardFit, rewardName } from "./RoadRewardArt";
import { rewardsAt } from "./road";
import { setPassMoments, usePassMoments } from "./usePass";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 700, letterSpacing: "0", lineHeight: 1 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

/* Timeline of the unlock (seconds): the card arrives, the seal breaks, a light sweep turns it gold, a ring bursts and
   the showpieces fly out of it, then the words. */
const T = { card: 0, shackle: 0.75, split: 0.95, sweep: 1.0, gold: 1.15, ring: 1.3, items: 1.45, words: 1.95, go: 2.25 };

/**
 * The moment the pass is bought: the locked pass card breaks its seal, turns gold, and the season's showpieces fly out
 * of it; then every tile the pass unlocked flips over on the Road (TileFlip). Skippable at any point (button, Esc);
 * with reduced motion it shows the end state at once.
 */
export function PassUnlock() {
  const { unlock } = usePassMoments();
  const reduce = useReducedMotion() ?? false;
  const finish = useCallback(() => setPassMoments({ unlock: null, cascade: Date.now() }), []);
  useEffect(() => {
    if (unlock === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlock, finish]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>{unlock !== null && <UnlockStage key={unlock} reduce={reduce} onDone={finish} />}</AnimatePresence>,
    document.body,
  );
}

function UnlockStage({ reduce, onDone }: { reduce: boolean; onDone: () => void }) {
  const { copy } = usePassCopy();
  const { t } = useLocale();
  const at = (s: number) => (reduce ? 0 : s);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-hidden bg-road-deep/95 px-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.unlocked}
      data-pass-unlock
    >
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(40% 36% at 50% 34%, rgba(255,210,63,0.16), rgba(255,210,63,0) 100%)" }} aria-hidden />
      <button
        type="button"
        onClick={onDone}
        className="absolute right-4 top-4 rounded-full px-3 py-1.5 font-poppins text-[12px] font-semibold uppercase tracking-[0.08em] text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6 sm:top-6"
        data-pass-skip
      >
        {copy.skip}
      </button>

      <div className="relative w-[150px] sm:w-[190px]" style={{ aspectRatio: `${PASS_W} / ${PASS_H}`, perspective: 900 }}>
        <motion.span
          className="absolute left-1/2 top-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-yellow"
          initial={{ scale: 0.3, opacity: 0 }}
          animate={reduce ? { opacity: 0 } : { scale: [0.3, 2.3], opacity: [0.9, 0] }}
          transition={{ delay: at(T.ring), duration: 0.9, ease: "easeOut" }}
          aria-hidden
        />
        <motion.div
          className="relative size-full"
          initial={reduce ? false : { scale: 0.55, rotateY: -35, y: 40, opacity: 0 }}
          animate={{ scale: 1, rotateY: 0, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 140, damping: 16, delay: at(T.card) }}
        >
          <PassArt owned={false} seal={false} className="absolute inset-0 size-full" />
          <motion.div className="absolute inset-0" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: at(T.gold), duration: 0.35 }}>
            <PassArt owned className="size-full drop-shadow-[0_0_28px_rgba(255,210,63,0.45)]" />
          </motion.div>
          {!reduce && (
            <span className="absolute inset-0 overflow-hidden rounded-[10%]" aria-hidden>
              <motion.span
                className="absolute inset-y-[-10%] w-[45%] -skew-x-12 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                initial={{ x: "-160%" }}
                animate={{ x: "320%" }}
                transition={{ delay: T.sweep, duration: 0.7, ease: EASE }}
              />
            </span>
          )}
          {!reduce && (
            <svg viewBox={`0 0 ${PASS_W} ${PASS_H}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
              <motion.g style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }} initial={{ y: 0, opacity: 1 }} animate={{ y: [0, -7, -7], opacity: [1, 1, 0] }} transition={{ delay: T.shackle, duration: 0.45, times: [0, 0.5, 1] }}>
                <PassSeal part="shackle" />
              </motion.g>
              <motion.g style={{ transformBox: "fill-box", transformOrigin: "100% 50%" }} initial={{ x: 0, rotate: 0, opacity: 1 }} animate={{ x: -34, rotate: -28, opacity: 0 }} transition={{ delay: T.split, duration: 0.5, ease: EASE }}>
                <PassSeal part="left" />
              </motion.g>
              <motion.g style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }} initial={{ x: 0, rotate: 0, opacity: 1 }} animate={{ x: 34, rotate: 28, opacity: 0 }} transition={{ delay: T.split, duration: 0.5, ease: EASE }}>
                <PassSeal part="right" />
              </motion.g>
            </svg>
          )}
        </motion.div>
      </div>

      <div className="relative mt-8 flex items-end gap-3 sm:gap-4">
        {passHighlights(3).map(({ level, item }, i) => (
          <motion.div
            key={item.id}
            className="flex w-[84px] flex-col items-center gap-1.5 sm:w-[104px]"
            initial={reduce ? false : { opacity: 0, y: -150, scale: 0.35 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 180, damping: 17, delay: at(T.items + i * 0.12) }}
            data-pass-unlock-item={level}
          >
            <span className="relative size-[76px] rounded-[14px] bg-white/[0.06] ring-1 ring-brand-yellow/40 sm:size-[96px]">
              <RewardFit reward={{ kind: "item", item }} hero={false} className="absolute inset-2" />
            </span>
            <span className="text-center font-poppins text-[10px] font-semibold uppercase tracking-[0.06em] text-white/60">{item.rarity ? t(`store.rarity.${item.rarity}` as MessageKey) : ""}</span>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="relative mt-7 text-center"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: at(T.words), duration: 0.4, ease: EASE }}
      >
        <p className="font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-brand-yellow">{copy.tag}</p>
        <h2 className="mt-3 text-[26px] uppercase text-white sm:text-[34px]" style={HEAD}>{copy.unlocked}</h2>
        <p className="mt-2.5 font-poppins text-[13px] font-medium text-white/60">{fill(copy.rewardsUnlocked, { n: PASS_ITEMS.length })}</p>
      </motion.div>
      <motion.button
        type="button"
        onClick={onDone}
        className="relative mt-7 h-11 rounded-full bg-brand-yellow px-8 font-poppins text-[13px] font-bold uppercase tracking-[0.08em] text-road-ink transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-road-deep"
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: at(T.go), duration: 0.35 }}
        data-pass-go
      >
        {copy.go}
      </motion.button>
    </motion.div>
  );
}

/**
 * A tile turning over when it unlocks: after the pass (a cascade along the row, `delay` by place) or a level reached by
 * playing (`level`, with a gold ring). Keyed by the moment, so a replay plays again; still with reduced motion.
 */
export function TileFlip({ at, delay, kind, children }: { at: number | null; delay: number; kind: "pass" | "level"; children: ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  if (at === null || reduce) return <span className="flex min-h-0 flex-1 flex-col">{children}</span>;
  return (
    <>
      <motion.span
        key={at}
        className="flex min-h-0 flex-1 flex-col"
        style={{ transformOrigin: "50% 50%" }}
        initial={{ rotateY: 90, opacity: 0.2 }}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ delay, duration: 0.5, ease: EASE }}
      >
        {children}
      </motion.span>
      <span key={`sweep-${at}`} className="pointer-events-none absolute inset-0 overflow-hidden rounded-[12px]" aria-hidden>
        <motion.span
          className="absolute inset-y-0 w-[60%] -skew-x-12 bg-gradient-to-r from-transparent via-brand-yellow/45 to-transparent"
          initial={{ x: "-180%" }}
          animate={{ x: "260%" }}
          transition={{ delay: delay + 0.25, duration: 0.65, ease: EASE }}
        />
        {kind === "level" && (
          <motion.span
            className="absolute inset-0 rounded-[12px] ring-2 ring-brand-yellow"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ delay: delay + 0.2, duration: 1.2 }}
          />
        )}
      </span>
    </>
  );
}

/** A reward reached by playing: a small card slides up with the reward, its name and level, then leaves. */
export function LevelUnlockToast() {
  const { levelUp } = usePassMoments();
  const { copy, locale } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const { copy: pass } = usePassCopy();
  const reduce = useReducedMotion() ?? false;
  const level = levelUp ? levelUp.levels[levelUp.levels.length - 1] : null;
  const reward = level ? rewardsAt(level)[0] : undefined;
  useEffect(() => {
    if (!levelUp) return;
    const id = window.setTimeout(() => setPassMoments({ levelUp: null }), 3800);
    return () => window.clearTimeout(id);
  }, [levelUp]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {levelUp && reward && level && (
        <motion.div
          key={levelUp.at}
          className="fixed inset-x-4 bottom-24 z-[85] mx-auto flex max-w-[360px] items-center gap-3 overflow-hidden rounded-[16px] bg-road-night px-3 py-2.5 ring-1 ring-brand-yellow/50 md:bottom-8"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : 20 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          role="status"
          data-level-unlock={level}
        >
          {!reduce && (
            <motion.span
              className="pointer-events-none absolute inset-y-0 w-[40%] -skew-x-12 bg-gradient-to-r from-transparent via-brand-yellow/25 to-transparent"
              initial={{ x: "-150%" }}
              animate={{ x: "350%" }}
              transition={{ delay: 0.35, duration: 0.8, ease: EASE }}
              aria-hidden
            />
          )}
          <span className="relative size-[52px] shrink-0 rounded-[12px] bg-white/[0.06]">
            <motion.span
              className="absolute inset-0 rounded-[12px] ring-2 ring-brand-yellow"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={reduce ? { opacity: 0.6 } : { opacity: [0, 1, 0.5], scale: [0.8, 1.08, 1] }}
              transition={{ delay: 0.15, duration: 0.7 }}
              aria-hidden
            />
            <RewardFit reward={reward} className="absolute inset-1.5" />
          </span>
          <span className="relative min-w-0">
            <span className="block font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-brand-yellow">{pass.itemUnlocked} · {fill(copy.roadLevel, { n: level })}</span>
            <span className="mt-1 block truncate font-poppins text-[15px] font-bold text-white">{rewardName(reward, copy, flair, locale)}</span>
          </span>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

