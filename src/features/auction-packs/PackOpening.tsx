"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useLocale } from "@/contexts/LocaleContext";
import { useUserPreferences } from "@/lib/preferences/userPreferences";
import { preloadSfx, type SoundName } from "@/lib/sounds/gameSounds";
import { useGameSounds } from "@/lib/sounds/useGameSounds";
import { CardPositions, FootballerPhoto, RatingChip, VersionTag } from "@/features/auction2/components/Auction2Bits";
import type { Auction2Footballer } from "@/features/auction2/types";
import { PackEmblem, packLook } from "./emblems";
import { PackWrapper, Snowfall, type PackFace } from "./PackWrapper";

export interface OpeningPack {
  slug: string;
  title: string;
  /** The pack's star players, for its wrapper. */
  faces?: readonly PackFace[];
}

export interface PackOpeningProps {
  /** One pack (a single) or every pack of a bundle. Null: closed. */
  packs: readonly OpeningPack[] | null;
  /** Headline cards of the first pack, shown as it opens; empty: the pack opens without cards. */
  cards: readonly Auction2Footballer[];
  onPlay?: () => void;
  onClose: () => void;
}

type Stage = "sealed" | "shake" | "burst" | "cards" | "done";

const AUTO_OPEN_MS = 3600;
const SHAKE_MS = 900;
const BURST_MS = 650;
/** Seconds after the cards appear that card `index` turns over. */
const flipAt = (index: number) => 0.45 + index * 0.3;
const FLIP_SOUNDS: readonly SoundName[] = ["packFlip1", "packFlip2", "packFlip3", "packFlip4", "packFlip5"];
const PACK_SOUNDS: readonly SoundName[] = ["packShake", "packTear", ...FLIP_SOUNDS, "packCascade", "packReveal"];

const rand = (i: number, n: number) => (((Math.sin(i * 91.7 + n * 47.3) * 24634.6345) % 1) + 1) % 1;

/** Snow thrown outward from a point, falling as it slows. */
function SnowBurst({ count, distance, delay = 0, seed = 0 }: { count: number; distance: number; delay?: number; seed?: number }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + rand(i, seed + 1) * 0.6;
        const reach = distance * (0.45 + rand(i, seed + 2) * 0.75);
        const size = 3 + rand(i, seed + 3) * 7;
        const star = rand(i, seed + 4) > 0.62;
        const x = Math.cos(angle) * reach;
        const y = Math.sin(angle) * reach;
        return (
          <motion.span
            key={i}
            className="absolute block text-white"
            style={{ width: star ? size * 1.8 : size, height: star ? size * 1.8 : size, marginLeft: -size / 2, marginTop: -size / 2 }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
            animate={{ x: [0, x, x * 1.08], y: [0, y - 30, y + 90], opacity: [0, 1, 0], scale: [0.4, 1, 0.8], rotate: star ? 160 : 0 }}
            transition={{ duration: 1.5 + rand(i, seed + 5) * 0.7, delay, ease: "easeOut", times: [0, 0.35, 1] }}
          >
            {star ? (
              <svg viewBox="0 0 20 20" className="size-full drop-shadow-[0_0_4px_rgba(255,255,255,0.8)]">
                <path d="M10 0v20M1.3 5l17.4 10M1.3 15 18.7 5M10 3 7.5 1M10 3l2.5-2M10 17l-2.5 2M10 17l2.5 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              </svg>
            ) : (
              <span className="block size-full rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]" />
            )}
          </motion.span>
        );
      })}
    </span>
  );
}

function CardBack({ slug }: { slug: string }) {
  const color = packLook(slug).color;
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl ring-2 ring-white/30 [backface-visibility:hidden]" style={{ background: `linear-gradient(160deg, color-mix(in oklab, ${color} 75%, white), ${color} 55%, color-mix(in oklab, ${color} 55%, black))` }}>
      <PackEmblem slug={slug} className="h-16 w-16 opacity-90 drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)]" />
      <span className="absolute inset-x-0 top-0 h-3 bg-white/85 [clip-path:polygon(0_0,100%_0,100%_60%,88%_100%,74%_55%,58%_95%,42%_50%,26%_90%,12%_45%,0_80%)]" />
    </div>
  );
}

