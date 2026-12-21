"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { ChestArt, H, LineIcon, RarityChip, TIER_COLOR, useLineText } from "./ChestContents";
import type { ChestLine, ChestTier } from "./realMoney";

function Overlay({ children, data }: { children: React.ReactNode; data: string }) {
  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto bg-game-stadium-tunnel/95 px-4 py-8 backdrop-blur" data-real-money-reveal={data}>
      {children}
    </motion.div>,
    document.body,
  );
}

function CollectButton({ onClose, delay }: { onClose: () => void; delay: number }) {
  const { t } = useLocale();
  return (
    <motion.button type="button" onClick={onClose} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="flex h-12 items-center gap-2 rounded-[14px] bg-brand-yellow px-8 text-[15px] uppercase text-black" style={H} data-reveal-collect>
      <Check className="size-5" strokeWidth={3} />{t("store.rm.collect")}
    </motion.button>
  );
}

/** Counts up from 0 to `to` over `ms` (eased), or shows it at once with reduced motion. */
function useRollUp(to: number, ms: number, start: boolean): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start || reduce) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / ms);
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, start, reduce]);
  return reduce ? to : value;
}

/** A paid coin pack: the coins counting up. */
export function CoinRollUp({ coins, onClose }: { coins: number; onClose: () => void }) {
  const { t } = useLocale();
  const shown = useRollUp(coins, 1400, true);
  return (
    <Overlay data="coins">
      <motion.div className="pointer-events-none absolute size-[560px] rounded-full" style={{ background: "radial-gradient(circle, #FFE50040, transparent 65%)" }}
        animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 2.4, repeat: Infinity }} aria-hidden />
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }}>
        <CoinIcon size={112} />
      </motion.div>
      <div className="relative mt-6 flex items-baseline gap-2 text-white" style={H}>
        <span className="text-[44px] tabular-nums sm:text-[64px]" data-rollup-value={shown}>+{shown.toLocaleString()}</span>
      </div>
      <div className="relative mt-3 flex flex-col items-center gap-1 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={H}>
        <span>{t("store.rm.coins", { count: coins.toLocaleString() })}</span>
      </div>
      <div className="relative mt-8"><CollectButton onClose={onClose} delay={1.4} /></div>
    </Overlay>
  );
}

export interface RevealEntry {
  line: ChestLine;
  /** Owned already: paid as these coins instead. */
  convertedTo?: number;
}

/** A paid bundle: it floats, shakes when tapped, the lid flies open with a flash, and its fixed contents flip out. */
export function ChestOpening({ tier, name, entries, onClose }: { tier: ChestTier; name: string; entries: RevealEntry[]; onClose: () => void }) {
  const { t } = useLocale();
  const text = useLineText();
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<"sealed" | "opening" | "open">("sealed");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const { main, deep } = TIER_COLOR[tier];

  const open = () => {
    if (stage !== "sealed") return;
    setStage("opening");
    timers.current.push(window.setTimeout(() => setStage("open"), reduce ? 0 : 900));
  };

  return (
    <Overlay data={`chest-${stage}`}>
      <motion.div className="pointer-events-none absolute size-[620px] rounded-full" style={{ background: `radial-gradient(circle, ${main}50, transparent 65%)` }}
        animate={{ scale: stage === "open" ? 1.35 : [1, 1.08, 1] }} transition={stage === "open" ? { duration: 0.6 } : { duration: 2.4, repeat: Infinity }} aria-hidden />

      {stage !== "open" && (
        <button type="button" onClick={open} className="relative flex flex-col items-center gap-5 outline-none" aria-label={t("store.rm.tapToOpen")} data-chest-seal>
          <motion.div className="w-[200px] md:w-[240px]"
            animate={stage === "sealed" ? (reduce ? {} : { y: [0, -10, 0], rotate: [-1.5, 1.5, -1.5] }) : { x: [0, -10, 10, -12, 12, -8, 8, 0], rotate: [0, -3, 3, -4, 4, 0], scale: [1, 1.05, 1.08] }}
            transition={stage === "sealed" ? { duration: 2.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.85 }}>
            <ChestArt tier={tier} className="w-full" />
          </motion.div>
          <span className="text-[13px] uppercase tracking-[0.2em] text-white/70" style={H}>{stage === "sealed" ? t("store.rm.tapToOpen") : t("store.rm.opening")}</span>
        </button>
      )}

      <AnimatePresence>
        {stage === "open" && (
          <>
            <motion.div key="flash" className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} aria-hidden />
            <motion.div key="chest" className="pointer-events-none absolute w-[200px] md:w-[240px]" initial={{ y: 0, opacity: 1 }} animate={{ y: 260, opacity: 0 }} transition={{ duration: 0.7, ease: "easeIn" }} aria-hidden>
              <ChestArt tier={tier} lidOpen={1} className="w-full" />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {stage === "open" && (
        <div className="relative flex w-full max-w-4xl flex-col items-center gap-6">
          <motion.h2 initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-center text-[24px] uppercase text-white md:text-[32px]" style={H}>
            {name}
          </motion.h2>
          <div className="flex flex-wrap justify-center gap-3 md:gap-4" style={{ perspective: 900 }}>
            {entries.map(({ line, convertedTo }, i) => {
              const { name: itemName, kind } = text(line);
              const rarity = line.kind !== "coins" ? line.rarity : null;
              return (
                <motion.div key={"slug" in line ? line.slug : "coins"} className="relative h-[168px] w-[118px] md:h-[196px] md:w-[140px]" style={{ transformStyle: "preserve-3d" }}
                  initial={reduce ? { opacity: 0 } : { rotateY: 180, y: 160, scale: 0.4, opacity: 0 }} animate={{ rotateY: 0, y: 0, scale: 1, opacity: 1 }}
                  transition={{ delay: 0.45 + i * 0.25, duration: 0.75, type: "spring", stiffness: 120, damping: 14 }} data-reveal-item={"slug" in line ? line.slug : "coins"}>
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[16px] p-2 ring-2"
                    style={{ backfaceVisibility: "hidden", background: `linear-gradient(160deg, ${main}33, #0b1020 75%)`, ["--tw-ring-color" as string]: convertedTo !== undefined ? "#FFE500" : main }}>
                    <LineIcon line={line} size={64} />
                    <span className="line-clamp-2 text-center text-[11px] uppercase leading-tight text-white md:text-[12px]" style={H}>{itemName}</span>
                    {convertedTo !== undefined ? (
                      <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-[10px] uppercase text-black" style={H}>{t("store.rm.owned", { count: convertedTo.toLocaleString() })}</span>
                    ) : rarity ? <RarityChip rarity={rarity} /> : kind ? <span className="text-[10px] uppercase text-white/55" style={H}>{kind}</span> : null}
                  </div>
                  <div className="absolute inset-0 rounded-[16px] ring-1 ring-white/20" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", background: `linear-gradient(155deg, ${main}, ${deep})` }} />
                </motion.div>
              );
            })}
          </div>
          <CollectButton onClose={onClose} delay={0.7 + entries.length * 0.25} />
        </div>
      )}
    </Overlay>
  );
}
