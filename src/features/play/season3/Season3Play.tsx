"use client";

import { type ReactNode } from "react";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { PlayAnnouncements } from "@/features/play/PlayAnnouncements";
import { usePlayCardModals } from "@/features/play/PlayCardModals";
import { useOnlineGameDialog } from "@/features/online-kit/OnlineGameDialog";
import { usePlayModeFlows } from "@/features/play/usePlayModeFlows";
import type { ModeSelectionScreenProps } from "@/features/play/ModeSelectionScreen";
import { useUnlockInLabel } from "@/features/play/playCards";
import { type OnlineModeId, type Season3Card } from "./season3Cards";
import { useSeason3Cards } from "./useSeason3Cards";
import { Season3GameCard, type CardEnv } from "./Season3Card";
import { HotGames } from "./HotGames";
import { DailyChallengeCard, FriendsCard } from "./PriorityCards";
import { layoutPlayCards } from "./playLayout";
import { useRewardsState } from "@/features/rewards/useRewards";
import { StreakStrip } from "./StreakStrip";
import { StreakNotices } from "@/features/streaks/StreakNotices";
import { openStreakSheet } from "@/features/streaks/streakSheetStore";
import { isStreakState, type RewardsState } from "@/features/rewards/rewards.api";
import { useFavourites } from "./useFavourites";
import { setCardArt, useCardArt } from "./cardArt";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 600 } as const;
const GRID = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4";

function Heading({ children, count, right }: { children: ReactNode; count?: number; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-[15px] uppercase text-white md:text-lg" style={poppins}>
        <span className="min-w-0">{children}</span>
        {count !== undefined && <span className="font-poppins text-xs text-white/35">{count}</span>}
      </h2>
      {right}
    </div>
  );
}

/**
 * Only the streak and its one rule (owner 12-04): no Matchday calendar, dailies or first-play counts here. Without the
 * rewards state (guests, rewards off, an error) there is no strip: the legacy daily streak never stands in for it.
 */
export function PlayStreak({ rewards }: { rewards: RewardsState | null }) {
  if (!rewards) return null;
  const full = isStreakState(rewards.streak);
  return (
    <>
      <StreakStrip
        days={rewards.streak.days}
        wonToday={!!rewards.streak.countedToday}
        rule={rewards.streak.rule}
        onOpen={full ? (el) => openStreakSheet("view", el) : undefined}
      />
      {full && <div className="mt-2 empty:hidden"><StreakNotices streak={rewards.streak} /></div>}
    </>
  );
}

/**
 * Season 3 Play page (owner 12-14): the ranked games first, then "Play with friends" beside the daily challenge and
 * its streak, then the library. No search and no filters: the page is short enough to read.
 */
export function Season3Play({ playHomeNotice, beforeFooter, adSlot, ...flowOptions }: ModeSelectionScreenProps) {
  const { t } = useLocale();
  const flows = usePlayModeFlows(flowOptions);
  const { cards, isGuest, completedByType } = useSeason3Cards();
  const unlockLabel = useUnlockInLabel();
  const { openMode, modals: cardModals } = usePlayCardModals({ completedByType, unlockLabel });
  const onlineDialog = useOnlineGameDialog();
  const canUseDevReset = useAuthStore((state) => state.user?.role) === "admin";
  const rewards = useRewardsState();
  const { favs, toggle } = useFavourites(cards.map((card) => card.slug));
  const art = useCardArt();

  const { ranked, daily, library } = layoutPlayCards(cards);
  // The daily challenge is always at the top of the page, so it is not repeated among the favourites.
  const favCards = favs.map((slug) => cards.find((card) => card.slug === slug))
    .filter((card): card is Season3Card => Boolean(card) && card?.slug !== daily?.slug);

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

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-2 md:px-6 md:pt-4 xl:px-0" data-play-season3>
      {playHomeNotice}
      <PlayAnnouncements />

      <div className="mt-3 space-y-6 md:space-y-8">
        <HotGames cards={ranked} env={env} trending={false} variant="ranked" />
        <div className="grid gap-3 md:grid-cols-2 md:gap-4" data-play-section="priority">
          <FriendsCard onOpen={flows.openFriendly} />
          <DailyChallengeCard card={daily} env={env}>
            <PlayStreak rewards={rewards} />
          </DailyChallengeCard>
        </div>
        {favCards.length > 0 && (
          <section data-play-section="fav">
            <Heading><span aria-hidden className="text-brand-yellow">★</span> {t("playSeason3.favourites")}</Heading>
            {grid(favCards, "fav")}
          </section>
        )}
        <section data-play-section="library">
          <Heading count={library.length}>{t("playSeason3.library")}</Heading>
          {grid(library, "library")}
        </section>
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