function CardFace({ card, compact }: { card: Auction2Footballer; compact: boolean }) {
  const gold = (card.rating ?? 0) >= 88;
  return (
    <div
      className={`absolute inset-0 flex flex-col items-center overflow-hidden rounded-2xl px-1.5 ${compact ? "gap-1 pb-2 pt-2.5" : "gap-1.5 pb-2.5 pt-3"} [backface-visibility:hidden] [transform:rotateY(180deg)] ${
        gold ? "bg-gradient-to-b from-brand-yellow/30 via-surface-darkest to-surface-darkest ring-2 ring-brand-yellow shadow-[0_0_26px_rgba(255,229,0,0.45)]" : "bg-gradient-to-b from-brand-blue/45 to-surface-darkest ring-2 ring-white/25"
      }`}
    >
      {gold && <span className="pointer-events-none absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.25),transparent_55%)]" />}
      {card.rating !== undefined && (
        <span className="absolute left-1.5 top-1.5"><RatingChip rating={card.rating} size="sm" /></span>
      )}
      <FootballerPhoto footballer={card} size={compact ? 46 : 64} className="mt-2 ring-2 ring-white/20" />
      <b className={`line-clamp-2 min-h-[2.2em] text-center font-black leading-tight text-white ${compact ? "text-[11px]" : "text-[12px]"}`}>{card.name}</b>
      <CardPositions footballer={card} small />
      {card.version && <VersionTag version={card.version} size="sm" />}
    </div>
  );
}

/**
 * After a purchase, on a snowy winter night: the sealed pack floats with snow on its seal, shakes the snow off, its
 * top tears away in a burst of snow and the headline cards rise out and flip, each with a puff of snow. A bundle's
 * stack bursts into a ring of packs, each popping its own snow. Tap anywhere to open; it opens by itself after a while.
 */
