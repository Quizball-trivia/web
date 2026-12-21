"use client";

import { type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import afford from "@/features/store/afford.module.css";
export const PURPLE = "#BA02E8";
export const CARD_BG = "#0B1619";
export const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
export const GRID = "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";
export function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={H}>{title}</h3>
      {subtitle && <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={H}>{subtitle}</p>}
    </div>
  );
}

export function PricePill({ price, onBuy, small, coins }: { price: number; onBuy: () => void; small?: boolean; coins?: number | null }) {
  const { t } = useLocale();
  const short = coins != null && coins < price ? price - coins : null;
  return (
    <button type="button" onClick={onBuy} data-coins-short={short ?? undefined}
      aria-label={short ? `${price.toLocaleString()} · ${t("store.moreCoins", { n: short.toLocaleString() })}` : undefined}
      className={cn("flex w-full items-center justify-center gap-1 rounded-[16px] uppercase text-white transition-transform active:translate-y-[2px] sm:gap-2 sm:rounded-[20px]",
        small ? "h-9 text-[12px] sm:h-10 sm:text-[15px]" : "h-9 text-[12px] sm:h-[44px] sm:text-[18px]",
        short && "border-2 text-white/75")}
      style={{ ...H, ...(short ? { borderColor: `${PURPLE}99` } : { backgroundColor: PURPLE }) }}>
      <span className="tabular-nums">{short ? t("store.moreCoins", { n: short.toLocaleString() }) : price.toLocaleString()}</span><CoinIcon size={small ? 18 : 22} />
    </button>
  );
}

export function StoreCard({ title, subtitle, art, price, onBuy, note, ribbon, compact, action, data, corner, cost }: {
  title: string; subtitle: string; art: ReactNode; price: number; onBuy: () => void; note?: ReactNode; ribbon?: string; compact?: boolean; action?: ReactNode; data?: string;
  /** Pinned to the card's top-left corner (the rarity dot). */
  corner?: ReactNode;
  /** The store's buy price while not owned: its art greys out while the balance is short of it (CSS, afford.module). */
  cost?: number | null;
}) {
  const priced = cost != null && cost > 0;
  return (
    <motion.div whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={cn("relative flex h-full flex-col", priced && afford.card)} style={priced ? ({ ["--price" as string]: cost } as CSSProperties) : undefined} data-store-card={data}>
      <div className={cn("relative flex h-full flex-col rounded-[16px] border-[3px] px-2.5 py-3 sm:rounded-[20px] sm:px-5 sm:py-5", compact ? "aspect-[4/5] min-h-[190px] sm:min-h-[220px]" : "aspect-[4/5] min-h-[218px] sm:min-h-[270px]")}
        style={{ backgroundColor: CARD_BG, borderColor: PURPLE }}>
        {corner}
        {ribbon && (
          <span className="absolute -left-[3px] -top-[3px] rounded-br-[12px] rounded-tl-[16px] bg-brand-yellow px-2 py-1 text-[8px] uppercase text-black sm:rounded-tl-[20px] sm:text-[10px]" style={H}>{ribbon}</span>
        )}
        <div className="text-center">
          <div className="line-clamp-2 min-h-[2.3em] break-words text-[11px] uppercase leading-[1.15] text-white sm:text-[16px]" style={H}>{title}</div>
          <div className="mt-1 text-[7px] uppercase leading-snug tracking-[0.04em] text-white/50 sm:mt-1.5 sm:text-[10px]" style={H}>{subtitle}</div>
        </div>
        <div className={cn("relative mb-1.5 flex min-h-0 flex-1 flex-col items-center justify-center gap-1 py-1.5 sm:mb-2 sm:py-2", priced && afford.art)}>{art}{note}</div>
        <div className={cn(priced && afford.price)}>{action ?? <PricePill price={price} onBuy={onBuy} small={compact} />}</div>
      </div>
    </motion.div>
  );
}
