"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Check, Flame } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { RankEmblem } from "@/components/shared/RankEmblem";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { useTierLabel } from "@/hooks/useTierLabel";
import { isStreakState } from "@/features/rewards/rewards.api";
import { useRewardsState } from "@/features/rewards/useRewards";
import { openStreakSheet } from "@/features/streaks/streakSheetStore";
import { wordDailyCopy } from "@/features/wordgames/copy";
import type { WordBoard, WordBoardRow } from "@/features/wordgames/daily/wordDaily.api";
import { profileHandle } from "@/lib/hooks/useProfileNavigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { useIsMobile } from "@/hooks/useMobile";
import { SkyShotBoard } from "@/features/sky-shot/SkyShotBoard";
import { skyShotStreakQuery } from "./skyShotBoardQuery";
import type { DailyBoardSpec } from "./dailyBoards";
import { releaseDay } from "@/features/wordgames/daily/wordDaily.logic";
import { useGameSeasonBoard } from "./seasonBoard";

const DAYS = 7;
const TOP = 5;

/**
 * The streak as one card: the count, what today does for it, and the last seven days (a streak of n means the last
 * n days in a row, ending today once played or yesterday before that). Opens the streak sheet when there is one.
 */
export function SkyShotStreakCard() {
  const { locale, t } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const { data } = useQuery({ ...skyShotStreakQuery(userId, locale), staleTime: 0 });
  const streak = useRewardsState()?.streak;
  const interactive = !!streak && isStreakState(streak);
  if (!data) return null;

  const { current, playedToday } = data;
  const line = playedToday
    ? t("playSeason3.gamePage.skyShot.streakSafe", { next: current + 1 })
    : current > 0
      ? t("playSeason3.gamePage.skyShot.streakKeep", { next: current + 1 })
      : t("playSeason3.gamePage.skyShot.streakStart");
  // Slot 6 is today; the streak fills back from today (played) or from yesterday (not yet).
  const end = playedToday ? DAYS - 1 : DAYS - 2;
  const filled = (slot: number) => slot <= end && slot > end - current;

  return (
    <button type="button" disabled={!interactive} aria-haspopup={interactive ? "dialog" : undefined}
      onClick={(event) => openStreakSheet("view", event.currentTarget)}
      className="block w-full rounded-[20px] bg-brand-orange p-4 text-left text-black transition-[filter] enabled:hover:brightness-105 disabled:cursor-default"
      data-sky-shot-streak-card>
      <span className="flex items-center gap-3">
        <Flame aria-hidden className="size-9 shrink-0 fill-current" />
        <span className="min-w-0">
          <span className="block font-fun text-[26px] font-black leading-none">{t("playSeason3.streak", { count: current })}</span>
          <span className="mt-1 block font-poppins text-[14px] font-semibold leading-tight">{line}</span>
        </span>
      </span>
      <span className="mt-3.5 grid grid-cols-7 gap-2" aria-hidden>
        {Array.from({ length: DAYS }, (_, slot) => (
          <span key={slot} className={cn("grid aspect-square place-items-center rounded-full",
            filled(slot) ? "bg-black text-brand-orange" : slot === DAYS - 1 ? "border-2 border-dashed border-black/70" : "bg-black/15")}>
            {filled(slot) && <Check className="size-[45%]" strokeWidth={3.5} />}
          </span>
        ))}
      </span>
    </button>
  );
}

/** Dev only (`?board=empty|top|near|far` on the page): an invented board, to see the table without real players. */
function sampleBoard(kind: string | null, me: { id: string; name: string } | null): WordBoard | null {
  if (process.env.NODE_ENV === "production" || !kind) return null;
  const NAMES = ["Lumo Vex", "Tarik_7", "Zorvik", "Pelo Brava", "Kaito Rush", "Mirela.9", "Dusko", "Feliz Arco", "Nandor", "Ollie Kip"];
  const TIERS = ["GOAT", "Legend", "World-Class", "Captain", "Key Player", "Starting11", "Rotation", "Bench", "Reserve", "Academy"];
  const row = (rank: number, userId: string, username: string, score: number): WordBoardRow =>
    ({ rank, userId, username, avatarUrl: null, avatarCustomization: null, country: ["GE", "BR", "ES", "TR", "FR"][rank % 5]!, tier: TIERS[Math.min(9, Math.floor(rank / 300))]!, score });
  const top = kind === "empty" ? [] : NAMES.map((name, i) => row(i + 1, `sample-${i + 1}`, name, 668 - i * 14 - (i % 3) * 3));
  const at = kind === "top" ? 3 : kind === "near" ? 8 : kind === "far" ? 2847 : null;
  const mine = me && at !== null ? row(at, me.id, me.name, at <= 10 ? top[at - 1]!.score : 212) : null;
  if (mine && at! <= 10) top[at! - 1] = mine;
  return { day: "sample", players: kind === "empty" ? 0 : 3412, top, me: mine };
}

