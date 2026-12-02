"use client";

import { useEffect } from "react";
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
import { gameActions, gameBoard, type GameAction, type GameActionKind } from "./gameActions";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const WORLD = { kind: "global" } as const;

const ICON: Record<GameActionKind, typeof Play> = { online: Swords, friends: Users, daily: CalendarDays, play: Play };

/**
 * A game's own page for members (Season 3), opened from its Play card instead of a dialog: the game's art and name,
 * one button per way to play (online, with friends, today's daily or a solo game) and its leaderboard. Guests keep
 * the public page (or the Play page).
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

  if (!card) {
    return <GameNotFound />;
  }
  const actions = gameActions(card, { openOnline });
  const board = gameBoard(card.slug, openOnline);
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-3 md:px-6 md:pt-6 xl:px-0" data-game-page={card.slug}>
      <BackLink />
      <div className={cn("mt-3 grid items-start gap-5 md:gap-6", board ? "md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" : "mx-auto max-w-[560px]")}>
        <GameHero card={card} actions={actions} />
        {board && <GameBoard slug={card.slug} board={board} />}
      </div>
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

function GameBoard({ slug, board }: { slug: string; board: LeaderboardMode }) {
  const { t } = useLocale();
  const router = useRouter();
  const { player } = usePlayer();
  const member = useAuthStore((state) => state.status) === "authenticated";
  const playerId = member ? player.id : undefined;
  const entries = useBoard(board, WORLD, playerId, undefined, true);
  const rank = useBoardRank(board, WORLD, playerId, undefined, member);
  const top = entries.data?.slice(0, 10);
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
      {top ? <LeaderboardTable entries={top} currentUserId={playerId} onEntryClick={open} pointsLabel={pointsUnit} /> : <div className="h-80 animate-pulse rounded-[18px] bg-white/[0.04]" aria-hidden />}
    </section>
  );
}
