"use client";

import { BadgeUnlockStrip } from "@/features/flair/unlock/BadgeUnlockStrip";
import { useUnlockFeedEnabled } from "@/features/unlock/useUnlockFeed";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Award, Flame, Snowflake, Target, X } from "lucide-react";
import { StreakFlame } from "@/features/streaks/StreakFlame";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import type { RewardReceipt, RewardsState } from "./rewards.api";
import { nextGoalText } from "./useRewards";
import { useShowingMoment } from "@/stores/moment.store";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

type Row = { key: string; label: string; coins: number; icon: "coin" | "flame" | "award" };

function receiptRows(receipts: RewardReceipt[], tr: (key: string, params?: Record<string, string | number>) => string): Row[] {
  const rows: Row[] = [];
  // Order: the streak day's coins → coins for the result → streak marks → badges.
  const order = (r: RewardReceipt) => (r.kind === "streak" && r.detail.daily ? 0 : r.kind === "first_finish" ? 1 : r.kind === "matchday" ? 2 : r.kind === "streak" ? 3 : r.kind === "streak_30" ? 4 : 5);
  const sorted = [...receipts].sort((a, b) => order(a) - order(b));
  for (const [i, r] of sorted.entries()) {
    if (r.kind === "matchday") {
      // The Matchday calendar no longer pays: a receipt from before that still shows what it paid.
      if (r.coins > 0) rows.push({ key: `m${i}`, label: tr("rewards.receiptMatchday", { step: r.detail.step ?? 1 }), coins: r.coins, icon: "coin" });
    } else if (r.kind === "first_finish") {
      const ranked = r.detail.kind === "ranked_game";
      const daily = r.detail.kind === "daily";
      rows.push({ key: `f${i}`, label: tr(ranked ? "rewards.receiptRanked" : daily ? "rewards.receiptDaily" : "rewards.receiptFirstFinish"), coins: r.detail.base ?? r.coins, icon: "coin" });
      if ((r.detail.bonus ?? 0) > 0) rows.push({ key: `g${i}`, label: tr(daily ? "rewards.receiptPerfect" : "rewards.receiptGood"), coins: r.detail.bonus!, icon: "coin" });
    } else if (r.kind === "streak") {
      // The day's own coins, or a streak length reached (a mark with no coins since the day's pay grows instead).
      if (r.detail.daily) rows.push({ key: `s${i}`, label: tr("rewards.receiptStreakDay", { days: r.detail.days ?? 1 }), coins: r.coins, icon: "flame" });
      else if (r.coins > 0) rows.push({ key: `s${i}`, label: tr("rewards.receiptStreak", { days: r.detail.days ?? 0 }), coins: r.coins, icon: "flame" });
    } else if (r.kind === "streak_30") {
      if (r.coins > 0) rows.push({ key: `e${i}`, label: tr("rewards.receiptStreakEvery", { days: r.detail.days ?? 30 }), coins: r.coins, icon: "flame" });
    } else if (r.kind === "debut") rows.push({ key: `d${i}`, label: tr("rewards.receiptDebut"), coins: 0, icon: "award" });
  }
  return rows;
}

/** Whether a finish has anything to tell on a sheet: a row, or a reason it was not paid. A ranked result, paid by its own result screen, has neither. */
export function sheetHasContent(state: RewardsState, tr: (key: string, params?: Record<string, string | number>) => string): boolean {
  const finish = state.finish;
  if (!finish) return false;
  return receiptRows(finish.receipts, tr).length > 0 || outcomeNote(finish, tr) !== null;
}

function outcomeNote(finish: NonNullable<RewardsState["finish"]>, tr: (key: string) => string): string | null {
  if (finish.outcome === "not_eligible") {
    if (finish.reason === "forfeit") return tr("rewards.outcomeLeft");
    if (finish.reason === "participation") return tr(finish.game === "ranked:draft" ? "rewards.outcomeDraftShort" : "rewards.outcomeTooLittle");
    if (finish.reason === "too_short") return tr("rewards.outcomeTooLittle");
    return tr("rewards.outcomeNotEligible");
  }
  if (finish.reason === "replay") return tr("rewards.outcomeReplay");
  if (finish.reason === "games_cap" || finish.reason === "dailies_cap") return tr("rewards.outcomeGamesCap");
  if (finish.reason === "ranked_limit") return tr("rewards.outcomeRankedLimit");
  return null;
}

/**
 * One reward sheet after a result (PROGRESSION R5): what this finish counted for (coins, streak, badge) and one next
 * goal. Skippable; reduced motion respected.
 */
