"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, ChevronUp, Flame } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { findDemoMode } from "@/features/demos/demoModes";
import { playHref, useGameName } from "@/features/leaderboard/components/GameSelector";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { COLLAPSED_MATCHES_COUNT, MAX_MATCHES_COUNT } from "@/lib/constants/matches";
import { buildProfileNavTarget } from "@/lib/hooks/useProfileNavigation";
import type { ModeMatchStatsSummary } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { tierConfig, isKnownTier } from "@/utils/tierVisuals";
import type { ProfileRecentMatch } from "../ProfileWeb";
import type { RankRow } from "./rankRows";
import type { SeasonGame, SeasonGames } from "./seasonGames";

export const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
export const card = "rounded-[16px] bg-white/[0.035]";

/** A profile section that starts closed (owner 12-04: preferences and privacy "drop down, initially not shown"). */
export function FoldSection({ title, children, ...rest }: { title: React.ReactNode; children: React.ReactNode } & Record<`data-${string}`, boolean>) {
  return (
    <details className="group" {...rest}>
      <summary className="mb-2.5 flex cursor-pointer list-none items-center justify-between gap-3 rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-white/60 [&::-webkit-details-marker]:hidden">
        <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>{title}</h2>
        <ChevronDown className="size-4 shrink-0 text-white/50 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      {children}
    </details>
  );
}

export function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>{children}</h2>
      {right}
    </div>
  );
}

export function Thumb({ slug, className }: { slug: string; className?: string }) {
  return <ArtPanel slug={slug} className={cn("shrink-0 rounded-[10px]", className)} artClassName="size-[78%]" sizes="64px" />;
}

export function TierTag({ tier, className, size = "size-4" }: { tier: string; className?: string; size?: string }) {
  const tierLabel = useTierLabel();
  if (!isKnownTier(tier)) return <span className={className}>{tierLabel(tier)}</span>;
  const { Icon, color } = tierConfig[tier];
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white", className)}>
      <Icon weight="fill" className={cn(size, color)} />
      {tierLabel(tier)}
    </span>
  );
}

