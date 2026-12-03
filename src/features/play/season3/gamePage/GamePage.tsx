"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, CalendarDays, Check, ChevronRight, Play, Swords, Users } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { SnippetStage } from "@/features/play-redesign/v2/Snippets";
import { isGameBoard, type LeaderboardMode } from "@/features/leaderboard/boards";
import { BoardContext } from "@/features/leaderboard/components/BoardContext";
import { BoardSkeleton } from "@/features/leaderboard/components/BoardSkeleton";
import type { BoardStanding } from "@/lib/domain/leaderboard";
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable";
import { UserRankStrip } from "@/features/leaderboard/components/UserRankStrip";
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
import { gameActions, gameBoard, type GameAction, type GameActionKind } from "./gameActions";

const WORLD = { kind: "global" } as const;
const BOARD_SIZE = 5;
const ICON: Record<GameActionKind, typeof Play> = { online: Swords, friends: Users, daily: CalendarDays, play: Play };

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] as const },
});

/**
 * A game's own page for members (Season 3), opened from its Play card: the game's live snapshot, its name and one
 * line on how it plays, one button per way to play and the top of its leaderboard. Guests go to the public page.
 */
export function Season3GamePage({ slug }: { slug: string }) {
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

  // Until the session is known (and while a visitor is sent on) nothing playable shows.
  if (authStatus !== "authenticated") return <GamePageSkeleton />;
  if (!card) return <GameNotFound />;
  const actions = orderActions(gameActions(card, { openOnline }));
  const board = gameBoard(card.slug, openOnline);
  const color = KIND_COLOR[card.kind];
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[calc(100dvh-4rem)]" data-game-page={card.slug}>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-surface-page/[0.88] xl:-inset-6" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] xl:-inset-x-6 xl:-top-6"
          style={{ background: `radial-gradient(55% 60% at 24% 30%, ${color}24, transparent 72%)` }} />
        <div className="relative mx-auto max-w-[1040px] px-4 pb-28 pt-3 md:px-6 md:pb-14 md:pt-6 xl:px-0">
          <BackLink />
          <section className="mt-1 grid items-center gap-5 md:mt-6 md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] md:gap-10 lg:gap-12" data-game-page-hero>
            <motion.div {...rise(0)} className="order-2 md:order-none"><Snapshot card={card} /></motion.div>
            <div className="order-1 min-w-0 md:order-none">
              <motion.div {...rise(0.06)}><GameHeading card={card} /></motion.div>
              <motion.div {...rise(0.12)} className="mt-4 md:mt-7"><GameActions actions={actions} /></motion.div>
            </div>
          </section>
          {board && (
            <motion.div {...rise(0.2)} className="mt-5 md:mt-10">
              <GameBoard slug={card.slug} board={board} />
            </motion.div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}

/** Playable ways first; a daily that is done moves to the end so it never takes the main button. */
function orderActions(actions: GameAction[]): GameAction[] {
  return [...actions.filter((action) => !action.done), ...actions.filter((action) => action.done)];
}

function BackLink() {
  const { t } = useLocale();
  return (
    <Link href="/play" data-game-page-back
      className="-ml-1 inline-flex h-9 items-center gap-1.5 rounded-full pl-1 pr-3 font-poppins text-[13px] font-semibold text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
      <ArrowLeft className="size-4" />{t("playSeason3.gamePage.back")}
    </Link>
  );
}

/** The Play card's picture at hero size: a still frame of the game that plays its clip on hover or tap. */
function Snapshot({ card }: { card: Season3Card }) {
  const { t } = useLocale();
  const reduce = useReducedMotion();
  // "auto": hovering plays it; a tap or the strip switches it on or off outright.
  const [choice, setChoice] = useState<"auto" | "on" | "off">("auto");
  const [hover, setHover] = useState(false);
  const live = !reduce && (choice === "on" || (choice === "auto" && hover));
  const toggle = () => setChoice(live ? "off" : "on");
  const color = KIND_COLOR[card.kind];
  const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute -inset-6 rounded-[40px] opacity-50 blur-3xl md:-inset-10"
        style={{ background: `radial-gradient(closest-side, ${color}66, transparent)` }} />
      <div className="relative overflow-hidden rounded-[20px] bg-surface-play-card shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] ring-2 ring-brand-blue">
        {/* Resting the mouse on it plays the clip; a tap, Enter or Space switches it on or off. */}
        <div role="button" tabIndex={reduce ? -1 : 0} aria-pressed={live} data-game-page-watch
          aria-label={reduce ? t("playSeason3.gamePage.previewLabel") : t(live ? "playSeason3.gamePage.pause" : "playSeason3.gamePage.watch")}
          onPointerEnter={(event) => { if (event.pointerType === "mouse" && canHover()) { setHover(true); setChoice((value) => (value === "off" ? "auto" : value)); } }}
          onPointerLeave={() => { setHover(false); setChoice((value) => (value === "off" ? "auto" : value)); }}
          onClick={() => !reduce && toggle()}
          onKeyDown={(event) => { if (!reduce && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); toggle(); } }}
          className={cn("focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60", !reduce && "cursor-pointer")}>
          {/* The snippet draws buttons of its own: they are a picture here, never focus or click targets. */}
          <div aria-hidden inert className="pointer-events-none">
            <SnippetStage key={live ? "live" : "still"} slug={card.slug} glow={color} frame={live ? "resume" : "still"} />
          </div>
        </div>
      </div>
    </div>
  );
}