export function PackOpening({ packs, cards, onPlay, onClose }: PackOpeningProps) {
  const { t } = useLocale();
  const still = useReducedMotion();
  const { playSfx } = useGameSounds();
  const { soundEnabled } = useUserPreferences();
  const [stage, setStage] = useState<Stage>(still ? "done" : "sealed");
  const timers = useRef<number[]>([]);
  const first = packs?.[0] ?? null;
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog, Boolean(first));
  const bundle = (packs?.length ?? 0) > 1;
  const shown = cards.slice(0, 5);

  const sfx = useCallback((name: Parameters<typeof playSfx>[0]) => { if (soundEnabled) playSfx(name); }, [playSfx, soundEnabled]);
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };

  // A new opening starts sealed (or open, with reduced motion): reset while rendering, not in an effect.
  // Keyed by the packs, not the array: a parent re-render (new titles, a refetch) must not restart it.
  const packsKey = packs ? packs.map((pack) => pack.slug).join(",") : null;
  const [openingOf, setOpeningOf] = useState(packsKey);
  if (packsKey !== openingOf) {
    setOpeningOf(packsKey);
    setStage(still ? "done" : "sealed");
  }
  useEffect(() => () => { timers.current.forEach(window.clearTimeout); timers.current = []; }, [packsKey]);
  useEffect(() => { if (packsKey && soundEnabled) preloadSfx(...PACK_SOUNDS); }, [packsKey, soundEnabled]);

  const open = useCallback(() => {
    if (stage !== "sealed") return;
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setStage("shake");
    sfx("packShake");
    later(SHAKE_MS, () => {
      setStage("burst");
      sfx("packTear");
      if (bundle) later(140, () => sfx("packCascade"));
    });
    later(SHAKE_MS + BURST_MS, () => {
      if (!bundle && shown.length > 0) {
        setStage("cards");
        for (let index = 0; index < shown.length; index++) later((flipAt(index) + 0.18) * 1000, () => sfx(FLIP_SOUNDS[index]));
        later(700 + shown.length * 300, () => { setStage("done"); sfx("packReveal"); });
      } else {
        setStage("done");
        later(bundle ? 450 : 0, () => sfx("packReveal"));
      }
    });
  }, [stage, sfx, bundle, shown.length]);

  useEffect(() => {
    if (!packs || stage !== "sealed" || still) return;
    const id = window.setTimeout(open, AUTO_OPEN_MS);
    return () => window.clearTimeout(id);
  }, [packs, stage, still, open]);

  if (typeof document === "undefined") return null;
  const color = first ? packLook(first.slug).color : "#1645FF";
  const revealed = stage === "cards" || stage === "done";
  const narrow = window.innerWidth < 640;
  const short = window.innerHeight < 620;
  const compact = narrow || short;
  const ringX = narrow ? 125 : 215;
  const ringY = short ? 82 : ringX * 0.8;
  const packWidth = short ? "w-[150px]" : "w-[200px] sm:w-[230px]";

  return createPortal(
    // Reduced motion: the opening shows the cards at once, and no spring moves anything.
    <MotionConfig reducedMotion="user">
    <AnimatePresence>
      {packs && first && (
        <motion.div
          key="pack-opening"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          ref={dialog}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={bundle ? t("auctionPacks.unlockedAll", { count: packs.length }) : t("auctionPacks.unlocked", { pack: first.title })}
          data-pack-opening={stage}
          className="fixed inset-0 z-[100] flex flex-col items-center overflow-y-auto overflow-x-hidden px-4 pb-14 pt-4"
          style={{ background: "radial-gradient(120% 70% at 50% 0%, #1645FF 0%, #0B2390 38%, #06103D 70%, #030817 100%)" }}
          onClick={() => (stage === "sealed" ? open() : undefined)}
        >
          {/* Winter night: falling snow, a frosted edge and a drift along the bottom. */}
          <Snowfall count={70} className="!fixed" />
          <span aria-hidden="true" className="pointer-events-none fixed inset-0 shadow-[inset_0_0_120px_rgba(200,220,255,0.28)]" />
          <svg aria-hidden="true" viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none fixed inset-x-0 bottom-0 h-16 w-full opacity-90">
            <path d="M0 22C40 8 70 26 110 16s70-14 110 0 60 14 100 2 50-8 80 4v18H0z" fill="#e8f0ff" />
            <path d="M0 30c50-10 90 6 140-2s80-10 130 0 80 6 130-4v16H0z" fill="#fff" />
          </svg>

          <motion.div
            aria-hidden="true"
            className="pointer-events-none fixed left-1/2 top-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: `radial-gradient(circle, ${color}aa 0%, ${color}33 36%, transparent 66%)` }}
            animate={{ scale: stage === "burst" ? 1.6 : revealed ? 1.15 : stage === "shake" ? 1.25 : [1, 1.08, 1], opacity: stage === "burst" ? 1 : 0.8 }}
            transition={stage === "sealed" ? { duration: 2.4, repeat: Infinity } : { duration: 0.5 }}
          />
          {/* Light rays behind the pack while it opens. */}
          {!still && (stage === "shake" || stage === "burst" || stage === "cards") && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none fixed left-1/2 top-1/2 -ml-[450px] -mt-[450px] h-[900px] w-[900px] rounded-full [mask-image:radial-gradient(circle,#000_10%,transparent_62%)]"
              style={{ background: "repeating-conic-gradient(from 0deg, rgba(255,255,255,0.16) 0deg 6deg, transparent 6deg 22deg)" }}
              initial={{ opacity: 0, rotate: 0, scale: 0.6 }}
              animate={{ opacity: stage === "cards" ? 0.45 : 1, rotate: 60, scale: 1 }}
              transition={{ opacity: { duration: 0.4 }, scale: { duration: 0.5 }, rotate: { duration: 8, ease: "linear" } }}
            />
          )}
          {!still && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 bg-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: stage === "burst" ? [0, 0.9, 0] : 0 }}
              transition={{ duration: 0.6 }}
            />
          )}

          <div className="relative my-auto flex w-full flex-col items-center">
          <div className={`relative flex w-full max-w-[760px] items-center justify-center ${short ? "min-h-[150px]" : "min-h-[360px]"}`}>
            {/* Single: the sealed pack, shaking its snow off. */}
            {!bundle && (stage === "sealed" || stage === "shake") && (
              <motion.div
                initial={{ scale: 0.5, y: -260, rotate: -8, opacity: 0 }}
                animate={stage === "shake"
                  ? { rotate: [0, -4, 4, -6, 6, -8, 8, -5, 0], x: [0, -3, 3, -5, 5, -6, 6, 0], scale: [1, 1.03, 1.06, 1.1], y: 0, opacity: 1 }
                  : { scale: 1, y: [0, -12, 0], rotate: [0, 1.5, 0, -1.5, 0], opacity: 1 }}
                transition={stage === "shake"
                  ? { duration: SHAKE_MS / 1000, ease: "easeIn" }
                  : { y: { duration: 2.6, repeat: Infinity, ease: "easeInOut" }, rotate: { duration: 5, repeat: Infinity, ease: "easeInOut" }, scale: { type: "spring", stiffness: 160, damping: 14 }, opacity: { duration: 0.3 } }}
                className="relative cursor-pointer"
              >
                <PackWrapper slug={first.slug} size="lg" title={first.title} faces={first.faces} lit snow={stage === "sealed"} className={packWidth} />
                {stage === "shake" && <SnowBurst count={14} distance={110} seed={7} />}
              </motion.div>
            )}
            {/* The tear: the top seal flies off, the body drops away, snow explodes out. */}
            {!bundle && stage === "burst" && (
              <div className={`relative ${packWidth}`}>
                <motion.div
                  className="absolute inset-x-0 top-0 [clip-path:inset(0_0_85%_0)]"
                  initial={{ y: 0, rotate: 0, x: 0, opacity: 1 }}
                  animate={{ y: -240, rotate: -24, x: -60, opacity: 0 }}
                  transition={{ duration: 0.65, ease: "easeOut" }}
                >
                  <PackWrapper slug={first.slug} size="lg" title={first.title} faces={first.faces} snow={false} className="w-full" />
                </motion.div>
                <motion.div
                  className="[clip-path:inset(15%_0_0_0)]"
                  initial={{ y: 0, scale: 1.1, opacity: 1 }}
                  animate={{ y: 60, scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.6, ease: "easeIn", delay: 0.08 }}
                >
                  <PackWrapper slug={first.slug} size="lg" title={first.title} faces={first.faces} snow={false} className="w-full" />
                </motion.div>
                <span className="absolute inset-x-0 top-[14%]"><SnowBurst count={narrow ? 46 : 64} distance={narrow ? 220 : 320} /></span>
              </div>
            )}

            {/* Bundle: a snowy stack that bursts into a ring of packs, each popping its own snow. */}
            {bundle && (
              <div className="relative w-full" style={{ height: ringY * 2 + (short ? 76 : 110) }}>
                {stage === "burst" && <SnowBurst count={narrow ? 50 : 70} distance={narrow ? 230 : 340} />}
                {packs.map((pack, index) => {
                  const n = packs.length;
                  const angle = (index / n) * Math.PI * 2 - Math.PI / 2;
                  const spread = revealed || stage === "burst";
                  // Sealed: the front pack upright in the middle, the rest fanned evenly behind it, outermost at the back.
                  const rank = n - 1 - index;
                  const side = rank === 0 ? 0 : (rank % 2 ? -1 : 1) * Math.ceil(rank / 2);
                  const stackScale = short ? 1.5 : narrow ? 1.7 : 2.2;
                  return (
                    <motion.span
                      key={pack.slug}
                      className="absolute left-1/2 top-1/2 -ml-[32px] -mt-[45px] w-16"
                      initial={{ y: -320, opacity: 0, rotate: side * 8 }}
                      animate={spread
                        ? { x: Math.cos(angle) * ringX, y: Math.sin(angle) * ringY, rotate: 0, opacity: 1, scale: short ? 0.62 : narrow ? 0.72 : 1 }
                        : stage === "shake"
                          ? { x: side * 9, y: 0, scale: stackScale, rotate: [side * 4, side * 4 + 7, side * 4 - 7, side * 4 + 4, side * 4], opacity: 1 }
                          : { x: side * 9, y: [0, -8, 0], scale: stackScale, rotate: side * 4, opacity: 1 }}
                      transition={spread
                        ? { type: "spring", stiffness: 170, damping: 14, delay: index * 0.035 }
                        : stage === "shake"
                          ? { duration: SHAKE_MS / 1000 }
                          : { y: { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: index * 0.05 }, default: { type: "spring", stiffness: 140, damping: 16, delay: index * 0.06 } }}
                    >
                      <PackWrapper slug={pack.slug} size="sm" snow={!spread && index === n - 1} delay={index * 70} className="w-16" />
                      {spread && <SnowBurst count={8} distance={60} delay={0.1 + index * 0.035} seed={index} />}
                    </motion.span>
                  );
                })}
                {revealed && (
                  <motion.span
                    className="absolute left-1/2 top-1/2 -ml-[60px] -mt-[36px] w-[120px] text-center text-[56px] font-black leading-none text-brand-yellow drop-shadow-[0_4px_18px_rgba(255,229,0,0.5)] sm:text-[72px]"
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 220, damping: 12, delay: 0.5 }}
                  >
                    {packs.length}
                  </motion.span>
                )}
              </div>
            )}

            {/* Single: the headline cards rise out of the pack, fan out and flip, each in a puff of snow. */}
            {!bundle && revealed && shown.length > 0 && (
              <div className={`flex w-full flex-wrap items-center justify-center ${compact ? "gap-2" : "gap-3.5"} ${narrow ? "max-w-[340px]" : ""}`}>
                {shown.map((card, index) => {
                  const flipDelay = flipAt(index);
                  return (
                    <motion.div
                      key={card.id}
                      className={`relative [perspective:900px] ${compact ? "h-[150px] w-[100px]" : "h-[196px] w-[128px]"}`}
                      initial={still ? false : { y: 60, x: (2 - index) * (narrow ? 40 : 70), scale: 0.3, opacity: 0, rotate: (index - 2) * 14 }}
                      animate={{ y: 0, x: 0, scale: 1, opacity: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 200, damping: 17, delay: index * 0.08 }}
                    >
                      <motion.div
                        className="relative h-full w-full [transform-style:preserve-3d]"
                        initial={still ? false : { rotateY: 0 }}
                        animate={{ rotateY: 180 }}
                        transition={{ duration: 0.55, delay: flipDelay, ease: "easeOut" }}
                      >
                        <CardBack slug={first.slug} />
                        <CardFace card={card} compact={compact} />
                      </motion.div>
                      {!still && <SnowBurst count={10} distance={80} delay={flipDelay + 0.2} seed={index + 20} />}
                    </motion.div>
                  );
                })}
              </div>
            )}
            {!bundle && stage === "done" && shown.length === 0 && (
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }}>
                <PackWrapper slug={first.slug} size="lg" title={first.title} faces={first.faces} lit className="w-[180px]" />
              </motion.div>
            )}
          </div>

          <div className={`relative flex flex-col items-center text-center ${short ? "mt-3" : "mt-6 min-h-[132px]"}`}>
            {stage === "sealed" && (
              <motion.span className="rounded-full bg-white/10 px-4 py-2 text-sm font-black uppercase tracking-[0.16em] text-white ring-1 ring-white/25" animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.04, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
                {t("auctionPacks.tapToOpen")}
              </motion.span>
            )}
            {stage === "done" && (
              <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={`flex flex-col items-center ${short ? "gap-2.5" : "gap-4"}`}>
                <h2 className={`font-black leading-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.4)] ${short ? "text-[22px]" : "text-[26px] sm:text-[32px]"}`}>
                  {bundle ? t("auctionPacks.unlockedAll", { count: packs.length }) : t("auctionPacks.unlocked", { pack: first.title })}
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {onPlay && !bundle && (
                    <button type="button" onClick={onPlay} data-pack-play="" className="h-12 rounded-2xl bg-brand-yellow px-6 text-base font-black text-black transition-transform active:scale-[0.98]">
                      {t("auctionPacks.playIt")}
                    </button>
                  )}
                  <button type="button" onClick={onClose} data-pack-done="" className={`h-12 rounded-2xl px-6 text-base font-black transition-transform active:scale-[0.98] ${onPlay && !bundle ? "bg-white/15 text-white" : "bg-brand-yellow text-black"}`}>
                    {t("auctionPacks.done")}
                  </button>
                </div>
              </motion.div>
            )}
          </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
