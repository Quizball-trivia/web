"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { colors } from "@/lib/colors";
import { useAuthStore } from "@/stores/auth.store";
import { demoText, findDemoMode } from "@/features/demos/demoModes";
import { isAuctionCardEnabled, isTicTacToeEnabled } from "@/lib/features/playModes";
import { SEASON_3_ENABLED } from "@/lib/config";
import { PlayAnnouncements } from "@/features/play/PlayAnnouncements";
import { usePlayOrder } from "@/features/play/PlayOrderProvider";
import { usePlayCardModals } from "@/features/play/PlayCardModals";
import { useOnlineGameDialog } from "@/features/online-kit/OnlineGameDialog";
import { usePlayModeFlows } from "@/features/play/usePlayModeFlows";
import type { ModeSelectionScreenProps } from "@/features/play/ModeSelectionScreen";
import {
  DAILY_CHALLENGE_MODES,
  PLAY_WITH_COINS_MODES,
  inOrder,
  matchesSearch,
  useDailyCompletion,
  useUnlockInLabel,
} from "@/features/play/playCards";
import { GAME_KINDS, KIND_COLOR, KIND_LABEL_KEY, isQuick, isSolo, playsWithFriends, type GameKind } from "./gameKinds";
import { buildSeason3Cards, coinsLeftToday, type OnlineCardInput, type OnlineModeId, type PageCardInput, type Season3Card } from "./season3Cards";
import { Season3GameCard, type CardEnv } from "./Season3Card";
import { TodayBar } from "./TodayBar";
import { HOT_ROW_SIZE, HotGames } from "./HotGames";
import { HOT_GAME_SLUGS } from "@/features/play/playCatalog";
import { useDailyStreak } from "./dailyStreak";
import { useRewardsState } from "@/features/rewards/useRewards";
import { MatchdayStrip } from "@/features/rewards/MatchdayStrip";
import { TodayStrip } from "./today/TodayStrip";
import { buildTodayModel } from "./today/todayModel";
import { useTodayVariant } from "./today/useTodayVariant";
import { useFavourites } from "./useFavourites";
import { setCardArt, useCardArt } from "./cardArt";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;
const GRID = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4";

/** Chips: how you want to play right now. The sections below are what kind of game it is. */
type QuickFilter = "quick" | "dailies" | "solo" | "friends" | "new";
type Filter = "all" | "fav" | QuickFilter;
const QUICK_FILTERS: readonly QuickFilter[] = ["quick", "dailies", "solo", "friends", "new"];
const FILTER_COLOR: Record<QuickFilter, string> = {
  quick: colors.orange.base,
  dailies: colors.blue.base,
  solo: colors.purple.base,
  friends: colors.green.base,
  new: colors.red.mid,
};
function inQuickFilter(card: Season3Card, filter: QuickFilter): boolean {
  if (filter === "quick") return isQuick(card.slug);
  if (filter === "dailies") return card.group === "daily" && !card.dailyDone;
  if (filter === "solo") return isSolo(card.slug);
  if (filter === "friends") return playsWithFriends(card.slug);
  return card.isNew;
}

function Heading({ children, count, dot, right }: { children: ReactNode; count?: number; dot?: string; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-[15px] uppercase text-white md:text-lg" style={poppins}>
        {dot && <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: dot }} />}
        <span className="min-w-0">{children}</span>
        {count !== undefined && <span className="font-poppins text-xs text-white/35">{count}</span>}
      </h2>
      {right}
    </div>
  );
}

