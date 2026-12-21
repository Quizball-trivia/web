"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { StreakState } from "@/features/rewards/rewards.api";
import { useRewardsViewer } from "@/features/rewards/useRewards";
import { StreakPanel } from "./StreakPanel";
import { closeStreakSheet, useStreakSheet, type StreakSheetMode } from "./streakSheetStore";
import { useShowingMoment } from "@/stores/moment.store";

/**
 * The one "Your streak" sheet a page has; opened from anywhere with `openStreakSheet()`. A sheet opened by another
 * account than the one now signed in is closed, never shown over this account's streak.
 */
export function StreakSheetHost({ streak, coins, demo = false }: { streak: StreakState; coins: number | null; demo?: boolean }) {
  const opened = useStreakSheet();
  const viewer = useRewardsViewer();
  const sheet = opened && opened.owner === viewer ? opened : null;
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {sheet && <StreakSheet demo={demo} key={sheet.id} streak={streak} coins={coins} mode={sheet.mode} returnTo={sheet.returnTo} onClose={closeStreakSheet} />}
    </AnimatePresence>,
    document.body,
  );
}

/** Bottom sheet on phones, a centred dialog from 640px. Esc / X / the backdrop close; focus stays inside while open. */
function StreakSheet({ streak, coins, mode, returnTo, onClose, demo }: {
  demo: boolean;
  streak: StreakState;
  coins: number | null;
  mode: StreakSheetMode;
  returnTo: HTMLElement | null;
  onClose: () => void;
}) {
  useShowingMoment("moment");
  const { t } = useLocale();
  const tr = t as unknown as (key: string) => string;
  const reduced = useReducedMotion() ?? false;
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    return () => { if (returnTo?.isConnected) returnTo.focus({ preventScroll: true }); };
  }, [returnTo]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
    if (event.key !== "Tab") return;
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled])"));
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  return (
    <motion.div
      className="fixed inset-0 z-[96] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduced ? undefined : { opacity: 0 }}
      transition={{ duration: 0.18 }}
      // The purchase confirm is portalled from inside this tree, so its clicks bubble here: only a click on this backdrop closes.
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      data-streak-sheet={mode}
    >
      <motion.section
        role="dialog" aria-modal="true" aria-labelledby="streak-sheet-title"
        className="max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[24px] border border-b-0 border-white/20 bg-brand-blue px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 text-white sm:max-w-md sm:rounded-[24px] sm:border-b sm:px-5 sm:pb-5"
        initial={reduced ? false : { y: 48, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? undefined : { y: 48, opacity: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onKeyDown={onKeyDown}
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden />
        <header className="mb-3 flex items-center justify-between gap-3">
          <h2 id="streak-sheet-title" className="font-poppins text-[18px] font-extrabold uppercase leading-none">{tr("streak.skyTitle")}</h2>
          <button
            ref={closeRef} type="button" onClick={onClose} aria-label={tr("common.close")}
            className="grid size-9 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            data-streak-sheet-close
          >
            <X className="size-4" strokeWidth={2.5} aria-hidden />
          </button>
        </header>
        <StreakPanel demo={demo} streak={streak} coins={coins} openFreeze={mode === "freeze"} />
      </motion.section>
    </motion.div>
  );
}
