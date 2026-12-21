"use client";

import type { CSSProperties } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { CoinIcon } from "./CoinIcon";

/** Our flat tick (store item states use our own icons, not an icon library's). */
export function TickIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cn("size-4", className)} aria-hidden>
      <path d="M3 8.5 6.4 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The coin price button of a store card. Short of the price (`coins` known and below it), it says how many more coins
 * it takes instead, outlined; tapping still opens the confirm, which shows the price.
 */
export function BuyButton({ price, coins, onClick, disabled, label, style, className, ...data }: {
  price: number;
  coins: number | null | undefined;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  style?: CSSProperties;
  className?: string;
} & Record<`data-${string}`, string>) {
  const { t, locale } = useLocale();
  const short = coins != null && coins < price ? price - coins : null;
  const n = (v: number) => v.toLocaleString(locale);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[12px] text-[14px] uppercase text-white disabled:opacity-50",
        short && "border-2 border-white/20 text-white/75",
        className,
      )}
      style={short ? { ...style, background: "transparent", boxShadow: "none" } : style}
      aria-label={short ? `${label} · ${n(price)} · ${t("store.moreCoins", { n: n(short) })}` : `${label} · ${n(price)}`}
      data-coins-short={short ?? undefined}
      {...data}
    >
      {short ? t("store.moreCoins", { n: n(short) }) : n(price)} <CoinIcon size={18} />
    </button>
  );
}
