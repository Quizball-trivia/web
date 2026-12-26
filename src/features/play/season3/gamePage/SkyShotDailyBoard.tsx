import { useRewardsState } from "@/features/rewards/useRewards";
import { isStreakState } from "@/features/rewards/rewards.api";
import { openStreakSheet } from "@/features/streaks/streakSheetStore";
import { Check, Flame } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { SkyShotBoard } from "@/features/sky-shot/SkyShotBoard";
import { skyShotBoardScores } from "@/features/sky-shot/skyShot.board";
import { skyShotBoardQuery, skyShotStreakQuery } from "./skyShotBoardQuery";
import { wordDailyCopy } from "@/features/wordgames/copy";
import { useAuthStore } from "@/stores/auth.store";

export function SkyShotDailyBoard() {
  const { locale } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const copy = wordDailyCopy(locale);
  const board = useQuery({
    ...skyShotBoardQuery(userId, locale),
    refetchInterval: 60_000,
  });
  return (
    <div className="mt-6 md:mt-10">
      <SkyShotBoard fullWidth={!!userId} board={board.data ?? null} {...copy.board} {...skyShotBoardScores(locale)} />
      {board.isPending && <p role="status" className="mt-3 text-sm text-white/70">{copy.loading}</p>}
      {board.isError && (
        <button type="button" onClick={() => void board.refetch()} className="mt-3 text-sm font-bold text-brand-yellow">
          {copy.notices.actionError} {copy.retry}
        </button>
      )}
    </div>
  );
}

export function SkyShotStreakSummary() {
  const { locale, t } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({ ...skyShotStreakQuery(userId, locale), staleTime: 0 });
  const streak = useRewardsState()?.streak;
  const interactive = !!streak && isStreakState(streak);
  if (!data) return null;

  return (
    <div data-sky-shot-stats className="mt-3 flex flex-wrap items-center gap-2 font-poppins text-xs font-bold tabular-nums sm:text-sm">
      <button type="button" disabled={!interactive} aria-haspopup={interactive ? "dialog" : undefined}
        onClick={(event) => openStreakSheet("view", event.currentTarget)}
        className="inline-flex items-center gap-1 rounded-full bg-brand-orange px-3 py-1.5 text-black enabled:hover:brightness-110 disabled:cursor-default">
        <Flame aria-hidden className="size-4 fill-current" />
        {t("playSeason3.streak", { count: data.current })}
      </button>
      <span className="rounded-full bg-white/10 px-3 py-1.5 text-white">{t("streak.best", { days: data.best })}</span>
      {data.playedToday && (
        <span className="inline-flex items-center gap-1 text-brand-green-light">
          <Check aria-hidden className="size-4" />{t("playSeason3.dailyDone")}
        </span>
      )}
    </div>
  );
}
