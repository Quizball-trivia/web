"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Check, ChevronRight, Play, Swords, Users } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable";
import { UserRankStrip } from "@/features/leaderboard/components/UserRankStrip";
import { isGameBoard, type LeaderboardMode } from "@/features/leaderboard/boards";
import { useOpenOnlineSlugs } from "@/features/online-kit/useOpenOnlineGames";
import { guestCardHref } from "@/lib/seo/public-games";
import { profileHandle } from "@/lib/hooks/useProfileNavigation";
import { useBoard, useBoardRank } from "@/lib/queries/leaderboard.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { KIND_COLOR, KIND_LABEL_KEY } from "../gameKinds";
import type { Season3Card } from "../season3Cards";
import { useSeason3Cards } from "../useSeason3Cards";
import { GAME_PAGE_LAYOUTS, gameActions, gameBoard, gamePagePath, type GameAction, type GameActionKind, type GamePageLayout } from "./gameActions";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const WORLD = { kind: "global" } as const;

const ICON: Record<GameActionKind, typeof Play> = { online: Swords, friends: Users, daily: CalendarDays, play: Play };

/**
 * A game's own page for members (Season 3), opened from its Play card instead of a dialog: the game's art and name,
 * one button per way to play (online, with friends, today's daily or a solo game) and its leaderboard. Guests keep
 * the public page (or the Play page).
 */
export function Season3GamePage({ slug, layout = "card" }: { slug: string; layout?: GamePageLayout }) {
  const router = useRouter();
  const { locale } = useLocale();
  const authStatus = useAuthStore((state) => state.status);
  const { cards } = useSeason3Cards();
  const openOnline = useOpenOnlineSlugs();
  const card = cards.find((entry) => entry.slug === slug) ?? null;

  useEffect(() => {
    if (authStatus !== "anonymous") return;
    router.replace(guestCardHref({ slug }, locale) ?? "/play");
  }, [authStatus, slug, locale, router]);

  if (!card) {
    return <GameNotFound />;
  }
  const actions = gameActions(card, { openOnline });
  const board = gameBoard(card.slug, openOnline);
  const View = LAYOUT_VIEW[layout];
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-3 md:px-6 md:pt-6 xl:px-0" data-game-page={card.slug} data-game-page-layout={layout}>
      <BackLink />
      <View card={card} actions={actions} board={board} />
      {process.env.NODE_ENV !== "production" && <LayoutSwitch slug={card.slug} layout={layout} />}
    </div>
  );
}

interface ViewProps {
  card: Season3Card;
  actions: GameAction[];
  board: LeaderboardMode | null;
}

/** 1 · Card: the game card with stacked buttons, the table beside it. */
function CardView({ card, actions, board }: ViewProps) {
  return (
    <div className={cn("mt-3 grid items-start gap-5 md:gap-6", board ? "md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" : "mx-auto max-w-[560px]")}>
      <GameHero card={card} actions={actions} />
      {board && <GameBoard slug={card.slug} board={board} />}
    </div>
  );
}

/** 2 · Banner: a wide picture with the name on it, the buttons in one row under it, the table full width. */
function BannerView({ card, actions, board }: ViewProps) {
  const { t } = useLocale();
  return (
    <div className="mt-3">
      <section className="relative overflow-hidden rounded-[22px] ring-1 ring-white/10" data-game-page-hero>
        <ArtPanel slug={card.slug} className="aspect-[16/11] w-full md:aspect-[21/7]" artClassName="size-[50%] -translate-y-[16%] md:size-[78%] md:translate-x-[24%] md:translate-y-0" sizes="(min-width: 768px) 1100px, 100vw" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent md:bg-gradient-to-r md:from-black/70 md:via-black/20" />
        <div className="absolute inset-x-0 bottom-0 p-5 md:inset-y-0 md:right-auto md:flex md:max-w-[55%] md:flex-col md:justify-end md:p-8">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em] md:text-[11px]" style={{ color: KIND_COLOR[card.kind] }}>{t(KIND_LABEL_KEY[card.kind])}</span>
          <h1 className="mt-1 text-[30px] uppercase leading-none text-white [overflow-wrap:anywhere] md:text-[52px]" style={poppins}>{card.title}</h1>
        </div>
      </section>
      <div className="mt-4 grid gap-2 md:flex md:gap-3">
        {actions.map((action, index) => (
          <div key={action.kind} className="md:min-w-0 md:flex-1 md:[&>*]:h-14"><ActionButton action={action} primary={index === 0} /></div>
        ))}
      </div>
      {board && <div className="mt-8"><GameBoard slug={card.slug} board={board} /></div>}
    </div>
  );
}