function GameHeading({ card }: { card: Season3Card }) {
  const { t } = useLocale();
  const color = KIND_COLOR[card.kind];
  return (
    <header>
      <span className="inline-flex items-center gap-2 font-poppins text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">
        <span className="size-2 rounded-full" style={{ background: color }} />{t(KIND_LABEL_KEY[card.kind])}
      </span>
      <h1 className="mt-2 font-poppins text-[32px] font-bold leading-[1.05] tracking-[-0.02em] text-white [overflow-wrap:anywhere] md:text-[44px]">{card.title}</h1>
      {card.description && <p className="mt-2 max-w-[44ch] font-poppins text-[15px] leading-[22px] text-white/70 md:mt-3 md:text-[16px] md:leading-[25px]">{card.description}</p>}
      {card.dailyCoins != null && !card.dailyDone && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[12px] font-semibold text-white/85">
          <CoinIcon size={14} />{t("playSeason3.dailyReward", { count: card.dailyCoins })}
        </p>
      )}
    </header>
  );
}

function GameActions({ actions }: { actions: GameAction[] }) {
  const [first, ...rest] = actions;
  if (!first) return null;
  const pair = rest.length === 2;
  return (
    <div className="flex flex-col gap-2">
      <ActionButton action={first} primary={!first.done} />
      {rest.length > 0 && (
        <div className={cn("grid gap-2", pair && "grid-cols-[repeat(auto-fit,minmax(150px,1fr))]")}>
          {rest.map((action) => <ActionButton key={action.kind} action={action} primary={false} />)}
        </div>
      )}
    </div>
  );
}

function ActionButton({ action, primary }: { action: GameAction; primary: boolean }) {
  const { t, locale } = useLocale();
  const Icon = action.done ? Check : ICON[action.kind];
  const label = action.done ? t("playSeason3.gamePage.doneToday") : t(`playSeason3.gamePage.${action.kind}` as const);
  const base = "flex w-full items-center justify-center gap-2 rounded-[14px] px-4 font-poppins font-semibold transition-[background-color,filter,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page";
  if (action.done) {
    return (
      <span className={cn(base, "min-h-12 cursor-default py-2 text-[14px] text-brand-green-light ring-1 ring-inset ring-brand-green-light/25")} data-game-action={action.kind} data-done>
        <Icon className="size-4" strokeWidth={3} />{label}
      </span>
    );
  }
  return (
    // App routes read the stored language: the game opens in the language the player is reading.
    <Link href={action.href} onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} data-game-action={action.kind}
      className={cn(base, "active:scale-[0.99]", primary
        ? "h-[52px] bg-brand-yellow text-[16px] text-black hover:brightness-105 md:h-14"
        : action.kind === "friends"
          ? "min-h-12 bg-brand-blue py-2 text-center text-[14px] leading-tight text-white hover:brightness-110"
          : "min-h-12 bg-transparent py-2 text-center text-[14px] leading-tight text-white ring-1 ring-inset ring-white/25 hover:bg-white/[0.06]")}>
      <Icon className={cn("shrink-0", primary ? "size-5" : "size-4")} strokeWidth={2.25} />{label}
    </Link>
  );
}

