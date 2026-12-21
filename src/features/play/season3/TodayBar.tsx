"use client";

import { Flame } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useDailyResetCountdown } from "@/features/play/playCards";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;

/** Today at a glance: daily streak · dailies done · coins still to earn · time to the reset. */
export function TodayBar({ isGuest, streak, dailyDone, dailyTotal, coinsLeft }: {
  isGuest: boolean;
  /** Null for guests or until it loads. */
  streak: number | null;
  dailyDone: number;
  dailyTotal: number;
  /** Null when no reward is known: the piece is left out. */
  coinsLeft: number | null;
}) {
  const { t } = useLocale();
  const countdown = useDailyResetCountdown();
  const pct = dailyTotal > 0 ? Math.round((dailyDone / dailyTotal) * 100) : 0;
  return (
    <div className="flex items-center gap-3 rounded-[12px] bg-white/[0.05] px-3 py-2.5 md:px-4" data-play-today>
      {streak != null && (
        <div className="flex shrink-0 items-center gap-1.5 border-r border-white/10 pr-3" title={t("playSeason3.streak", { count: streak })}>
          <Flame className={streak > 0 ? "size-5 fill-brand-orange text-brand-orange" : "size-5 text-white/40"} />
          <span className="text-lg leading-none text-white" style={poppins}>{streak}</span>
          <span className="sr-only">{t("playSeason3.streak", { count: streak })}</span>
          <span className="hidden max-w-[4.5rem] font-poppins text-[9px] font-bold uppercase leading-tight tracking-wide text-white/50 md:block" aria-hidden>
            {t("playSeason3.streakLabel")}
          </span>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 font-poppins text-[10px] font-bold uppercase tracking-wide md:text-[11px]">
          <span className="truncate text-white/80">
            {t("playSeason3.dailiesToday")}{" "}
            <span className="text-white tabular-nums">{isGuest ? dailyTotal : `${dailyDone}/${dailyTotal}`}</span>
          </span>
          {coinsLeft != null && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-white/60 tabular-nums">
              <CoinIcon size={11} />{t("playSeason3.coinsLeft", { count: coinsLeft })}
            </span>
          )}
        </div>
        {!isGuest && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-brand-green transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
      <div className="shrink-0 text-right">
        <div className="font-mono text-sm leading-none text-brand-yellow tabular-nums" suppressHydrationWarning>{countdown ?? "--:--:--"}</div>
        <div className="mt-0.5 font-poppins text-[8px] font-bold uppercase tracking-wide text-white/45">{t("playSeason3.newIn")}</div>
      </div>
    </div>
  );
}
