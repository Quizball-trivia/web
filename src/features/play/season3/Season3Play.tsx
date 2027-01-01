"use client";

import { type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { usePlayCardModals } from "@/features/play/PlayCardModals";
import { useOnlineGameDialog } from "@/features/online-kit/OnlineGameDialog";
import { keepLoading } from "@/lib/recovery/keepLoading";
import { usePlayModeFlows } from "@/features/play/usePlayModeFlows";
import type { ModeSelectionScreenProps } from "@/features/play/ModeSelectionScreen";
import { useUnlockInLabel } from "@/features/play/playCards";
import { type OnlineModeId, type Season3Card } from "./season3Cards";
import { useSeason3Cards } from "./useSeason3Cards";
import { Season3GameCard, type CardEnv } from "./Season3Card";
import { layoutPlayCards } from "./playLayout";
import { useRewardsState } from "@/features/rewards/useRewards";
import { StreakStrip } from "./StreakStrip";
import { StreakNotices } from "@/features/streaks/StreakNotices";
import { usePlayerStreak } from "@/features/streaks/usePlayerStreak";
import { openStreakSheet } from "@/features/streaks/streakSheetStore";
import { isStreakState, type RewardsState } from "@/features/rewards/rewards.api";
import { useFavourites } from "./useFavourites";
import { setCardArt, useCardArt } from "./cardArt";
import { IllustratedPlay } from "./redesign/IllustratedPlay";

// The older layouts, reached only by ?layout= and ?view= addresses.
const HotGames = dynamic(() => keepLoading(() => import("./HotGames")).then((m) => m.HotGames));
const FriendsCard = dynamic(() => keepLoading(() => import("./PriorityCards")).then((m) => m.FriendsCard));
const BigTypeIndex = dynamic(() => keepLoading(() => import("./BigTypeIndex")).then((m) => m.BigTypeIndex));
const BandsPlay = dynamic(() => keepLoading(() => import("./BandsPlay")).then((m) => m.BandsPlay));

const poppins = { fontFamily: "'Poppins', sans-serif", } as const;
const GRID = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4";

function Heading({ children, count, right }: { children: ReactNode; count?: number; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-base text-white md:text-lg" style={poppins}>
        <span className="min-w-0">{children}</span>
        {count !== undefined && <span className="font-poppins text-xs text-white/50">{count}</span>}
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
        onOpen={full ? (el) => openStreakSheet("view", el) : undefined}
      />
      {full && <div className="mt-2 empty:hidden"><StreakNotices streak={rewards.streak} /></div>}
    </>
  );
}

/**
 * The illustrated Play home shares its actions with the existing lists and alternate layouts.
 */
export function Season3Play({ playHomeNotice, beforeFooter, adSlot, ...flowOptions }: ModeSelectionScreenProps) {
  const { t } = useLocale();
  const flows = usePlayModeFlows(flowOptions);
  const { cards, isGuest, completedByType } = useSeason3Cards();
  const unlockLabel = useUnlockInLabel();
  const { openMode, modals: cardModals } = usePlayCardModals({ completedByType, unlockLabel: unlockLabel("daily-statSniper") });
  const onlineDialog = useOnlineGameDialog();
  const canUseDevReset = useAuthStore((state) => state.user?.role) === "admin";
  const rewards = useRewardsState();
  const { favs, toggle, ready: favsReady } = useFavourites(cards.filter((card) => card.slug !== "sky-shot").map((card) => card.slug));
  const art = useCardArt();
  const searchParams = useSearchParams();
  const layoutParam = searchParams.get("layout");
  const searchView = searchParams.get("view");
  const indexVariant = layoutParam === "cards" || !layoutParam ? null : layoutParam === "index" ? "index" : "words";
  const sample = process.env.NODE_ENV === "development" ? searchParams.get("sample") : null;
  const preview = sample === "new" || sample === "done" ? sample : sample === "1";
  const illustrated = !layoutParam && !searchView;
  const bands = !layoutParam;
  const longshot = usePlayerStreak(!isGuest && illustrated && !preview);

  const { ranked, games, daily, other } = layoutPlayCards(cards);
  // Games a member pinned with ☆ keep their own row; without pins the row is not there.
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
    isGuest, favs, onToggleFav: toggle, favsReady, onOpenOnline: openOnline, onOpenMode: openCardMode, unlockLabel, showDevReset: canUseDevReset, art,
    ...(isGuest ? {} : { onlineDialogSlugs: onlineDialog.slugs }),
  };
  const grid = (list: Season3Card[], key: string) => (
    <div className={GRID}>{list.map((card) => <Season3GameCard key={`${key}-${card.slug}`} card={card} env={env} />)}</div>
  );

  return (
    <div className={`mx-auto max-w-6xl px-4 pb-6 md:px-6 md:pt-4 xl:px-0 ${bands ? "max-md:flex max-md:flex-col" : "pt-2"}`} data-play-season3>
      <div className={bands ? "max-md:order-first empty:hidden" : "contents"}>{playHomeNotice}</div>

      {illustrated ? (
        <>
          {!isGuest && rewards && isStreakState(rewards.streak) && rewards.streak.rule === "sky_shot" && (
            <div className="mb-3 empty:hidden">
              {/* A Longshot finished today can reach Play before the rewards state counts it: no warning then. */}
              <StreakNotices streak={{ ...rewards.streak, countedToday: rewards.streak.countedToday || longshot.playedToday }} />
            </div>
          )}
          <IllustratedPlay cards={cards} env={env} preview={preview} />
        </>
      ) : bands ? (
        <div className="max-md:order-first max-md:flex max-md:flex-col-reverse max-md:gap-4 md:mt-3 md:space-y-3">
          {!searchView && <div className="empty:hidden"><PlayStreak rewards={rewards} /></div>}
          <BandsPlay layout={{ ranked, games, daily, other }} env={env} onOpenFriendly={flows.openFriendly}
            rp={isGuest ? undefined : flowOptions.rankedProfile?.rp} />
        </div>
      ) : indexVariant ? (
        <div className="mt-3 space-y-5 md:space-y-6">
          <div className="empty:hidden"><PlayStreak rewards={rewards} /></div>
          <BigTypeIndex variant={indexVariant} layout={{ ranked, games, daily, other }} env={env} onOpenFriendly={flows.openFriendly} />
        </div>
      ) : (
      <div className="mt-3 space-y-6 md:space-y-8">
        <HotGames cards={ranked} env={env} trending={false} variant="ranked" />
        <section data-play-section="friendly">
          <Heading>{t("playSeason3.friendly")}</Heading>
          <FriendsCard onOpen={flows.openFriendly} />
        </section>
        {favCards.length > 0 && (
          <section data-play-section="fav">
            <Heading><span aria-hidden className="text-brand-yellow">★</span> {t("playSeason3.favourites")}</Heading>
            {grid(favCards, "fav")}
          </section>
        )}
        {games.length > 0 && (
          <section data-play-section="games">
            <Heading count={games.length}>{t("playSeason3.allGames")}</Heading>
            {grid(games, "games")}
          </section>
        )}
        {daily.length > 0 && (
          <section data-play-section="daily">
            <Heading count={daily.length}>{t("playSeason3.dailyChallenge")}</Heading>
            <div className="mb-3 empty:hidden"><PlayStreak rewards={rewards} /></div>
            {grid(daily, "daily")}
          </section>
        )}
        {other.length > 0 && (
          <section data-play-section="other">
            <Heading count={other.length}>{t("playSeason3.otherGames")}</Heading>
            {grid(other, "other")}
          </section>
        )}
      </div>
      )}

      {flows.modals}
      {cardModals}
      {onlineDialog.dialog}
      {process.env.NODE_ENV !== "production" && !bands && !illustrated && (
        <button type="button" data-play-art-toggle onClick={() => setCardArt(art === "snapshot" ? "icon" : "snapshot")}
          className="fixed bottom-20 right-3 z-40 rounded-full bg-black/75 px-3 py-1.5 font-poppins text-xs font-bold text-white ring-1 ring-line backdrop-blur md:bottom-4">
          Cards: {art === "snapshot" ? "game snapshot" : "icon art"} ⇄
        </button>
      )}
      {beforeFooter}
      {!flows.rankedDemoOpen && adSlot}
      <SiteFooter />
    </div>
  );
}
