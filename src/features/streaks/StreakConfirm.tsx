"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Snowflake } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { StreakFlame } from "./StreakFlame";
import { useShowingMoment } from "@/stores/moment.store";

/**
 * Confirm a streak purchase: the same label and colour as the button that opened it (yellow Restore, cyan Buy freeze),
 * focus inside while open, Esc / Cancel close and return focus, no motion under reduced motion.
 */
export function StreakConfirm({ open, kind, title, body, action, coins, affordable, pending, onConfirm, onClose }: {
  open: boolean;
  kind: "repair" | "freeze";
  title: string;
  body: string;
  action: string;
  coins: number;
  affordable: boolean;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string) => string;
  const reduced = useReducedMotion() ?? false;
  const confirmRef = useRef<HTMLButtonElement>(null);
  useShowingMoment("moment", open);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    confirmRef.current?.focus({ preventScroll: true });
    return () => opener?.focus?.();
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") { event.stopPropagation(); if (!pending) onClose(); return; }
    if (event.key !== "Tab") return;
    event.stopPropagation();
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled])"));
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[97] flex items-end justify-center bg-black/70 p-4 md:items-center"
          initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduced ? undefined : { opacity: 0 }}
          onClick={() => { if (!pending) onClose(); }}
          data-streak-confirm={kind}
        >
          <motion.section
            role="dialog" aria-modal="true" aria-labelledby="streak-confirm-title"
            className="w-full max-w-sm rounded-[24px] border border-white/20 bg-brand-blue p-5 text-center text-white"
            initial={reduced ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? undefined : { y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onKeyDown}
          >
            <div className="flex justify-center">
              {kind === "repair" ? <StreakFlame mood="lit" size={64} play={false} /> : (
                <span className="grid size-16 place-items-center rounded-[16px] bg-white text-brand-blue" aria-hidden><Snowflake className="size-8" strokeWidth={2.5} /></span>
              )}
            </div>
            <h2 id="streak-confirm-title" className="mt-4 font-poppins text-[20px] font-extrabold uppercase leading-tight">{title}</h2>
            <p className="mt-1.5 font-poppins text-[14px] font-medium leading-snug text-white/85">{body}</p>
            {!affordable && <p className="mt-3 rounded-[12px] bg-black/20 px-3 py-2 font-poppins text-[13px] font-semibold text-white">{tr("streak.notEnoughCoins")}</p>}
            <div className="mt-5 flex flex-col gap-2">
              <button
                ref={confirmRef} type="button" onClick={onConfirm} disabled={pending || !affordable}
                className={cn(
                  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 font-poppins text-sm font-bold uppercase tracking-[0.08em] text-[#0E1B3D] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50",
                  "bg-brand-yellow",
                )}
                data-streak-confirm-buy
              >
                {action}
                <span className="inline-flex items-center gap-1 normal-case"><CoinIcon size={15} />{coins.toLocaleString()}</span>
              </button>
              <button type="button" onClick={onClose} disabled={pending} className="min-h-11 w-full rounded-full font-poppins text-[13px] font-bold uppercase tracking-wide text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
                {tr("streak.cancel")}
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