export function RewardSheet({ state, onClose }: { state: RewardsState; onClose: () => void }) {
  const onTop = useShowingMoment("result");
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const reduced = useReducedMotion() ?? false;
  const closeRef = useRef<HTMLButtonElement>(null);
  const finish = state.finish;
  const rows = finish ? receiptRows(finish.receipts, tr) : [];
  const total = finish?.coins ?? 0;
  const note = finish ? outcomeNote(finish, tr) : null;
  const goal = nextGoalText(t as never, state.nextGoal);
  // The server's unlock feed, when on, announces new badges itself (never both).
  const unlockFeed = useUnlockFeedEnabled();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  // Escape closes this sheet only, and only while it is the top layer (focus may stay here under another); Tab stays
  // inside it.
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!onTop()) return;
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
    <div className="fixed inset-0 z-[90] flex items-end justify-center md:items-center" role="presentation" data-reward-sheet>
      <motion.button
        type="button"
        aria-label={tr("rewards.close")}
        tabIndex={-1}
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-sheet-title"
        onKeyDown={onKeyDown}
        className="relative w-full max-w-md rounded-t-3xl border border-white/10 bg-surface-play-card px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 text-white shadow-2xl md:rounded-3xl md:pb-5"
        initial={reduced ? false : { y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-poppins text-[11px] font-bold uppercase tracking-[0.16em] text-brand-yellow">{tr("rewards.sheetTitle")}</p>
            <h2 id="reward-sheet-title" className="mt-1 text-2xl uppercase leading-tight" style={poppins}>
              {tr("rewards.today.title")}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="-mr-1 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label={tr("rewards.close")}>
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {rows.length > 0 && (
          <ul className="mt-4 divide-y divide-white/[0.06] rounded-2xl bg-white/[0.04]" data-reward-rows>
            {rows.map((row, i) => (
              <motion.li
                key={row.key}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                initial={reduced ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: reduced ? 0 : 0.08 * i, duration: 0.2 }}
              >
                <span className="flex min-w-0 items-center gap-2 text-sm text-white/85">
                  {row.icon === "flame" ? <Flame className="size-4 shrink-0 fill-brand-orange text-brand-orange" aria-hidden />
                    : row.icon === "award" ? <Award className="size-4 shrink-0 text-brand-yellow" aria-hidden />
                    : <CoinIcon size={16} />}
                  <span className="truncate">{row.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 font-poppins text-sm font-bold tabular-nums">
                  {row.coins > 0 && <span className="text-brand-yellow">+{row.coins}</span>}
                </span>
              </motion.li>
            ))}
          </ul>
        )}

        {note && <p className="mt-3 rounded-xl bg-white/[0.05] px-3 py-2 text-[13px] text-white/70" data-reward-note={finish?.reason ?? finish?.outcome}>{note}</p>}

        {unlockFeed === false && <BadgeUnlockStrip className="mt-3" />}

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-white/85" data-reward-streak={state.streak.days}>
            <StreakFlame mood={state.streak.countedToday ? "lit" : state.streak.days > 0 ? "dim" : "out"} size={22} play={false} />
            <span className="min-w-0">
              <span className="block">{tr("rewards.streak", { count: state.streak.days })}</span>
              <span className={cn("block text-[11px] font-bold uppercase tracking-wide", state.streak.countedToday ? "text-brand-green-light" : "text-white/45")}>
                {tr(state.streak.countedToday ? "streak.skyDone" : "streak.skyNeed")}
              </span>
            </span>
            {state.streak.freezes > 0 && (
              <span className="inline-flex items-center gap-0.5 font-poppins text-[12px] font-bold text-brand-cyan tabular-nums" title={tr("rewards.freezes", { count: state.streak.freezes, max: state.streak.freezesMax })}>
                <Snowflake className="size-3.5" aria-hidden />{state.streak.freezes}
              </span>
            )}
          </span>
          {total > 0 && (
            <span className="flex items-center gap-1.5 font-poppins text-xl font-bold tabular-nums text-brand-yellow" data-reward-total={total}>
              <CoinIcon size={20} />+{total}
            </span>
          )}
        </div>

        {goal && (
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-brand-yellow/25 bg-brand-yellow/[0.07] px-3 py-2.5 text-[13px] leading-snug text-white" data-next-goal={state.nextGoal.kind}>
            <Target className="mt-0.5 size-4 shrink-0 text-brand-yellow" aria-hidden />
            <span><span className="sr-only">{tr("rewards.nextGoal")}: </span>{goal}</span>
          </p>
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-full bg-brand-green py-3 font-poppins text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          {tr("rewards.continue")}
        </button>
      </motion.section>
    </div>
  );
}