/** Season 3 Play page: today bar, search + kind filters, favourites, then every game grouped by kind. */
export function Season3Play({ playHomeNotice, beforeFooter, adSlot, ...flowOptions }: ModeSelectionScreenProps) {
  const { t, locale } = useLocale();
  const flows = usePlayModeFlows(flowOptions);
  const { isGuest, dailyChallenges, completedByType, isDailyCompleted, dailyTotal, dailyDone } = useDailyCompletion();
  const unlockLabel = useUnlockInLabel();
  const { openMode, modals: cardModals } = usePlayCardModals({ completedByType, unlockLabel });
  const onlineDialog = useOnlineGameDialog();
  const canUseDevReset = useAuthStore((state) => state.user?.role) === "admin";
  const playedToday = isGuest || dailyChallenges.length === 0 ? null : dailyChallenges.some((challenge) => challenge.completedToday);
  const dailyStreak = useDailyStreak(playedToday);
  // Season 3 rewards: one streak number everywhere (the Matchday streak); legacy daily coins are off with them.
  const rewards = useRewardsState();
  const streak = rewards ? rewards.streak.days : dailyStreak;
  const todayVariant = useTodayVariant();
  const { favs, toggle } = useFavourites();
  const art = useCardArt();
  const playOrder = usePlayOrder();

  const cards = useMemo(() => {
    const codenames = findDemoMode("football-codenames");
    const online: OnlineCardInput[] = [
      { id: "ranked", title: t("playSeason3.quizMatch"), description: t("playSeason3.quizMatchDescription") },
      ...(isTicTacToeEnabled ? [{ id: "grid" as const, title: t("play.footballGridTitle"), description: t("play.gridRulesDescription") }] : []),
      { id: "codenames", title: t("play.codenamesTitle"), description: codenames ? demoText(codenames.description, locale) : t("play.codenamesSubtitle") },
      ...(isAuctionCardEnabled ? [{ id: "auction" as const, title: t("play.auctionTitle"), description: t("play.auctionRulesDescription") }] : []),
    ];
    // Season 3's new games, both against the computer: Football Treble and Football Chess.
    const pages: PageCardInput[] = SEASON_3_ENABLED ? [
      { slug: "football-treble", title: t("playSeason3.treble.title"), description: t("playSeason3.treble.description"), href: "/football-treble" },
      { slug: "football-chess", title: t("playSeason3.chess.title"), description: t("playSeason3.chess.description"), href: "/football-chess" },
    ] : [];
    const rewardByType = new Map(dailyChallenges.map((challenge) => [challenge.challengeType, challenge.coinReward]));
    return buildSeason3Cards({
      online,
      pages,
      dailyModes: inOrder(DAILY_CHALLENGE_MODES, playOrder.daily),
      coinModes: inOrder(PLAY_WITH_COINS_MODES, playOrder.coins),
      newSlugs: playOrder.newSlugs,
      locale,
      isDailyCompleted,
      coinRewardFor: (mode) => (isGuest || !mode.dailyType ? undefined : rewardByType.get(mode.dailyType)),
    });
    // isDailyCompleted is rebuilt every render from completedByType.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, locale, playOrder, dailyChallenges, completedByType, isGuest]);

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeSearch = () => { setQuery(""); setSearchOpen(false); };
  const [filter, setFilter] = useState<Filter>("all");

  const kindLabel = (kind: GameKind) => t(KIND_LABEL_KEY[kind]);
  const searched = cards.filter((card) => matchesSearch([...card.searchTexts, kindLabel(card.kind)], query));
  const inFilter = (card: Season3Card, id: Filter) => id === "all" || (id === "fav" ? favs.includes(card.slug) : inQuickFilter(card, id));
  const results = searched.filter((card) => inFilter(card, filter));
  const filtering = query.trim().length > 0 || filter !== "all";
  const kinds = GAME_KINDS.filter((kind) => cards.some((card) => card.kind === kind));
  const hotCards = (playOrder.hot ?? HOT_GAME_SLUGS)
    .map((slug) => cards.find((card) => card.slug === slug))
    .filter((card): card is Season3Card => Boolean(card))
    .slice(0, HOT_ROW_SIZE);
  const favCards = favs.map((slug) => cards.find((card) => card.slug === slug)).filter((card): card is Season3Card => Boolean(card));

  const openOnline = (id: OnlineModeId) => {
    if (id === "ranked") flows.openRankedFlow();
    else if (id === "friendly") flows.openFriendly();
    else if (id === "grid") flows.openGridCard();
    else if (id === "auction") flows.openAuctionCard();
    else flows.openCodenamesCard();
  };
  // An online game's card (its ranked queue is open) opens the shared ranked dialog; guests keep today's routes.
  const openCardMode = (slug: string) => (onlineDialog.slugs.has(slug) ? onlineDialog.open(slug) : openMode(slug));
  const env: CardEnv = {
    isGuest, favs, onToggleFav: toggle, onOpenOnline: openOnline, onOpenMode: openCardMode, unlockLabel, showDevReset: canUseDevReset, art,
    ...(isGuest ? {} : { onlineDialogSlugs: onlineDialog.slugs }),
  };
  const grid = (list: Season3Card[], key: string) => (
    <div className={GRID}>{list.map((card) => <Season3GameCard key={`${key}-${card.slug}`} card={card} env={env} />)}</div>
  );

  const chips: Array<{ id: Filter; label: ReactNode; color: string | null; count: number }> = [
    { id: "all", label: t("playSeason3.all"), color: null, count: searched.length },
    { id: "fav", label: <><span aria-hidden style={{ color: filter === "fav" ? undefined : colors.yellow.base }}>★</span> {t("playSeason3.favourites")}</>, color: null, count: searched.filter((card) => favs.includes(card.slug)).length },
    ...QUICK_FILTERS.map((id) => ({ id, label: t(`playSeason3.filter.${id}` as const), color: FILTER_COLOR[id], count: searched.filter((card) => inQuickFilter(card, id)).length })),
  ];
  const searchLabel = t("playSeason3.searchPlaceholder");

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-2 md:px-6 md:pt-4 xl:px-0" data-play-season3>
      {playHomeNotice}
      <PlayAnnouncements />
      <div className="mt-2">
        {todayVariant ? (
          <TodayStrip variant={todayVariant} model={buildTodayModel({ isGuest, rewards, fallbackStreak: dailyStreak, dailyDone, dailyTotal })} />
        ) : (
          <>
            <TodayBar isGuest={isGuest} streak={streak} dailyDone={dailyDone} dailyTotal={dailyTotal} coinsLeft={isGuest || rewards ? null : coinsLeftToday(cards)} />
            {rewards && <MatchdayStrip state={rewards} className="mt-2" />}
          </>
        )}
      </div>

      {/* Search icon that slides open, next to the filter chips; sticks under the top of the scroll area. */}
      <div className="sticky top-0 z-30 -mx-4 mt-2 flex items-center gap-2 bg-surface-page/85 px-4 py-2 backdrop-blur-md md:-mx-6 md:px-6 xl:mx-0 xl:px-0">
        <div className="flex shrink-0 items-center">
          <button type="button" aria-label={searchOpen ? t("common.close") : searchLabel} aria-expanded={searchOpen} data-play-search-toggle
            onClick={() => { if (searchOpen) closeSearch(); else { setSearchOpen(true); requestAnimationFrame(() => inputRef.current?.focus()); } }}
            className={cn("relative z-10 flex size-9 items-center justify-center rounded-full transition-colors", searchOpen ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]")}>
            {searchOpen ? <X className="size-4" /> : <Search className="size-4" />}
          </button>
          <AnimatePresence initial={false}>
            {searchOpen && (
              <motion.div key="field" initial={{ width: 0, opacity: 0 }} animate={{ width: "min(260px, 55vw)", opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 36 }} className="overflow-hidden">
                <input ref={inputRef} type="text" value={query} onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Escape") closeSearch(); }}
                  placeholder={searchLabel} aria-label={searchLabel} data-play-search
                  className="ml-2 h-9 w-full rounded-full border-none bg-brand-blue px-4 font-poppins text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="-mr-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto pr-4 scrollbar-hide md:mr-0 md:pr-0">
          {chips.map((chip) => {
            const on = filter === chip.id;
            return (
              <button key={chip.id} type="button" aria-pressed={on} data-play-filter={chip.id}
                onClick={() => setFilter(on && chip.id !== "all" ? "all" : chip.id)}
                className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide transition-colors md:text-xs",
                  on ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/60 hover:bg-white/[0.12]")}>
                {chip.color && <span className="size-2 rounded-full" style={{ backgroundColor: chip.color }} />}
                {chip.label}
                <span className={on ? "text-black/50" : "text-white/35"}>{chip.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 space-y-6 md:space-y-8">
        {filtering ? (
          <section>
            <Heading count={results.length}>
              {query.trim() ? t("playSeason3.results") : filter === "fav" ? t("playSeason3.favourites") : t(`playSeason3.filter.${filter as QuickFilter}` as const)}
            </Heading>
            {results.length ? grid(results, "results") : (
              <p className="rounded-[12px] bg-white/[0.04] px-4 py-10 text-center font-poppins text-sm text-white/55">
                {filter === "fav" && !query.trim() ? t("playSeason3.noFavourites") : t("playSeason3.noMatches", { query: query.trim() })}
              </p>
            )}
          </section>
        ) : (
          <>
            <HotGames cards={hotCards} env={env} />
            <section data-play-section="fav">
              <Heading right={<span className="shrink-0 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/40">{t("playSeason3.pinHint")}</span>}>
                <span aria-hidden className="text-brand-yellow">★</span> {t("playSeason3.favourites")}
              </Heading>
              {favCards.length ? grid(favCards, "fav") : (
                <p className="rounded-[12px] border border-dashed border-white/15 px-4 py-5 text-center font-poppins text-xs text-white/50">{t("playSeason3.favouritesHint")}</p>
              )}
            </section>
            {kinds.map((kind) => {
              const list = cards.filter((card) => card.kind === kind);
              return (
                <section key={kind} data-play-section={kind}>
                  <Heading dot={KIND_COLOR[kind]} count={list.length}>{kindLabel(kind)}</Heading>
                  {grid(list, kind)}
                </section>
              );
            })}
          </>
        )}
      </div>

      {flows.modals}
      {cardModals}
      {onlineDialog.dialog}
      {process.env.NODE_ENV !== "production" && (
        <button type="button" data-play-art-toggle onClick={() => setCardArt(art === "snapshot" ? "icon" : "snapshot")}
          className="fixed bottom-20 right-3 z-40 rounded-full bg-black/75 px-3 py-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white ring-1 ring-white/20 backdrop-blur md:bottom-4">
          Cards: {art === "snapshot" ? "game snapshot" : "icon art"} ⇄
        </button>
      )}
      {beforeFooter}
      {!flows.rankedDemoOpen && adSlot}
      <SiteFooter />
    </div>
  );
}