/** A daily game's table for today as a small board. */
export function DailyMiniBoard({ spec }: { spec: DailyBoardSpec }) {
  const { locale } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const username = useAuthStore((state) => state.user?.nickname ?? null);
  const sample = useSearchParams()?.get("board") ?? null;
  const copy = wordDailyCopy(locale);
  const day = spec.day(releaseDay());
  const board = useQuery({
    queryKey: ["daily-mini-board", spec.key, userId ?? "guest", locale, day],
    queryFn: () => spec.load(day ?? "", locale),
    enabled: day !== null,
    staleTime: 15_000,
    retry: 1,
    refetchInterval: 60_000,
  });
  const data = sampleBoard(sample, userId ? { id: userId, name: username ?? "You" } : null) ?? board.data ?? null;
  return (
    <MiniBoard title={copy.board.title} data={data} loading={!data && day !== null && board.isPending} error={!data && board.isError}
      onRetry={() => void board.refetch()} unit={spec.unit ?? copy.points} points={spec.formatPoints} gap={spec.formatGap} />
  );
}

/** A game's season table (the leaderboard's world board for it) in the same small board, for games without a daily table. */
export function SeasonMiniBoard({ slug }: { slug: string }) {
  const { t } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const username = useAuthStore((state) => state.user?.nickname ?? null);
  const sample = useSearchParams()?.get("board") ?? null;
  const board = useGameSeasonBoard(slug, userId);
  const data = sampleBoard(sample, userId ? { id: userId, name: username ?? "You" } : null) ?? board.data;
  if (!board.exists) return null;
  return (
    <MiniBoard title={t("leaderboard.title")} data={data} loading={!data && board.isPending} error={!data && board.isError}
      onRetry={board.refetch} unit={board.unit} />
  );
}

/**
 * The small board itself: the top five (ten opened). When you are not among them, your own row comes first, as on the
 * leaderboard: your rank of how many, or not played yet.
 */