/** The main Leaderboard's rows (Season 3 frames and figures): the top 5, your own rank strip above it, as on the Leaderboard page. */
function GameBoard({ slug, board }: { slug: string; board: LeaderboardMode }) {
  const { t } = useLocale();
  const router = useRouter();
  const { player } = usePlayer();
  const member = useAuthStore((state) => state.status) === "authenticated";
  const playerId = member ? player.id : undefined;
  const entries = useBoard(board, WORLD, playerId, undefined, true);
  const rank = useBoardRank(board, WORLD, playerId, undefined, member);
  const top = entries.data?.slice(0, BOARD_SIZE);
  const mine = rank.data?.entry ?? null;
  const standing: BoardStanding | null = rank.data
    ? { rank: rank.data.entry.rank, total: rank.data.entry.total, nextTarget: rank.data.nextTarget, topTenSlot: null, topTenGap: null }
    : null;
  const unit = board === "auction" ? t("leaderboard.colAP") : board === "ticTacToe" ? t("leaderboard.colTP") : t("leaderboard.colRP");
  const open = (userId: string) => {
    const nickname = top?.find((entry) => entry.id === userId)?.username ?? (mine?.id === userId ? mine.username : undefined);
    router.push(`/profile/${profileHandle(userId, nickname)}`);
  };
  return (
    <section aria-labelledby="game-board-title" data-game-page-board={board}>
      <div className="mb-2 flex items-center justify-between gap-3 pl-1">
        <h2 id="game-board-title" className="font-poppins text-[20px] font-bold tracking-[-0.01em] text-white md:text-[22px]">{t("playSeason3.gamePage.board")}</h2>
        <Link href={`/leaderboard?game=${encodeURIComponent(slug)}`}
          className="inline-flex h-11 shrink-0 items-center gap-0.5 font-poppins text-[13px] font-semibold text-white/60 transition-colors hover:text-white">
          {t("playSeason3.gamePage.fullBoard")}<ChevronRight className="size-4" />
        </Link>
      </div>
      {member && rank.isSuccess && (
        <div className="mb-4 space-y-2" data-game-page-mine>
          {mine
            ? (
              <>
                <UserRankStrip userEntry={mine} pointsUnit={unit} hideTier={board !== "ranked" && !isGameBoard(board)} />
                <BoardContext kind="global" value={null} standing={standing} pointsUnit={unit} />
              </>
            )
            : (
              <div className="rounded-[10px] border-2 border-white/10 px-4 py-4 text-center" data-game-page-unranked>
                <p className="font-fun text-xs font-black uppercase tracking-wide text-white/60">{t("playSeason3.gamePage.notRanked")}</p>
              </div>
            )}
        </div>
      )}
      {!top && entries.isError ? (
        <div className="rounded-[10px] border-2 border-brand-red-soft/40 bg-brand-red-soft/10 px-4 py-6 text-center">
          <p className="font-fun text-sm font-black uppercase tracking-wide text-brand-red-soft">{t("leaderboard.loadFailed")}</p>
        </div>
      ) : !top ? (
        <BoardSkeleton withPodium={false} />
      ) : top.length === 0 ? (
        <div className="rounded-[10px] border-2 border-white/10 px-4 py-8 text-center">
          <p className="font-fun text-sm font-black uppercase tracking-wide text-white/60">{t("leaderboard.boardEmpty")}</p>
        </div>
      ) : (
        <LeaderboardTable entries={top} currentUserId={playerId} onEntryClick={open} pointsLabel={unit} />
      )}
    </section>
  );
}

function GameNotFound() {
  const { t } = useLocale();
  return (
    <div className="mx-auto max-w-[1040px] px-4 pt-3 md:px-6 md:pt-6 xl:px-0" data-game-page-missing>
      <BackLink />
      <p className="mt-10 text-center font-poppins text-[16px] text-white/70">{t("playSeason3.gamePage.notFound")}</p>
    </div>
  );
}

function GamePageSkeleton() {
  return (
    <div className="mx-auto max-w-[1040px] px-4 pt-3 md:px-6 md:pt-6 xl:px-0">
      <BackLink />
      <div aria-hidden className="mt-4 grid items-center gap-6 md:mt-6 md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] md:gap-10 lg:gap-12">
        <div className="aspect-[16/10] animate-pulse rounded-[20px] bg-white/[0.04]" />
        <div className="space-y-3">
          <div className="h-3 w-32 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-4 w-full animate-pulse rounded bg-white/[0.04]" />
          <div className="mt-6 h-14 animate-pulse rounded-[14px] bg-white/[0.06]" />
        </div>
      </div>
    </div>
  );
}