function Progress({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-white/10", className)}>
      <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Where a game's card opens on the Play page. */
function useGameHref() {
  const { locale } = useLocale();
  const isGuest = useIsGuest();
  return (slug: string) => {
    const mode = findDemoMode(slug);
    return mode ? playHref(mode, isGuest, locale) : null;
  };
}

function RankRowView({ row, open, onToggle, panel }: { row: RankRow; open?: boolean; onToggle?: () => void; panel?: ReactNode }) {
  const { t, locale } = useLocale();
  const gameName = useGameName();
  const tierLabel = useTierLabel();
  const href = useGameHref()(row.slug);
  const body = (
    <>
      <Thumb slug={row.slug} className="size-12 md:size-14" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-poppins text-[13px] font-bold uppercase text-white md:text-[14px]">{gameName(row.slug)}</span>
          {row.kind !== "placement" && row.rank !== null && (
            <span className="shrink-0 font-poppins text-[12px] font-black tabular-nums text-white">#{row.rank.toLocaleString(locale)}</span>
          )}
        </div>
        {row.kind === "tiered" && (
          <>
            <div className="mt-1 flex items-center justify-between gap-2">
              <TierTag tier={row.tier} className="text-[10px] text-white/80" size="size-3.5" />
              <span className="shrink-0 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 tabular-nums">{row.rp.toLocaleString(locale)} RP</span>
            </div>
            <Progress pct={row.next ? row.progress : 100} className="mt-1.5" />
            <div className="mt-1 font-poppins text-[10px] font-semibold text-white/40">
              {row.next ? t("profileS3.toNextTier", { rp: row.next.rpToGo.toLocaleString(locale), tier: tierLabel(row.next.tier) }) : t("profileS3.topTier")}
            </div>
          </>
        )}
        {row.kind === "placement" && (
          <>
            <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/60">{t("profileS3.placement", { played: row.played, required: row.required })}</div>
            <Progress pct={Math.round((row.played / row.required) * 100)} className="mt-1.5" />
          </>
        )}
        {row.kind === "points" && (
          <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 tabular-nums">{t("profileS3.points", { points: row.points.toLocaleString(locale) })}</div>
        )}
      </div>
    </>
  );
  const rowClass = "flex w-full items-center gap-3 rounded-[12px] px-2 py-2.5 text-left md:gap-4 md:px-3";
  if (onToggle) {
    return (
      <div className={cn("rounded-[12px] transition-colors", open && "bg-white/[0.04]")} data-profile-rank={row.slug} data-open={open || undefined}>
        <button type="button" onClick={onToggle} aria-expanded={open} className={cn(rowClass, "outline-none transition-colors hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-white/60")}>
          {body}
          <ChevronDown className={cn("size-4 shrink-0 text-white/35 transition-transform", open && "rotate-180 text-white/70")} aria-hidden />
        </button>
        {open && panel && <div className="px-2 pb-3 pt-1 md:pl-[76px] md:pr-3" data-profile-rank-detail>{panel}</div>}
      </div>
    );
  }
  return href ? (
    <Link href={href} className={cn(rowClass, "transition-colors hover:bg-white/[0.04]")} data-profile-rank={row.slug}>{body}</Link>
  ) : (
    <div className={rowClass} data-profile-rank={row.slug}>{body}</div>
  );
}

/**
 * Games without a place: one compact line; yours open into small "Play" tiles. Games with a table ask you to play for a
 * rank; games whose table hasn't started say so instead of promising a rank.
 */
function UnrankedGames({ unranked, soon, isSelf }: { unranked: string[]; soon: string[]; isSelf: boolean }) {
  const { t } = useLocale();
  const gameName = useGameName();
  const hrefOf = useGameHref();
  const [open, setOpen] = useState(false);
  const slugs = [...unranked, ...soon];
  if (!isSelf) {
    if (unranked.length === 0) return null;
    return (
      <div className="rounded-[12px] border border-dashed border-white/12 px-3 py-3 font-poppins text-[12px] font-semibold text-white/50" data-profile-unranked>
        {t("profileS3.moreGamesOther", { count: unranked.length })}
      </div>
    );
  }
  if (slugs.length === 0) return null;
  return (
    <div data-profile-unranked>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-[12px] border border-dashed border-white/12 px-3 py-3 text-left font-poppins text-[12px] font-semibold text-white/55 hover:border-white/25 hover:text-white"
      >
        <span>{t("profileS3.moreGames", { count: slugs.length })}</span>
        {open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronRight className="size-4 shrink-0" />}
      </button>
      {open && (
        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {slugs.map((slug) => {
            const href = hrefOf(slug);
            const isSoon = soon.includes(slug);
            return (
              <div key={slug} className="flex items-center gap-2.5 rounded-[10px] bg-white/[0.035] py-1.5 pl-1.5 pr-2" data-profile-play-cta={slug}>
                <Thumb slug={slug} className="size-9 rounded-[8px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-poppins text-[12px] font-bold uppercase text-white">{gameName(slug)}</span>
                  <span className="block truncate font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/40">{isSoon ? t("leaderboard.soonTitle") : t("profileScreen.unranked")}</span>
                </span>
                {href && (
                  <Link href={href} className="shrink-0 rounded-[8px] bg-brand-yellow px-2.5 py-1.5 font-poppins text-[10px] font-black uppercase text-black hover:opacity-90">
                    {t("common.play")}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * My ranks (owner 12-04: "merge this and clean it up"): one card. A game with this season's record opens in place to its
 * season detail (matches, W/D/L, past seasons, leaderboard); the rank, tier and RP stay on the row only.
 */
export function RanksSection({ rows, unranked, soon, rankedCount, isSelf, seasonNumber = null, season, past = [] }: {
  rows: RankRow[];
  unranked: string[];
  soon: string[];
  rankedCount: number;
  isSelf: boolean;
  seasonNumber?: number | null;
  season?: SeasonGames;
  past?: PastSeason[];
}) {
  const { t, locale } = useLocale();
  const gameName = useGameName();
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  // Owner 12-04: switch the card between this season and the finished ones.
  const [view, setView] = useState<number | null>(null);
  const shownSeason = view ?? seasonNumber;
  const pastShown = shownSeason !== seasonNumber ? past.find((p) => p.number === shownSeason) : undefined;
  const switcher = seasonNumber !== null && past.length > 0 ? (
    <div role="tablist" aria-label={t("profileS3.ranks")} className="-my-1 inline-flex self-center rounded-full bg-white/[0.06] p-0.5" data-ranks-season-switch>
      {[seasonNumber, ...past.map((p) => p.number)].map((n) => (
        <button
          key={n}
          type="button"
          role="tab"
          aria-selected={n === shownSeason}
          onClick={() => setView(n)}
          className={cn(
            "h-[22px] rounded-full px-2.5 font-poppins text-[10.5px] font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
            n === shownSeason ? "bg-white text-[#0E1B3D]" : "text-white/55 hover:text-white",
          )}
          data-season-tab={n}
        >
          {t("leaderboard.season", { n })}
        </button>
      ))}
    </div>
  ) : null;
  const bySlug = new Map<string, SeasonGame>((season?.games ?? []).map((g) => [g.slug, g]));
  // Until the player taps, the season's main game is open.
  const openSlug = picked === undefined ? season?.defaultSlug ?? null : picked;
  // Owner 12-04 ("how will it show if I have ranks in all of them"): the first five, plus the open game, then "Show N more".
  const [allRows, setAllRows] = useState(false);
  const CAP = 5;
  const collapsed = rows.length > CAP + 1 ? rows.filter((r, i) => i < CAP || r.slug === openSlug) : rows;
  const hiddenCount = rows.length - collapsed.length;
  const shownRows = allRows ? rows : collapsed;
  const count = rankedCount > 0 && !pastShown ? <span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/40">{t("profileS3.rankedCount", { count: rankedCount })}</span> : null;
  return (
    <section data-profile-ranks>
      <Label right={switcher || count ? <span className="flex items-center gap-3">{count}{switcher}</span> : undefined}>
        {isSelf ? t("profileS3.myRanks") : t("profileS3.ranks")}
      </Label>
      {pastShown ? (
        <div className={cn(card, "p-1.5 md:p-2")} data-ranks-past={pastShown.number}>
          <div className="flex items-center gap-3 px-2 py-2.5 md:gap-4 md:px-3">
            <Thumb slug="match" className="size-12 md:size-14" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-poppins text-[13px] font-bold uppercase text-white md:text-[14px]">{gameName("match")}</span>
                {pastShown.rank != null && <span className="shrink-0 font-poppins text-[12px] font-black tabular-nums text-white">#{pastShown.rank.toLocaleString(locale)}</span>}
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                {pastShown.tier ? <TierTag tier={pastShown.tier} className="text-[10px] text-white/80" size="size-3.5" /> : <span className="font-poppins text-[10px] font-bold uppercase text-white/45">{t("profileScreen.unranked")}</span>}
                {pastShown.rp != null && <span className="shrink-0 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 tabular-nums">{pastShown.rp.toLocaleString(locale)} RP</span>}
              </div>
            </div>
          </div>
        </div>
      ) : (
      <div className={cn(card, "p-1.5 md:p-2")}>
        {shownRows.map((row) => {
          const game = seasonNumber !== null ? bySlug.get(row.slug) : undefined;
          if (!game) return <RankRowView key={row.slug} row={row} />;
          const open = openSlug === row.slug;
          return (
            <RankRowView
              key={row.slug}
              row={row}
              open={open}
              onToggle={() => setPicked(open ? null : row.slug)}
              panel={<SeasonGamePanel game={game} past={game.kind === "tiered" ? past : []} compact />}
            />
          );
        })}
        {hiddenCount > 0 && (
          <button type="button" onClick={() => setAllRows((v) => !v)} aria-expanded={allRows}
            className="flex w-full items-center justify-center gap-1 rounded-[10px] py-2.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60" data-ranks-more>
            {allRows ? t("profileScreen.showLess") : t("profileScreen.showMore", { count: hiddenCount })}
            <ChevronDown className={cn("size-3.5 transition-transform", allRows && "rotate-180")} aria-hidden />
          </button>
        )}
        <div className="p-1.5"><UnrankedGames unranked={unranked} soon={soon} isSelf={isSelf} /></div>
      </div>
      )}
    </section>
  );
}

const RESULT_BG = { Win: "bg-brand-green", Draw: "bg-white/30", Loss: "bg-brand-red" } as const;

function useResultLetter() {
  const { t } = useLocale();
  return (result: ProfileRecentMatch["result"]) =>
    result === "Win" ? t("profileS3.winShort") : result === "Loss" ? t("profileS3.lossShort") : t("profileS3.drawShort");
}

export function RecentMatchesSection({ matches, loading, error, isSelf }: { matches: ProfileRecentMatch[]; loading: boolean; error: string | null; isSelf: boolean }) {
  const { t } = useLocale();
  const router = useRouter();
  const letter = useResultLetter();
  const [expanded, setExpanded] = useState(false);
  const capped = matches.slice(0, MAX_MATCHES_COUNT);
  const visible = expanded ? capped : capped.slice(0, COLLAPSED_MATCHES_COUNT);
  if (!isSelf && !loading && matches.length === 0) return null;
  // A cancelled no-contest is neither a win, a draw nor a loss.
  const form = capped.filter((m) => m.scoreFormatted.badgeI18nKey !== "recentMatches.cancelled").slice(0, 6);
  return (
    <section data-profile-recent>
      <Label
        right={form.length > 0 ? (
          <span className="inline-flex gap-1" aria-label={form.map((m) => letter(m.result)).join(" ")}>
            {form.map((m) => (
              <span key={m.id} className={cn("flex size-5 items-center justify-center rounded-[5px] font-poppins text-[10px] font-black text-white", RESULT_BG[m.result])}>{letter(m.result)}</span>
            ))}
          </span>
        ) : undefined}
      >
        {t("profileS3.recentMatches")}
      </Label>
      {loading && (
        <div className="space-y-1.5">
          {[0, 1, 2].map((i) => <div key={i} className="h-[58px] animate-pulse rounded-[12px] bg-white/[0.035]" />)}
        </div>
      )}
      {!loading && error && <div className={cn(card, "p-4 font-poppins text-[12px] font-bold uppercase text-brand-red-soft")}>{error}</div>}
      {!loading && !error && matches.length === 0 && (
        <div className={cn(card, "p-5 text-center")}>
          <div className="font-poppins text-[12px] font-bold uppercase text-white/55">{t("recentMatches.empty")}</div>
          <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-white/30">{t("profileScreen.recentMatchesEmptyHint")}</div>
        </div>
      )}
      {!loading && !error && visible.length > 0 && (
        <div className="space-y-1.5">
          {visible.map((m) => {
            const nav = buildProfileNavTarget(router, m.opponentId, m.opponentIsAi, m.opponent);
            const slug = m.competition === "auction" ? "auction" : "match";
            const competition = m.competition === "friendly"
              ? t("profileScreen.modeFriendly")
              : m.competition === "placement"
                ? t("profileScreen.modePlacement")
                : m.competition === "auction"
                  ? t("play.auctionTitle")
                  : t("profileScreen.modeRanked");
            const showRp = m.competition === "ranked" && m.rpDelta !== null;
            return (
              <div key={m.id} {...nav.handlers} className={cn("relative flex items-center gap-3 overflow-hidden rounded-[12px] bg-white/[0.035] py-2.5 pl-4 pr-3", nav.className)} data-profile-match>
                <span className={cn("absolute inset-y-0 left-0 w-1", RESULT_BG[m.result])} />
                <Thumb slug={slug} className="size-9 rounded-[8px]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-poppins text-[12px] font-bold uppercase text-white">{t("profileScreen.vsOpponent", { opponent: m.opponent })}</div>
                  <div className="truncate font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/45">{competition} · {m.time}</div>
                </div>
                <span className="shrink-0 text-[15px] tabular-nums text-white" style={poppins}>
                  {m.scoreFormatted.score}
                  {m.scoreFormatted.suffix && <span className="ml-1 text-[10px] text-white/60">{m.scoreFormatted.suffix}</span>}
                </span>
                {(m.scoreFormatted.badge || m.scoreFormatted.badgeI18nKey) && (
                  <span className={cn("shrink-0 rounded-[6px] px-1.5 py-0.5 font-poppins text-[9px] font-semibold uppercase", m.scoreFormatted.badgeVariant === "red" ? "bg-brand-red-rust-deep text-brand-red-light" : "bg-white/10 text-white/70")}>
                    {m.scoreFormatted.badgeI18nKey ? t(m.scoreFormatted.badgeI18nKey) : m.scoreFormatted.badge}
                  </span>
                )}
                <span className={cn("w-11 shrink-0 text-right font-poppins text-[12px] font-black tabular-nums", !showRp ? "text-white/30" : m.rpDelta! > 0 ? "text-brand-green-light" : m.rpDelta! < 0 ? "text-brand-red-light" : "text-white/50")}>
                  {showRp ? (m.rpDelta! > 0 ? `+${m.rpDelta}` : m.rpDelta) : "–"}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {!loading && !error && capped.length > COLLAPSED_MATCHES_COUNT && (
        <div className="mt-2 text-center">
          <button type="button" onClick={() => setExpanded((v) => !v)} className="inline-flex items-center gap-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50 hover:text-white" data-profile-all-matches>
            {expanded ? <><ChevronUp className="size-3.5" />{t("profileScreen.showLess")}</> : <>{t("profileScreen.showMore", { count: capped.length - COLLAPSED_MATCHES_COUNT })}<ChevronDown className="size-3.5" /></>}
          </button>
        </div>
      )}
    </section>
  );
}

function WdlBar({ stats }: { stats: ModeMatchStatsSummary }) {
  const { t } = useLocale();
  const total = Math.max(1, stats.wins + stats.draws + stats.losses);
  return (
    <div>
      <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
        <span className="bg-brand-green" style={{ width: `${(stats.wins / total) * 100}%` }} />
        <span className="bg-white/30" style={{ width: `${(stats.draws / total) * 100}%` }} />
        <span className="bg-brand-red" style={{ width: `${(stats.losses / total) * 100}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between font-poppins text-[11px] font-bold uppercase tracking-wide">
        <span className="text-brand-green-light">{stats.wins} {t("profileS3.winShort")}</span>
        <span className="text-white/55">{stats.draws} {t("profileS3.drawShort")}</span>
        <span className="text-brand-red-light">{stats.losses} {t("profileS3.lossShort")}</span>
      </div>
    </div>
  );
}

export interface PastSeason {
  id: string;
  number: number;
  /** null: no rank that season; undefined: still loading. */
  tier: string | null | undefined;
  /** Final place and RP that season (Quiz Match), when known. */
  rank?: number | null;
  rp?: number | null;
}

const smallLabel = "font-poppins text-[10px] font-bold uppercase tracking-wide text-white/60";

const tabId = (panelId: string, slug: string) => `${panelId}-${slug}`;

function SeasonGameTabs({ games, selected, onSelect, panelId }: { games: SeasonGame[]; selected: string; onSelect: (slug: string) => void; panelId: string }) {
  const { t } = useLocale();
  const gameName = useGameName();
  const move = (event: React.KeyboardEvent, from: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = games[(from + step + games.length) % games.length];
    onSelect(next.slug);
    (event.currentTarget.parentElement?.querySelector(`[data-season-game="${next.slug}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div role="tablist" aria-label={t("profileS3.seasonByGame")} className="mt-3 flex gap-1.5">
      {games.map((game, i) => {
        const active = game.slug === selected;
        return (
          <button
            key={game.slug}
            id={tabId(panelId, game.slug)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(game.slug)}
            onKeyDown={(e) => move(e, i)}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-[10px] px-1.5 pb-2 pt-2 text-center transition-colors",
              active ? "bg-white/[0.09] text-white" : "text-white/50 hover:bg-white/[0.04] hover:text-white/80",
            )}
            data-season-game={game.slug}
          >
            <Thumb slug={game.slug} className={cn("size-8 rounded-[8px]", !active && "opacity-70")} />
            <span className="line-clamp-2 font-poppins text-[10px] font-bold uppercase leading-tight">{gameName(game.slug)}</span>
          </button>
        );
      })}
    </div>
  );
}

function SeasonGamePanel({ game, past, compact = false }: { game: SeasonGame; past: PastSeason[]; compact?: boolean }) {
  const { t, locale } = useLocale();
  const gameName = useGameName();
  const rankText = (rank: number | null) => (rank === null ? null : `#${rank.toLocaleString(locale)}`);
  const leaderboard = (
    <Link href={`/leaderboard?game=${game.slug}`} className="mt-3 inline-flex items-center gap-0.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 hover:text-white" data-season-leaderboard>
      {t("profileS3.openLeaderboard")}
      <ChevronRight className="size-3.5" />
    </Link>
  );

  if (game.kind === "points") {
    if (compact) {
      return (
        <>
          <div className="rounded-[8px] bg-white/[0.04] px-2.5 py-2 font-poppins text-[11px] font-semibold text-white/60" data-season-alltime>{t("profileS3.allTimeBoard")}</div>
          {leaderboard}
        </>
      );
    }
    return (
      <>
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className={smallLabel}>{t("profileS3.worldRank")}</div>
            <div className="mt-1 text-[22px] leading-none tabular-nums text-brand-yellow" style={poppins}>{rankText(game.rank)}</div>
          </div>
          <div className="text-right">
            <div className={smallLabel}>{t("profileS3.pointsLabel")}</div>
            <div className="mt-1 text-[18px] leading-none tabular-nums text-white" style={poppins}>{game.points.toLocaleString(locale)}</div>
          </div>
        </div>
        {/* These boards keep all-time points (no season reset yet), so the card must not pass them off as this season's. */}
        <div className="mt-3 rounded-[8px] bg-white/[0.04] px-2.5 py-2 font-poppins text-[11px] font-semibold text-white/60" data-season-alltime>{t("profileS3.allTimeBoard")}</div>
        {leaderboard}
      </>
    );
  }

  const rp = game.rp === null ? null : `${game.rp.toLocaleString(locale)} RP`;
  const played = game.record ? game.record.gamesPlayed.toLocaleString(locale) : "–";
  return (
    <>
      {compact ? (
        <div className="flex items-baseline justify-between gap-3">
          <div className={smallLabel}>{t("profileS3.seasonRanked")}</div>
          <div className="text-[16px] leading-none tabular-nums text-white" style={poppins}>{played}</div>
        </div>
      ) : (
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className={smallLabel}>{t("profileS3.currentRank")}</div>
          {game.tier ? (
            <TierTag tier={game.tier} className="mt-1 text-[13px]" />
          ) : (
            <div className="mt-1 font-poppins text-[13px] font-bold uppercase text-white/60">
              {game.placement ? t("profileS3.placement", game.placement) : t("profileScreen.unranked")}
            </div>
          )}
          {(game.rank !== null || rp) && (
            <div className="mt-1 font-poppins text-[11px] font-bold tabular-nums text-white/55">
              {game.rank !== null && <span className="text-brand-yellow">{rankText(game.rank)}</span>}
              {game.rank !== null && rp && <span className="text-white/30"> · </span>}
              {rp}
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className={smallLabel}>{t("profileS3.seasonRanked")}</div>
          <div className="mt-1 text-[18px] leading-none tabular-nums text-white" style={poppins}>{played}</div>
        </div>
      </div>
      )}
      {game.record && game.record.gamesPlayed > 0 && <div className="mt-3"><WdlBar stats={game.record} /></div>}
      {past.length > 0 && (
        <div className="mt-3 border-t border-white/[0.07] pt-3" data-season-past>
          <div className={cn(smallLabel, "mb-1.5")}>{t("profileS3.pastSeasonsOf", { game: gameName(game.slug) })}</div>
          <div className="flex gap-2">
            {past.map((season) => (
              <div key={season.id} className="min-w-0 flex-1 rounded-[10px] bg-white/[0.04] px-3 py-2">
                <div className="truncate font-poppins text-[9px] font-bold uppercase tracking-wide text-white/40">{t("leaderboard.season", { n: season.number })}</div>
                {season.tier ? <TierTag tier={season.tier} className="mt-0.5 text-[10px]" size="size-3.5" /> : <div className="mt-0.5 font-poppins text-[10px] font-bold uppercase text-white/40">{season.tier === undefined ? "…" : t("profileS3.noRank")}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
      {leaderboard}
    </>
  );
}

/** The current season, one game at a time: every game keeps its own rank, so the card never mixes them. */
export function SeasonCard({ seasonNumber, season, past, className }: { seasonNumber: number | null; season: SeasonGames; past: PastSeason[]; className?: string }) {
  const { t } = useLocale();
  const gameName = useGameName();
  const panelId = useId();
  const [picked, setPicked] = useState<string | null>(null);
  if (seasonNumber === null) return null;
  // The default follows the data as it loads, until the player picks a game.
  const game = season.games.find((g) => g.slug === picked) ?? season.games.find((g) => g.slug === season.defaultSlug) ?? season.games[0];
  return (
    <div className={cn(card, "p-4", className)} data-profile-season data-season-selected={game.slug}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[15px] uppercase text-white" style={poppins}>{t("leaderboard.season", { n: seasonNumber })}</span>
        {season.games.length === 1 && (
          <span className="inline-flex min-w-0 items-center gap-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">
            <Thumb slug={game.slug} className="size-5 rounded-[6px]" />
            <span className="truncate">{gameName(game.slug)}</span>
          </span>
        )}
      </div>
      {season.games.length > 1 && <SeasonGameTabs games={season.games} selected={game.slug} onSelect={setPicked} panelId={panelId} />}
      <div
        id={panelId}
        role={season.games.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={season.games.length > 1 ? tabId(panelId, game.slug) : undefined}
        className="mt-3.5"
      >
        <SeasonGamePanel game={game} past={game.kind === "tiered" ? past : []} />
      </div>
    </div>
  );
}

export function StreakCard({ days, className }: { days: number; className?: string }) {
  const { t } = useLocale();
  return (
    <div className={cn(card, "flex items-center gap-3 p-4", className)} data-profile-streak>
      <span className="flex size-11 items-center justify-center rounded-full bg-brand-orange/15">
        <Flame className={cn("size-6", days > 0 ? "fill-brand-orange text-brand-orange" : "text-white/40")} />
      </span>
      <div>
        <div className="text-[22px] leading-none text-white" style={poppins}>{days}</div>
        <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{t("playSeason3.streakLabel")}</div>
      </div>
    </div>
  );
}

export function StatGrid({ items }: { items: { label: string; value: string }[] }) {
  const { t } = useLocale();
  return (
    <section data-profile-stats>
      <Label>{t("profileS3.stats")}</Label>
      <div className="grid grid-cols-2 gap-2">
        {items.map((s) => (
          <div key={s.label} className="rounded-[12px] bg-white/[0.04] px-3 py-2.5">
            <div className="text-[20px] leading-none tabular-nums text-white" style={poppins}>{s.value}</div>
            <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
