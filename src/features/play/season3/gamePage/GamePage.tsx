"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { ArrowLeft, CalendarDays, Check, Play, Swords, Users } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { GameDetailPreview } from "../GameplayPreview";
import { SkyShotGuestPage } from "./SkyShotGuestPage";
import { SkyShotDailyBoard, SkyShotStreakSummary } from "./SkyShotDailyBoard";
import { DailyMiniBoard, SeasonMiniBoard, SkyShotStreakCard } from "./GamePageDaily";
import { dailyBoardSpec } from "./dailyBoards";
import { useIsMobile } from "@/hooks/useMobile";
import { useOpenOnlineSlugs } from "@/features/online-kit/useOpenOnlineGames";
import { guestCardHref } from "@/lib/seo/public-game-links";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import type { Season3Card } from "../season3Cards";
import { useSeason3Cards } from "../useSeason3Cards";
import { gameActions, type GameAction, type GameActionKind } from "./gameActions";
import { MyKarmaCard } from "@/features/karma/KarmaCard";
import { GridGamePageExtras } from "@/features/football-grid/components/GridGamePageExtras";
import { useGridPack, withGridPack } from "@/features/football-grid/gridPacks";
import { AuctionRecord } from "@/features/auction2/components/AuctionRecord";
import { GameRecord, recordModes } from "./GameRecord";

const ICON: Record<GameActionKind, typeof Play> = { zone: Swords, online: Swords, friends: Users, daily: CalendarDays, play: Play };

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] as const },
});

/**
 * A game's own page for members (Season 3), opened from its Play card: the game's live snapshot, its name and one
 * line on how it plays, one button per way to play and the member's record. Sky Shot and Career Path also welcome guests.
 */
export function Season3GamePage({ slug }: { slug: string }) {
  const router = useRouter();
  const { locale } = useLocale();
  const authStatus = useAuthStore((state) => state.status);
  const { cards } = useSeason3Cards();
  const openOnline = useOpenOnlineSlugs();
  const phone = useIsMobile();
  const boardSpec = dailyBoardSpec(slug, locale);
  const card = cards.find((entry) => entry.slug === slug) ?? null;
  // Tic Tac Toe: "Play online" asks for the pack chosen under the buttons.
  const gridPack = useGridPack();

  const skyShot = slug === "sky-shot";
  const guestQuiz = slug === "daily-careerPath" ? guestCardHref({ slug }, locale) : null;
  const sharedPage = skyShot || !!guestQuiz;
  useEffect(() => {
    if (authStatus !== "anonymous" || sharedPage) return;
    router.replace(guestCardHref({ slug }, locale) ?? "/play");
  }, [authStatus, slug, locale, router, sharedPage]);

  // Until the session is known (and while a visitor is sent on) nothing playable shows.
  if (authStatus !== "authenticated" && !(sharedPage && authStatus === "anonymous")) return <GamePageSkeleton />;
  if (!card) return <GameNotFound />;
  if (skyShot && authStatus === "anonymous") return <SkyShotGuestPage card={card} />;
  const actions: GameAction[] = guestQuiz && authStatus === "anonymous"
    ? [{ kind: "play", href: process.env.NEXT_PUBLIC_NATIVE_APP === "1" ? new URL(guestQuiz, process.env.NEXT_PUBLIC_SITE_URL).href : guestQuiz }]
    : orderActions(gameActions(card, { openOnline })).map((action) => (card.online === "grid" && action.kind === "online" ? { ...action, href: withGridPack(action.href, gridPack) } : action));
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[calc(100dvh-4rem)]" data-game-page={card.slug}>
        <div className="relative mx-auto max-w-[1040px] px-4 pb-28 md:px-6 md:pb-14 md:pt-6 xl:px-0">
          {skyShot && phone ? (
            // Phone: the game first, then the streak, the button and today's table under each other.
            <section className="pt-1" data-game-page-hero>
              <motion.div {...rise(0)}><GameHeading card={card} titleOnly /></motion.div>
              <motion.div {...rise(0.04)} className="mt-2.5"><GameDetailPreview slug={slug} /></motion.div>
              {card.description && <motion.p {...rise(0.08)} className="mt-2.5 font-poppins text-[15px] leading-[22px] text-white/70">{card.description}</motion.p>}
              <motion.div {...rise(0.1)} className="mt-4"><SkyShotStreakCard /></motion.div>
              <motion.div {...rise(0.12)} className="mt-3"><GameActions actions={actions} /></motion.div>
              {boardSpec && <motion.div {...rise(0.14)} className="mt-7"><DailyMiniBoard spec={boardSpec} /></motion.div>}
            </section>
          ) : (
          <section className="mt-1 grid items-center gap-5 md:mt-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] md:gap-10 lg:gap-12" data-game-page-hero>
            <div className="min-w-0">
              <motion.div {...rise(0.06)}><GameHeading card={card} /></motion.div>
              <motion.div {...rise(0.12)} className="mt-4 md:mt-7"><GameActions actions={actions} /></motion.div>
              {(card.online === "ranked" || card.online === "grid" || card.online === "auction") && <MyKarmaCard className="mt-3" />}
              {card.online === "grid" && <motion.div {...rise(0.16)}><GridGamePageExtras /></motion.div>}
            </div>
            <motion.div {...rise(0)} className="min-w-0">
              <GameDetailPreview slug={slug} />
            </motion.div>
          </section>
          )}
          {skyShot && !phone && <SkyShotDailyBoard />}
          {!skyShot && boardSpec && (
            <motion.div {...rise(0.14)} className="mt-7 md:mt-10"><DailyMiniBoard spec={boardSpec} /></motion.div>
          )}
          {/* Before he plays: his win rate and the best squad he has ever built. */}
          {slug === "auction" && authStatus === "authenticated" && (
            <motion.div {...rise(0.13)} className="mt-7 empty:hidden md:mt-10"><AuctionRecord /></motion.div>
          )}
          {!skyShot && !boardSpec && (
            <motion.div {...rise(0.14)} className="mt-7 empty:hidden md:mt-10"><SeasonMiniBoard slug={card.slug} /></motion.div>
          )}
          {authStatus === "authenticated" && (
            <motion.div {...rise(0.16)} className="mt-6 empty:hidden md:mt-10">
              <GameRecord slug={card.slug} modes={recordModes(actions)} />
            </motion.div>
          )}
          {(slug === "auction" || slug === "mini-football-grid") && <GameRules game={slug === "auction" ? "auction" : "grid"} />}
        </div>
      </div>
    </MotionConfig>
  );
}

