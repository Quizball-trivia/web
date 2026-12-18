"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { Swords } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { demoText, findDemoMode, type DemoModeCard } from "@/features/demos/demoModes";
import type { Locale } from "@/lib/i18n/messages";
import { playCardHref } from "@/features/play/playCards";
import Image from "next/image";
import { ART, ranked } from "@/features/play/season3/redesign/art";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { isAuctionCardEnabled, isTicTacToeEnabled } from "@/lib/features/playModes";
import { cn } from "@/lib/utils";
import { RANKED_SLUGS } from "../boards";
import { GAME_SELECTOR_HEIGHT_CLASS, GameStripSkeleton } from "./BoardSkeleton";

/** A game's name as the Play page shows it. */
export function useGameName() {
  const { t, locale } = useLocale();
  return useCallback(
    (slug: string) => {
      if (slug === "match") return t("playSeason3.quizMatch");
      if (slug === "mini-football-grid") return t("play.footballGridTitle");
      if (slug === "auction") return t("play.auctionTitle");
      const mode = findDemoMode(slug);
      return mode ? demoText(mode.title, locale) : slug;
    },
    [t, locale],
  );
}

function GameTile({ slug, className }: { slug: string; className?: string }) {
  const game = ranked.find((entry) => entry.slug === slug);
  if (!game) return null;
  return (
    <span className={cn("flex aspect-[16/10] items-center justify-center", className)} style={{ backgroundColor: game.color }}>
      <Image unoptimized src={ART + game.image} width={128} height={128} alt="" className="size-[86%] object-contain" />
    </span>
  );
}

interface GameSelectorProps {
  value: string;
  onChange: (slug: string) => void;
  /** The games in strip order (useLeaderboardGameOrder); null while it is being decided (tiles are held back). */
  games?: readonly string[] | null;
}

export function GameSelector({ value, onChange, games = RANKED_SLUGS }: GameSelectorProps) {
  if (!games) return <GameStripSkeleton />;
  return <GameStrip value={value} onChange={onChange} games={games} />;
}

function GameStrip({ value, onChange, games }: GameSelectorProps & { games: readonly string[] }) {
  const { t } = useLocale();
  const gameName = useGameName();
  const rowRef = useRef<HTMLDivElement | null>(null);
  // Radio-group keys: arrows move the choice, Home/End jump to the ends; one tab stop for the whole strip.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = games.indexOf(value);
    const last = games.length - 1;
    const forward = document.documentElement.dir === "rtl" ? -1 : 1;
    const step: Record<string, number> = { ArrowRight: index + forward, ArrowDown: index + 1, ArrowLeft: index - forward, ArrowUp: index - 1, Home: 0, End: last };
    if (!(event.key in step)) return;
    event.preventDefault();
    const slug = games[(step[event.key] + last + 1) % (last + 1)];
    onChange(slug);
    rowRef.current?.querySelector<HTMLElement>(`[data-lb-game="${slug}"]`)?.focus();
  };

  return (
    <div className={GAME_SELECTOR_HEIGHT_CLASS} data-lb-games>
      <div
        ref={rowRef}
        onKeyDown={onKeyDown}
        role="radiogroup"
        aria-label={t("leaderboard.gameSelectAriaLabel")}
        className="grid h-full grid-cols-3 gap-1.5 sm:gap-2"
      >
        {games.map((slug) => {
          const on = slug === value;
          const name = slug === "mini-football-grid" ? t("leaderboard.tabTicTacToe") : gameName(slug);
          const art = ranked.find((entry) => entry.slug === slug);
          return (
            <button
              key={slug}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              data-lb-game={slug}
              onClick={() => onChange(slug)}
              aria-label={name}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 rounded-[13px] px-1 py-1.5 sm:py-2 font-poppins text-[10px] font-black uppercase leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:flex-row sm:gap-2.5 sm:px-2 sm:text-[13px]",
                on ? "bg-brand-yellow text-play-ink" : "bg-rank-panel text-white hover:bg-rank-panel-hover",
              )}
            >
              {art && <Image unoptimized src={ART + art.image} width={44} height={44} alt="" className="size-9 sm:size-11 shrink-0 object-contain" />}
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {slug === "auction" ? <>
                  <span className="sm:hidden">{t("auction2.title")}</span>
                  <span className="max-sm:hidden">{name}</span>
                </> : name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The online games start from their dialog on the Play page; a card switched off there gets no Play button here. */
export function playHref(mode: DemoModeCard, isGuest: boolean, locale: Locale): string | null {
  if (mode.slug === "match") return "/play";
  if (mode.slug === "mini-football-grid") return isTicTacToeEnabled ? "/play" : null;
  if (mode.slug === "auction") return isAuctionCardEnabled ? "/play" : null;
  return playCardHref(mode, isGuest, locale);
}

/**
 * Where the viewer's rank would be: the game's tile, a line asking them to play it, and its Play button.
 * `soon`: the game has no ranked table yet; otherwise the viewer has no entry on its table.
 */
export function GamePlayCta({ slug, soon = false }: { slug: string; soon?: boolean }) {
  const { t, locale } = useLocale();
  const isGuest = useIsGuest();
  const gameName = useGameName();
  const mode = findDemoMode(slug);
  const href = mode ? playHref(mode, isGuest, locale) : null;
  const title = t("leaderboard.playToRank", { game: gameName(slug) });
  return (
    <div
      className="flex items-center gap-3 rounded-[10px] border-2 border-brand-green px-3 py-3 sm:gap-4 sm:px-4 sm:py-3.5"
      data-lb-play-cta={slug}
    >
      <GameTile slug={slug} className="w-20 shrink-0 rounded-[10px] sm:w-24" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black uppercase leading-tight tracking-wide text-white sm:text-base">{title}</p>
        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/55 sm:text-[11px]">
          {soon ? t("leaderboard.soonTitle") : t("leaderboard.playToRankBody")}
        </p>
      </div>
      {href && (
        <Link
          href={href}
          aria-label={`${t("common.play")} ${gameName(slug)}`}
          data-lb-play
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-yellow px-3.5 py-2.5 text-[11px] font-black uppercase tracking-wide text-black transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Swords className="size-3.5" aria-hidden />
          {t("common.play")}
        </Link>
      )}
    </div>
  );
}
