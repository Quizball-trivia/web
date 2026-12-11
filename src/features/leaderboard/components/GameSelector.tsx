"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Swords } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { demoText, findDemoMode, type DemoModeCard } from "@/features/demos/demoModes";
import type { Locale } from "@/lib/i18n/messages";
import { playCardHref } from "@/features/play/playCards";
import { GameSnapshot } from "@/features/play/season3/GameSnapshot";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { isAuctionCardEnabled, isTicTacToeEnabled } from "@/lib/features/playModes";
import { cn } from "@/lib/utils";
import { LEADERBOARD_GAMES } from "../boards";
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

export function GameName({ slug }: { slug: string }) {
  return <>{useGameName()(slug)}</>;
}

/** A game's tile: its whole Play-page gameplay snapshot (landscape, uncropped). */
function GameTile({ slug, className, sizes }: { slug: string; className?: string; sizes: string }) {
  return <GameSnapshot slug={slug} aspect={16 / 10} className={className} sizes={sizes} />;
}

const CATALOGUE_ORDER = LEADERBOARD_GAMES.map((game) => game.slug);

interface GameSelectorProps {
  value: string;
  onChange: (slug: string) => void;
  /** The games in strip order (useLeaderboardGameOrder); null while it is being decided (tiles are held back). */
  games?: readonly string[] | null;
}

/** Season 3: one art tile per game with a table, scrolled sideways; arrows on wider screens. */
export function GameSelector({ value, onChange, games = CATALOGUE_ORDER }: GameSelectorProps) {
  if (!games) return <GameStripSkeleton />;
  return <GameStrip value={value} onChange={onChange} games={games} />;
}

function GameStrip({ value, onChange, games }: GameSelectorProps & { games: readonly string[] }) {
  const { t } = useLocale();
  const gameName = useGameName();
  const rowRef = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const placed = useRef(false);

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const start = row.scrollLeft > 4;
    const end = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  const centre = useCallback((behavior: ScrollBehavior) => {
    const row = rowRef.current;
    const tile = row?.querySelector<HTMLElement>(`[data-lb-game="${value}"]`);
    if (!row || !tile) return;
    const left = tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2;
    row.scrollTo?.({ left: Math.max(0, left), behavior });
  }, [value]);

  // Keep the chosen game in view (a deep link to a game far down the list, or a remembered one): already there on
  // the strip's first paint, followed smoothly after a pick or a new order.
  const orderKey = games.join(",");
  useLayoutEffect(() => {
    centre(placed.current ? "smooth" : "instant");
    placed.current = true;
    measure();
  }, [centre, orderKey, measure]);

  useEffect(() => {
    const onResize = () => {
      measure();
      const row = rowRef.current?.getBoundingClientRect();
      const tile = rowRef.current?.querySelector<HTMLElement>(`[data-lb-game="${value}"]`)?.getBoundingClientRect();
      if (row && tile && (tile.left < row.left || tile.right > row.right)) centre("instant");
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure, centre, value]);

  // Radio-group keys: arrows move the choice, Home/End jump to the ends; one tab stop for the whole strip.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = games.indexOf(value);
    const last = games.length - 1;
    const step: Record<string, number> = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: last };
    if (!(event.key in step)) return;
    event.preventDefault();
    const slug = games[(step[event.key] + last + 1) % (last + 1)];
    onChange(slug);
    rowRef.current?.querySelector<HTMLElement>(`[data-lb-game="${slug}"]`)?.focus();
  };

  const page = (direction: 1 | -1) => {
    const row = rowRef.current;
    row?.scrollBy?.({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  };

  // Faded edges say there is more to scroll; a mask keeps the page background showing through.
  const fade = (on: boolean) => (on ? "transparent" : "#000");
  const mask = `linear-gradient(to right, ${fade(edges.start)} 0, #000 40px, #000 calc(100% - 40px), ${fade(edges.end)} 100%)`;
  const arrow = "absolute top-[37px] z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface-deep/90 text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-surface-deep sm:top-[44px] md:flex";

  return (
    <div className={cn("relative -mx-4 sm:-mx-6", GAME_SELECTOR_HEIGHT_CLASS)} data-lb-games>
      <div
        ref={rowRef}
        onScroll={measure}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        onKeyDown={onKeyDown}
        role="radiogroup"
        aria-label={t("leaderboard.gameSelectAriaLabel")}
        className="flex h-full gap-2.5 overflow-x-auto px-4 pt-1 scrollbar-hide sm:gap-3 sm:px-6"
      >
        {games.map((slug) => {
          const on = slug === value;
          const name = gameName(slug);
          return (
            <button
              key={slug}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              data-lb-game={slug}
              onClick={() => onChange(slug)}
              className="group flex w-[104px] shrink-0 flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 sm:w-[128px]"
            >
              <GameTile
                slug={slug}
                sizes="128px"
                className={cn(
                  "w-full shrink-0 rounded-[12px] ring-2 ring-offset-2 ring-offset-surface-page transition",
                  on ? "ring-brand-yellow" : "opacity-55 ring-transparent group-hover:opacity-100",
                )}
              />
              <span
                className={cn(
                  "line-clamp-2 w-full break-words text-center font-poppins [hyphens:auto] text-[9px] font-bold uppercase leading-tight tracking-[0.02em] sm:text-[10px] sm:tracking-wide",
                  on ? "text-white" : "text-white/50 group-hover:text-white/80",
                )}
              >
                {name}
              </span>
            </button>
          );
        })}
      </div>
      {edges.start && (
        <button type="button" aria-label={t("leaderboard.gamesPrev")} onClick={() => page(-1)} className={cn(arrow, "left-2")}>
          <ChevronLeft className="size-5" />
        </button>
      )}
      {edges.end && (
        <button type="button" aria-label={t("leaderboard.gamesNext")} onClick={() => page(1)} className={cn(arrow, "right-2")}>
          <ChevronRight className="size-5" />
        </button>
      )}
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
      <GameTile slug={slug} sizes="96px" className="w-20 shrink-0 rounded-[10px] sm:w-24" />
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
