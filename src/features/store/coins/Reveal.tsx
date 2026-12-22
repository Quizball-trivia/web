"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { playSfx, preloadSfx } from "@/lib/sounds/gameSounds";
import { H } from "./ChestContents";
import type { ChestLine } from "./realMoney";

function Overlay({ children, data, label }: { children: React.ReactNode; data: string; label: string }) {
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog);
  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={label} ref={dialog} tabIndex={-1}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-x-hidden overflow-y-auto px-4 py-8" style={{ backgroundColor: "#0A1226" }} data-real-money-reveal={data}>
      {children}
    </motion.div>,
    document.body,
  );
}

export function CollectButton({ onClose, delay }: { onClose: () => void; delay: number }) {
  const { t } = useLocale();
  return (
    <motion.button type="button" autoFocus onClick={onClose} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="flex h-12 items-center gap-2 rounded-[14px] bg-brand-yellow px-8 text-[15px] uppercase text-black" style={H} data-reveal-collect>
      <Check className="size-5" strokeWidth={3} />{t("store.rm.collect")}
    </motion.button>
  );
}

/** When the first raining coin lands, and how long until the last one has (ms). */
export const COINS_LAND = { from: 600, for: 1000 } as const;

/** Counts up from 0 to `to` while the coins land, or shows it at once with reduced motion. */
export function useRollUp(to: number, start: boolean, land: { from: number; for: number } = COINS_LAND): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start || reduce) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, Math.max(0, performance.now() - t0 - land.from) / land.for);
      setValue(Math.round(to * (1 - (1 - p) ** 1.5)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, start, reduce, land]);
  return reduce ? to : value;
}

/** Flat paper bits thrown out once from the middle of the box. */
export function Shards({ color, delay = 0 }: { color: string; delay?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: 30 }, (_, i) => {
        const angle = (i / 30) * Math.PI * 2 + (i % 3) * 0.2;
        const far = 170 + ((i * 47) % 170);
        return (
          <motion.span key={i} className="absolute block h-3 rounded-[2px]" style={{ width: 7 + (i % 3) * 3, backgroundColor: i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#FFE500" : color }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 0 }} animate={{ x: Math.cos(angle) * far, y: [0, Math.sin(angle) * far * 0.8 - 40, Math.sin(angle) * far * 0.8 + 130], rotate: ((i * 97) % 720) - 360, opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.5, delay, ease: "easeOut" }} />
        );
      })}
    </div>
  );
}

/** Where the coins come to rest, bottom row first: [x, y] in coin widths from the pile's bottom middle. */
const PILE: ReadonlyArray<readonly [number, number]> = [7, 6, 5, 4, 2].flatMap((n, row) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 0.82, row * 0.5] as const));

/** Coins raining into a pile. Fills its box. */
export function CoinRain({ still = false }: { still?: boolean }) {
  return (
    <div className="relative size-full origin-bottom max-[420px]:scale-[0.82]" aria-hidden data-coin-rain>
      {PILE.map(([x, y], i) => (
        <motion.span key={i} className="absolute bottom-[20%] left-1/2 -ml-[29px] block" style={{ x: x * 58 }}
          initial={still ? false : { y: "-75dvh", rotate: (i % 2 ? 1 : -1) * 200 }} animate={{ y: [null, -y * 58, -y * 58 - 16, -y * 58], rotate: 0 }}
          transition={still ? { duration: 0 } : { duration: 0.75, delay: 0.1 + i * 0.035, times: [0, 0.68, 0.83, 1], ease: ["easeIn", "easeOut", "easeIn"] }}>
          <CoinIcon size={58} />
        </motion.span>
      ))}
    </div>
  );
}

/** A paid coin pack: the coins rain into a pile while the amount counts up. */
export function CoinRollUp({ coins, onClose }: { coins: number; onClose: () => void }) {
  const { t, locale } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const shown = useRollUp(coins, true);
  useEffect(() => {
    preloadSfx("openingCoins");
    const timer = window.setTimeout(() => playSfx("openingCoins"), COINS_LAND.from);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <Overlay data="coins" label={t("store.rm.coins", { count: coins.toLocaleString() })}>
      <div className="relative h-[min(46dvh,400px)] w-full max-w-[520px]"><CoinRain still={reduce} /></div>
      <div className="text-[52px] font-extrabold leading-none tabular-nums text-white sm:text-[72px]" style={{ fontFamily: H.fontFamily }} data-rollup-value={shown} aria-hidden>+{shown.toLocaleString(locale)}</div>
      <div className="mt-9"><CollectButton onClose={onClose} delay={reduce ? 0 : 1.6} /></div>
    </Overlay>
  );
}

export interface RevealEntry {
  line: ChestLine;
  /** Owned already: paid as these coins instead. */
  convertedTo?: number;
}
