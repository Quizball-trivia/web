"use client";

import { useMemo } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { demoText, findDemoMode } from "@/features/demos/demoModes";
import { DAILY_CHALLENGE_MODES, inOrder, useDailyCompletion } from "@/features/play/playCards";
import { usePlayOrder } from "@/features/play/PlayOrderProvider";
import { SEASON_3_ENABLED } from "@/lib/config";
import { isAuctionCardEnabled, isTicTacToeEnabled } from "@/lib/features/playModes";
import { buildSeason3Cards, type OnlineCardInput, type PageCardInput } from "./season3Cards";

/** Off the Season 3 Play page (owner 12-06; may come back). Their pages still open by link. */
const SEASON_3_CUT = new Set(["daily-trueFalse"]);

/** Every Season 3 game card, in the Play page's order (the server's order where a PlayOrderProvider gives one). */
export function useSeason3Cards() {
  const { t, locale } = useLocale();
  const completion = useDailyCompletion();
  const { isGuest, dailyChallenges, completedByType, isDailyCompleted } = completion;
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
      dailyModes: inOrder(DAILY_CHALLENGE_MODES.filter((mode) => !SEASON_3_CUT.has(mode.slug)), playOrder.daily),
      // Owner 12-06: the coin games (Free Kicks, Squad Spin) are out of Season 3; their pages still open by link.
      coinModes: [],
      newSlugs: playOrder.newSlugs,
      locale,
      isDailyCompleted,
      coinRewardFor: (mode) => (isGuest || !mode.dailyType ? undefined : rewardByType.get(mode.dailyType)),
    });
    // isDailyCompleted is rebuilt every render from completedByType.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, locale, playOrder, dailyChallenges, completedByType, isGuest]);
  return { cards, playOrder, ...completion };
}