/** Playable ways first; a daily that is done moves to the end so it never takes the main button. */
function orderActions(actions: GameAction[]): GameAction[] {
  return [...actions.filter((action) => !action.done), ...actions.filter((action) => action.done)];
}

function BackLink({ iconOnly = false }: { iconOnly?: boolean }) {
  const { t } = useLocale();
  if (iconOnly) {
    return (
      <Link href="/play" data-game-page-back aria-label={t("playSeason3.gamePage.back")}
        className="-ml-2 -mt-[3px] inline-flex size-10 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 md:mt-px md:size-11">
        <ArrowLeft className="size-6 md:size-7" strokeWidth={2.25} />
      </Link>
    );
  }
  return (
    <Link href="/play" data-game-page-back
      className="-ml-1 inline-flex h-9 items-center gap-1.5 rounded-full pl-1 pr-3 font-poppins text-[13px] font-semibold text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
      <ArrowLeft className="size-4" />{t("playSeason3.gamePage.back")}
    </Link>
  );
}

function GameRules({ game }: { game: "auction" | "grid" }) {
  const { t } = useLocale();
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold uppercase">{t(`play.${game}RulesTitle` as const)}</h2>
      <ol className="mt-4 space-y-3">
        {([1, 2, 3, 4, 5, 6, 7] as const).map(n => (
          <li key={n} className="flex items-start gap-3 text-white/85">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-yellow font-bold text-black">{n}</span>
            <span>{t(`play.${game}Rule${n}` as const)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function GameHeading({ card, titleOnly = false }: { card: Season3Card; titleOnly?: boolean }) {
  return (
    <header>
      <div className="flex items-start gap-1.5">
        <BackLink iconOnly />
        <h1 className="min-w-0 flex-1 font-poppins text-[32px] font-bold leading-[1.05] tracking-[-0.02em] text-white [overflow-wrap:anywhere] md:text-[44px]">{card.title}</h1>
      </div>
      {!titleOnly && card.slug === "sky-shot" && <SkyShotStreakSummary />}
      {!titleOnly && card.description && <p className="mt-2 max-w-[44ch] font-poppins text-[15px] leading-[22px] text-white/70 md:mt-3 md:text-[16px] md:leading-[25px]">{card.description}</p>}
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
  const label = action.kind === "zone" ? (process.env.NEXT_PUBLIC_NATIVE_ZONE_RATED === "1" ? "3D · " + t("playSeason3.ranked") : "3D") : action.done ? t("playSeason3.gamePage.doneToday") : t(`playSeason3.gamePage.${action.kind}` as const);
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
        ? "min-h-[52px] py-2 text-center bg-brand-yellow text-[16px] text-black hover:brightness-105 md:h-14"
        : action.kind === "friends"
          ? "min-h-12 bg-brand-blue py-2 text-center text-[14px] leading-tight text-white hover:brightness-110"
          : "min-h-12 bg-transparent py-2 text-center text-[14px] leading-tight text-white ring-1 ring-inset ring-white/25 hover:bg-white/[0.06]")}>
      <Icon className={cn("shrink-0", primary ? "size-5" : "size-4")} strokeWidth={2.25} />{label}
    </Link>
  );
}

function GameNotFound() {
  const { t } = useLocale();
  return (
    <div className="mx-auto max-w-[1040px] px-4 md:px-6 md:pt-6 xl:px-0" data-game-page-missing>
      <BackLink />
      <p className="mt-10 text-center font-poppins text-[16px] text-white/70">{t("playSeason3.gamePage.notFound")}</p>
    </div>
  );
}

function GamePageSkeleton() {
  return (
    <div className="mx-auto max-w-[1040px] px-4 md:px-6 md:pt-6 xl:px-0">
      <BackLink />
      <div aria-hidden className="mt-4 grid items-center gap-6 md:mt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] md:gap-10 lg:gap-12">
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
