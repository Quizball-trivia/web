"use client";

import type { Locale } from "@/lib/i18n/locale";
import { relatedPublishedGames } from "@/lib/seo/public-games";
import type { PublicGameLink } from "@/lib/seo/public-game-links";
import { PublicCardGrid } from "./PublicCards";

/** Brings every game's page texts with it: only RelatedGames loads it. */
export function RelatedGamesCards({ game, locale }: { game: PublicGameLink; locale: Locale }) {
  return <PublicCardGrid games={relatedPublishedGames(game)} locale={locale} surface="game_result" />;
}