const TILE: Record<GameActionKind, string> = {
  online: "bg-brand-yellow text-black",
  friends: "bg-brand-green text-white",
  daily: "bg-brand-blue text-white",
  play: "bg-brand-blue text-white",
};

/** 3 · Tiles: a small title row, one big coloured tile per way to play, the top 5 under them. */
function TilesView({ card, actions, board }: ViewProps) {
  const { t, locale } = useLocale();
  return (
    <div className="mx-auto mt-3 max-w-[880px]">
      <header className="flex items-center gap-4" data-game-page-hero>
        <ArtPanel slug={card.slug} className="size-[76px] shrink-0 overflow-hidden rounded-[18px] md:size-[96px]" artClassName="size-[82%]" sizes="96px" />
        <div className="min-w-0">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: KIND_COLOR[card.kind] }}>{t(KIND_LABEL_KEY[card.kind])}</span>
          <h1 className="mt-1 text-[26px] uppercase leading-none text-white [overflow-wrap:anywhere] md:text-[38px]" style={poppins}>{card.title}</h1>
        </div>
      </header>
      <div className={cn("mt-5 grid gap-3", actions.length > 1 && "grid-cols-2", actions.length > 2 && "md:grid-cols-3")}>
        {actions.map((action, index) => {
          const Icon = action.done ? Check : ICON[action.kind];
          const label = action.done ? t("playSeason3.gamePage.doneToday") : t(`playSeason3.gamePage.${action.kind}` as const);
          const body = (
            <>
              <Icon className="size-8 md:size-10" strokeWidth={action.done ? 3 : 2} />
              <span className="text-center text-[13px] uppercase leading-tight tracking-wide md:text-[15px]" style={poppins}>{label}</span>
            </>
          );
          const tile = cn("flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-[20px] px-3 md:aspect-[5/3]", actions.length % 2 === 1 && index === 0 && actions.length > 1 && "col-span-2 aspect-[8/3] md:col-span-1 md:aspect-[5/3]");
          return action.done ? (
            <span key={action.kind} className={cn(tile, "bg-white/[0.05] text-brand-green-light")} data-game-action={action.kind} data-done>{body}</span>
          ) : (
            <Link key={action.kind} href={action.href} onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} data-game-action={action.kind}
              className={cn(tile, TILE[action.kind], "transition-[filter] hover:brightness-110")}>{body}</Link>
          );
        })}
      </div>
      {board && <div className="mt-8"><GameBoard slug={card.slug} board={board} limit={5} /></div>}
    </div>
  );
}