function MiniBoard({ title, data, loading, error, onRetry, unit, points, gap }: {
  title: string; data: WordBoard | null; loading: boolean; error: boolean; onRetry: () => void;
  unit: string; points?: (row: WordBoardRow) => string; gap?: (mine: number, ahead: number) => string | null;
}) {
  const { locale, t } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const viewer = useAuthStore((state) => state.user);
  const phone = useIsMobile();
  const copy = wordDailyCopy(locale);
  const [all, setAll] = useState(false);
  if (!phone) {
    // Desktop: the full table, as on Sky Shot's page.
    return (
      <div>
        <SkyShotBoard fullWidth={!!userId} board={loading ? null : data} title={title} empty={copy.board.empty} players={copy.board.players} unit={unit} points={points} gap={gap} />
        {loading && <p role="status" className="mt-3 text-sm text-white/70">{copy.loading}</p>}
        {error && (
          <button type="button" onClick={onRetry} className="mt-3 text-sm font-bold text-brand-yellow">{copy.notices.actionError} {copy.retry}</button>
        )}
      </div>
    );
  }
  const me = data?.me ?? null;
  const rows = data?.top.slice(0, all ? 10 : TOP) ?? [];
  const meShown = !!me && rows.some((row) => row.userId === me.userId);

  return (
    <section aria-label={title} data-sky-shot-mini-board>
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pl-1">
        <h2 className="font-fun text-[22px] font-black uppercase leading-none text-white">{title}</h2>
        {data && data.players > 0 && <span className="shrink-0 font-poppins text-xs text-white/55">{copy.board.players(data.players).replace(String(data.players), data.players.toLocaleString(locale))}</span>}
      </div>
      {loading ? (
        <div aria-hidden className="h-[260px] animate-pulse rounded-[18px] bg-white/[0.05]" />
      ) : error ? (
        <button type="button" onClick={onRetry} className="font-poppins text-sm font-bold text-brand-yellow">
          {copy.notices.actionError} {copy.retry}
        </button>
      ) : (
        <div className="overflow-hidden rounded-[18px] bg-white/[0.05] ring-1 ring-inset ring-white/[0.08]">
          {userId && !meShown && (
            <div className="border-b border-white/[0.07]">
              {me ? <ol><BoardRow row={me} mine unit={unit} points={points} locale={locale} /></ol> : (
                <div className="py-1.5">
                  <div className="flex items-center gap-3 rounded-[14px] bg-brand-blue px-3 py-2.5 font-poppins text-white" data-sky-shot-board-me>
                    <span className="w-11 shrink-0 text-center text-[14px] font-black">–</span>
                    <span className="h-[44px] w-[31px] shrink-0" dir="ltr">
                      <TierFrameAvatar leaderboard tier="" avatarCustomization={viewer?.avatar_customization} avatarFallback={viewer?.avatar_url || userId} countryCode={viewer?.country} size="sm" className="origin-top-left scale-[0.7]" />
                    </span>
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere] font-fun text-[15px] font-black uppercase">{t("playSeason3.gamePage.skyShot.you")}</span>
                    <span className="max-w-[40%] text-end text-[13px] font-bold [overflow-wrap:anywhere]">{t("playSeason3.gamePage.skyShot.notPlayed")}</span>
                  </div>
                </div>
              )}
            </div>
          )}
          {rows.length === 0 && <p className="px-4 py-6 text-center font-poppins text-sm text-white/65">{copy.board.empty}</p>}
          <ol className="divide-y divide-white/[0.07]">
            {rows.map((row) => <BoardRow key={row.userId} row={row} mine={row.userId === me?.userId} unit={unit} points={points} locale={locale} />)}
          </ol>
          {(data?.top.length ?? 0) > TOP && (
            <button type="button" onClick={() => setAll((open) => !open)}
              className="block w-full border-t border-white/[0.07] py-2.5 text-center font-poppins text-[12px] font-bold uppercase tracking-wide text-white/60 hover:text-white">
              {all ? t("playSeason3.gamePage.record.less") : t("playSeason3.gamePage.skyShot.fullTable")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function BoardRow({ row, mine, unit, points, locale }: { row: WordBoardRow; mine: boolean; unit: string; points?: (row: WordBoardRow) => string; locale: string }) {
  const top3 = row.rank <= 3;
  const tierLabelOf = useTierLabel();
  return (
    <li className={cn(mine && "py-1.5")}>
      <Link href={`/profile/${profileHandle(row.userId, row.username)}`} prefetch={false}
        className={cn("flex items-center gap-3 px-3 py-2.5 font-poppins text-white transition-colors", mine ? "rounded-[14px] bg-brand-blue" : "hover:bg-white/[0.04]")}
        data-sky-shot-board-row={mine ? "me" : undefined}>
        <span className={cn("w-11 shrink-0 text-center text-[14px] font-black tabular-nums", top3 && !mine && "text-brand-yellow")}>{row.rank.toLocaleString(locale)}</span>
        {/* The small tier card shrunk to row height (44 × 62 at its smallest). */}
        <span className="h-[44px] w-[31px] shrink-0" dir="ltr">
          <TierFrameAvatar leaderboard tier={row.tier ?? ""} avatarCustomization={row.avatarCustomization} avatarFallback={row.avatarUrl || row.userId} countryCode={row.country} size="sm" className="origin-top-left scale-[0.7]" />
        </span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere] font-fun text-[15px] font-black uppercase">{row.username}</span>
        <RankEmblem tier={row.tier} label={row.tier ? tierLabelOf(row.tier) : ""} className="size-7 max-[419px]:hidden" />
        <span className="shrink-0 text-[14px] font-bold tabular-nums">
          {points ? points(row) : <>{row.score.toLocaleString(locale)} <span className={mine ? "text-white/75" : "text-white/50"}>{unit}</span></>}
        </span>
      </Link>
    </li>
  );
}
