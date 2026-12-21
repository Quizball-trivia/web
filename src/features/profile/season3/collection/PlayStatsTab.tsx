"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { BrandIcon } from "@/components/brand/BrandIcon";
import { useGameName } from "@/features/leaderboard/components/GameSelector";
import { useTierLabel } from "@/hooks/useTierLabel";
import { cn } from "@/lib/utils";
import { isKnownTier, tierConfig } from "@/utils/tierVisuals";
import { Thumb } from "../sections";
import { usePlayStats, type GamePlayStats } from "./api";
import { Hidden } from "./CollectionTab";
import { OWN_NAME, formatPlayTime, playSlugOf, winRate } from "./playTime";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

/**
 * Play time, CS / Steam style: "42.6 h on record · 3 h 05 min last two weeks", the most played game, then one row per
 * game (hours with a bar against the most played, last two weeks, games played, wins and win rate, best rank, last
 * played). Phones get two-line rows. Loaded only once the tab is opened.
 */
export function PlayStatsTab({ ownerId, ownerName }: { ownerId: string; ownerName: string }) {
  const { t, locale } = useLocale();
  const query = usePlayStats(ownerId, true);
  const gameName = useGameName();
  const nameOf = (game: string) => {
    const slug = playSlugOf(game);
    if (slug) return gameName(slug);
    return OWN_NAME[game] ? t(OWN_NAME[game]) : game;
  };
  const data = query.data;

  if (query.isError) {
    return (
      <div className="rounded-[16px] bg-white/[0.04] px-5 py-8 text-center" data-stats-state="failed">
        <p className="font-poppins text-[14px] text-white/70">{t("profileCollection.playStats.failed")}</p>
        <button type="button" onClick={() => void query.refetch()} className="mt-3 h-10 rounded-full bg-white/[0.08] px-5 font-poppins text-[12px] font-bold uppercase text-white hover:bg-white/[0.12]">
          {t("profileCollection.collection.retry")}
        </button>
      </div>
    );
  }
  if (query.isLoading || !data) return <div className="h-[260px] animate-pulse rounded-[16px] bg-white/[0.04]" />;
  if (!data.visible) return <Hidden visibility={data.visibility} name={ownerName} kind="stats" />;
  if (data.pending) {
    return <p className="rounded-[16px] bg-white/[0.04] px-5 py-8 text-center font-poppins text-[14px] text-white/60" data-stats-state="pending">{t("profileCollection.playStats.pending")}</p>;
  }
  const games = data.games ?? [];
  const totals = data.totals ?? { ms: 0, recentMs: 0, plays: 0 };
  if (games.length === 0) {
    return <p className="rounded-[16px] bg-white/[0.04] px-5 py-8 text-center font-poppins text-[14px] text-white/60" data-stats-state="empty">{t("profileCollection.playStats.empty")}</p>;
  }
  const top = Math.max(1, ...games.map((g) => g.ms));
  const most = data.mostPlayed ? games.find((g) => g.game === data.mostPlayed) ?? null : null;
  const since = data.since ? new Date(`${data.since}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null;

  return (
    <section data-profile-playstats aria-label={t("profileCollection.tabs.stats")}>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-[14px] bg-white/[0.05] px-4 py-3.5 sm:col-span-2" data-stats-total>
          <div className="text-[28px] uppercase leading-none text-white md:text-[34px]" style={H}>
            {t("profileCollection.playStats.onRecord", { time: formatPlayTime(totals.ms, t, locale) })}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-poppins text-[13px] font-semibold text-white/65">
            <span className="inline-flex items-center gap-1.5" data-stats-recent>
              <BrandIcon name="calendar" className="size-4" />
              {t("profileCollection.playStats.lastTwoWeeks", { time: formatPlayTime(totals.recentMs, t, locale) })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BrandIcon name="ball" className="size-4" />
              {t("profileCollection.playStats.matchesTotal", { n: totals.plays.toLocaleString(locale) })}
            </span>
          </div>
        </div>
        {most && (
          <div className="flex items-center gap-3 rounded-[14px] bg-white/[0.05] px-3.5 py-3" data-stats-most>
            {playSlugOf(most.game) ? <Thumb slug={playSlugOf(most.game)!} className="size-12" /> : <BrandIcon name="trophy" className="size-10" />}
            <div className="min-w-0">
              <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{t("profileCollection.playStats.mostPlayed")}</div>
              <div className="mt-1 truncate text-[15px] uppercase text-white" style={H}>{nameOf(most.game)}</div>
              <div className="mt-1 font-poppins text-[12px] font-semibold tabular-nums text-brand-yellow">
                {formatPlayTime(most.ms, t, locale)} · {Math.round((100 * most.ms) / Math.max(1, totals.ms))}%
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop: a table with column heads; phones: two-line rows. */}
      <div className="mt-4 overflow-hidden rounded-[16px] bg-white/[0.03]">
        <div aria-hidden className="hidden grid-cols-[minmax(0,2.2fr)_1.3fr_0.8fr_0.7fr_0.9fr_1fr_0.9fr] gap-3 border-b border-white/[0.06] px-4 py-2.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/40 md:grid">
          <span>{t("profileCollection.playStats.game")}</span>
          <span>{t("profileCollection.playStats.hours")}</span>
          <span className="text-right">{t("profileCollection.playStats.recent")}</span>
          <span className="text-right">{t("profileCollection.playStats.matches")}</span>
          <span className="text-right">{t("profileCollection.playStats.winRate")}</span>
          <span>{t("profileCollection.playStats.bestRank")}</span>
          <span className="text-right">{t("profileCollection.playStats.lastPlayed")}</span>
        </div>
        {games.map((g) => <GameRow key={g.game} g={g} top={top} name={nameOf(g.game)} />)}
      </div>
      <p className="mt-3 font-poppins text-[11px] leading-snug text-white/40" data-stats-rules>
        {since && <>{t("profileCollection.playStats.since", { date: since })}. </>}
        {t("profileCollection.playStats.rules")}
      </p>
    </section>
  );
}

function GameRow({ g, top, name }: { g: GamePlayStats; top: number; name: string }) {
  const { t, locale } = useLocale();
  const tierLabel = useTierLabel();
  const slug = playSlugOf(g.game);
  const rate = winRate(g.wins, g.decided);
  const last = new Date(`${g.lastPlayedAt.slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const tier = g.bestTier && isKnownTier(g.bestTier) ? g.bestTier : null;
  const TierIcon = tier ? tierConfig[tier].Icon : null;
  const bar = (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
      <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${Math.max(2, (100 * g.ms) / top)}%` }} />
    </div>
  );
  const rank = tier && TierIcon ? (
    <span className="inline-flex min-w-0 items-center gap-1 font-poppins text-[11px] font-bold uppercase text-white/85">
      <TierIcon weight="fill" className={cn("size-3.5 shrink-0", tierConfig[tier].color)} />
      <span className="truncate">{tierLabel(tier)}</span>
    </span>
  ) : <span className="font-poppins text-[12px] text-white/30">–</span>;
  return (
    <div className="border-b border-white/[0.05] px-3.5 py-3 last:border-0 md:grid md:grid-cols-[minmax(0,2.2fr)_1.3fr_0.8fr_0.7fr_0.9fr_1fr_0.9fr] md:items-center md:gap-3 md:px-4" data-stats-game={g.game}>
      <div className="flex min-w-0 items-center gap-2.5">
        {slug ? <Thumb slug={slug} className="size-9" /> : <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.06]"><BrandIcon name="calendar" className="size-5" /></span>}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] uppercase text-white" style={H}>{name}</div>
          {/* Phone: the numbers under the name. */}
          <div className="mt-1.5 md:hidden">
            {bar}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-poppins text-[11px] font-semibold tabular-nums text-white/60">
              <span className="text-white">{formatPlayTime(g.ms, t, locale)}</span>
              <span>{t("profileCollection.playStats.lastTwoWeeks", { time: formatPlayTime(g.recentMs, t, locale) })}</span>
              <span>{g.plays.toLocaleString(locale)} {t("profileCollection.playStats.matches").toLowerCase()}</span>
              {rate !== null && <span>{rate}% {t("profileCollection.playStats.wins").toLowerCase()}</span>}
              {tier && rank}
            </div>
          </div>
        </div>
      </div>
      <div className="hidden md:block">
        <div className="mb-1.5 font-poppins text-[13px] font-bold tabular-nums text-white"><span className="sr-only">{t("profileCollection.playStats.hours")}: </span>{formatPlayTime(g.ms, t, locale)}</div>
        {bar}
      </div>
      <div className="hidden text-right font-poppins text-[13px] tabular-nums text-white/70 md:block"><span className="sr-only">{t("profileCollection.playStats.recent")}: </span>{g.recentMs > 0 ? formatPlayTime(g.recentMs, t, locale) : "–"}</div>
      <div className="hidden text-right font-poppins text-[13px] tabular-nums text-white/70 md:block"><span className="sr-only">{t("profileCollection.playStats.matches")}: </span>{g.plays.toLocaleString(locale)}</div>
      <div className="hidden text-right font-poppins text-[13px] tabular-nums text-white/70 md:block">
        <span className="sr-only">{t("profileCollection.playStats.winRate")}: </span>
        {rate === null ? "–" : <>{rate}% <span className="text-white/35">({g.wins.toLocaleString(locale)})</span></>}
      </div>
      <div className="hidden min-w-0 md:block"><span className="sr-only">{t("profileCollection.playStats.bestRank")}: </span>{rank}</div>
      <div className="hidden text-right font-poppins text-[12px] tabular-nums text-white/55 md:block"><span className="sr-only">{t("profileCollection.playStats.lastPlayed")}: </span>{last}</div>
    </div>
  );
}