/** 4 · Launcher: a tall picture with the name on it; beside it the ways to play as rows and a short table. */
function LauncherView({ card, actions, board }: ViewProps) {
  const { t, locale } = useLocale();
  return (
    <div className="mt-3 grid items-start gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-8">
      <section className="relative overflow-hidden rounded-[22px] ring-1 ring-white/10" data-game-page-hero>
        <ArtPanel slug={card.slug} className="aspect-[16/11] w-full md:aspect-[4/5]" artClassName="size-[50%] -translate-y-[16%] md:size-[62%] md:-translate-y-[8%]" sizes="(min-width: 768px) 480px, 100vw" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em] md:text-[11px]" style={{ color: KIND_COLOR[card.kind] }}>{t(KIND_LABEL_KEY[card.kind])}</span>
          <h1 className="mt-1 text-[30px] uppercase leading-none text-white [overflow-wrap:anywhere] md:text-[44px]" style={poppins}>{card.title}</h1>
        </div>
      </section>
      <div className="min-w-0">
        <div className="overflow-hidden rounded-[20px] bg-surface-deep ring-1 ring-white/10">
          {actions.map((action, index) => {
            const Icon = action.done ? Check : ICON[action.kind];
            const label = action.done ? t("playSeason3.gamePage.doneToday") : t(`playSeason3.gamePage.${action.kind}` as const);
            const row = cn("flex items-center gap-4 px-4 py-4 md:px-5 md:py-5", index > 0 && "border-t border-white/[0.06]");
            const badge = (
              <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-[14px] md:size-12", action.done ? "bg-white/[0.06] text-brand-green-light" : TILE[action.kind])}>
                <Icon className="size-5 md:size-6" strokeWidth={action.done ? 3 : 2} />
              </span>
            );
            const text = <span className={cn("min-w-0 flex-1 truncate text-[15px] uppercase tracking-wide md:text-[17px]", action.done ? "text-white/50" : "text-white")} style={poppins}>{label}</span>;
            return action.done ? (
              <span key={action.kind} className={row} data-game-action={action.kind} data-done>{badge}{text}</span>
            ) : (
              <Link key={action.kind} href={action.href} onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} data-game-action={action.kind}
                className={cn(row, "transition-colors hover:bg-white/[0.05]")}>
                {badge}{text}<ChevronRight className="size-5 text-white/40" />
              </Link>
            );
          })}
        </div>
        {board && <div className="mt-6"><GameBoard slug={card.slug} board={board} limit={5} compact /></div>}
      </div>
    </div>
  );
}

const LAYOUT_VIEW: Record<GamePageLayout, (props: ViewProps) => ReactNode> = { card: CardView, banner: BannerView, tiles: TilesView, launcher: LauncherView };

/** Dev only: flip between the layouts (?layout=) to compare them. */
function LayoutSwitch({ slug, layout }: { slug: string; layout: GamePageLayout }) {
  return (
    <div className="fixed bottom-20 right-3 z-40 flex items-center gap-1 rounded-full bg-black/80 p-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white ring-1 ring-white/20 backdrop-blur md:bottom-4" data-game-page-layouts>
      <span className="px-2 text-white/60">Layout</span>
      {GAME_PAGE_LAYOUTS.map((id, index) => (
        <Link key={id} href={`${gamePagePath(slug)}?layout=${id}`} replace scroll={false}
          className={cn("rounded-full px-2.5 py-1", id === layout ? "bg-brand-yellow text-black" : "hover:bg-white/10")}>{index + 1} {id}</Link>
      ))}
    </div>
  );
}

function BackLink() {
  const { t } = useLocale();
  return (
    <Link href="/play" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.07] pl-2.5 pr-3.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/75 transition-colors hover:bg-white/[0.12] hover:text-white" data-game-page-back>
      <ArrowLeft className="size-4" />{t("playSeason3.gamePage.back")}
    </Link>
  );
}

function GameNotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:px-6 xl:px-0">
      <BackLink />
      <div className="mt-6 h-64 animate-pulse rounded-[22px] bg-white/[0.04]" aria-hidden />
    </div>
  );
}

