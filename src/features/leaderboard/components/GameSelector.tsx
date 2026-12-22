"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { Swords } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { findDemoMode, modeText, type DemoModeCard } from "@/features/demos/demoModes";
import { useGameTexts } from "@/features/demos/useGameTexts";
import type { Locale } from "@/lib/i18n/messages";
import { playCardHref } from "@/features/play/playCards";
import { RANKED_POSTER } from "@/features/play/season3/redesign/art";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { cn } from "@/lib/utils";
import { RANKED_SLUGS } from "../boards";
import { GAME_SELECTOR_HEIGHT_CLASS, GameStripSkeleton } from "./BoardSkeleton";

/** A game's name as the Play page shows it. */
export function useGameName() {
  const { t } = useLocale();
  const texts = useGameTexts();
  return useCallback(
    (slug: string) => {
      if (slug === "match") return t("playSeason3.quizMatch");
      if (slug === "mini-football-grid") return t("play.footballGridTitle");
      if (slug === "auction") return t("play.auctionTitle");
      const mode = findDemoMode(slug);
      return mode ? modeText(mode, texts).title : slug;
    },
    [t, texts],
  );
}

/** A game's poster without the empty paper above its scene (the lower 1/1.4 of the square). */
function GameTile({ slug, className }: { slug: string; className?: string }) {
  const poster = RANKED_POSTER[slug];
  if (!poster) return null;
  return (
    <span
      aria-hidden
      data-lb-poster={slug}
      className={cn("block aspect-[7/5] bg-cover bg-bottom bg-no-repeat", className)}
      style={{ backgroundColor: poster.paper, backgroundImage: `url(${poster.src})` }}
    />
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
        className="grid h-full grid-cols-3 gap-3 sm:gap-4"
      >
        {games.map((slug) => {
          const on = slug === value;
          const name = slug === "mini-football-grid" ? t("leaderboard.tabTicTacToe") : slug === "auction" ? t("auction2.title") : gameName(slug);
          const poster = RANKED_POSTER[slug];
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
                "relative min-w-0 overflow-hidden rounded-[13px] font-poppins text-[11px] font-black uppercase leading-tight transition-shadow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-[13px]",
                on ? "ring-[3px] ring-brand-yellow ring-offset-[3px] ring-offset-black" : "hover:ring-2 hover:ring-white/60",
              )}
              style={{ backgroundColor: poster?.paper, color: poster?.ink }}
            >
              {/* Always on the right edge, where the auction hammer leaves the poster, in right-to-left languages too. */}
              <GameTile slug={slug} className="absolute bottom-0 right-0 w-full max-w-[110px] md:max-w-[112px]" />
              <span className="absolute inset-x-1 top-0 flex h-[34px] items-center justify-center text-center [overflow-wrap:anywhere] md:inset-y-0 md:left-2.5 md:right-[114px] md:h-auto md:justify-start md:text-left">
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The online games start from their dialog on the Play page. */
export function playHref(mode: DemoModeCard, isGuest: boolean, locale: Locale): string | null {
  if (mode.slug === "match" || mode.slug === "mini-football-grid" || mode.slug === "auction") return "/play";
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
      // On phones it stays within the viewer slot's height (VIEWER_SLOT_CLASS), so the board below does not move.
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border-2 border-brand-green px-3 py-2.5 sm:flex-nowrap sm:gap-4 sm:px-4 sm:py-3.5"
      data-lb-play-cta={slug}
    >
      <GameTile slug={slug} className="w-20 shrink-0 rounded-[10px] sm:w-28" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-black uppercase leading-tight text-white sm:text-base sm:tracking-wide">{title}</p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white/55 max-sm:sr-only">
          {soon ? t("leaderboard.soonTitle") : t("leaderboard.playToRankBody")}
        </p>
      </div>
      {href && (
        <Link
          href={href}
          aria-label={`${t("common.play")} ${gameName(slug)}`}
          data-lb-play
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg max-sm:w-full bg-brand-yellow px-3.5 py-2.5 text-[11px] font-black uppercase tracking-wide text-black transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Swords className="size-3.5" aria-hidden />
          {t("common.play")}
        </Link>
      )}
    </div>
  );
}