function GameHero({ card, actions }: { card: Season3Card; actions: GameAction[] }) {
  const { t } = useLocale();
  return (
    <section className="overflow-hidden rounded-[22px] bg-surface-deep ring-1 ring-white/10" data-game-page-hero>
      <ArtPanel slug={card.slug} className="aspect-[16/9] w-full" artClassName="size-[64%]" sizes="(min-width: 768px) 520px, 100vw" />
      <div className="p-5 md:p-6">
        <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: KIND_COLOR[card.kind] }}>{t(KIND_LABEL_KEY[card.kind])}</span>
        <h1 className="mt-1 text-[28px] uppercase leading-none text-white [overflow-wrap:anywhere] md:text-[34px]" style={poppins}>{card.title}</h1>
        <div className="mt-5 flex flex-col gap-2">
          {actions.map((action, index) => <ActionButton key={action.kind} action={action} primary={index === 0} />)}
        </div>
      </div>
    </section>
  );
}

function ActionButton({ action, primary }: { action: GameAction; primary: boolean }) {
  const { t, locale } = useLocale();
  const Icon = action.done ? Check : ICON[action.kind];
  const label = action.done ? t("playSeason3.gamePage.doneToday") : t(`playSeason3.gamePage.${action.kind}` as const);
  const tone = primary && !action.done ? "h-14 bg-brand-yellow text-[15px] text-black hover:brightness-105" : "h-12 bg-white/[0.08] text-[13px] text-white hover:bg-white/[0.12]";
  const base = "flex w-full items-center justify-center gap-2 rounded-[14px] uppercase tracking-wide transition-[filter,background-color]";
  if (action.done) {
    return (
      <span className={cn(base, "h-12 cursor-default bg-white/[0.05] text-[13px] text-brand-green-light")} style={poppins} data-game-action={action.kind} data-done>
        <Icon className="size-4" strokeWidth={3} />{label}
      </span>
    );
  }
  return (
    // App routes read the stored language: the game opens in the language the player is reading.
    <Link href={action.href} onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} className={cn(base, tone)} style={poppins} data-game-action={action.kind}>
      <Icon className={primary ? "size-5" : "size-4"} />{label}
    </Link>
  );
}

function GameBoard({ slug, board, limit = 10, compact = false }: { slug: string; board: LeaderboardMode; limit?: number; compact?: boolean }) {
  const { t } = useLocale();
  const router = useRouter();
  const { player } = usePlayer();
  const member = useAuthStore((state) => state.status) === "authenticated";
  const playerId = member ? player.id : undefined;
  const entries = useBoard(board, WORLD, playerId, undefined, true);
  const rank = useBoardRank(board, WORLD, playerId, undefined, member);
  const top = entries.data?.slice(0, limit);
  const mine = top?.find((entry) => entry.isCurrentUser || entry.id === playerId) ?? rank.data?.entry ?? null;
  const pointsUnit = board === "auction" ? t("leaderboard.colAP") : board === "ticTacToe" ? t("leaderboard.colTP") : t("leaderboard.colRP");
  const open = (userId: string) => {
    const nickname = top?.find((entry) => entry.id === userId)?.username;
    router.push(`/profile/${profileHandle(userId, nickname)}`);
  };
  return (
    <section aria-label={t("playSeason3.gamePage.board")} data-game-page-board={board}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-[18px] uppercase text-white md:text-[20px]" style={poppins}>{t("playSeason3.gamePage.board")}</h2>
        <Link href={`/leaderboard?game=${encodeURIComponent(slug)}`} className="inline-flex items-center font-poppins text-[11px] font-bold uppercase tracking-wide text-brand-yellow hover:underline">
          {t("playSeason3.gamePage.fullBoard")}<ChevronRight className="size-3.5" />
        </Link>
      </div>
      {mine && <div className="mb-3"><UserRankStrip userEntry={mine} pointsUnit={pointsUnit} hideTier={board !== "ranked" && !isGameBoard(board)} /></div>}
      {top ? <LeaderboardTable entries={top} currentUserId={playerId} onEntryClick={open} pointsLabel={pointsUnit} compact={compact} /> : <div className="h-80 animate-pulse rounded-[18px] bg-white/[0.04]" aria-hidden />}
    </section>
  );
}
