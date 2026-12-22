"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { keepLoading } from "@/lib/recovery/keepLoading";
import { relatedPublishedGames, type PublicGameLink } from "@/lib/seo/public-game-links";

type Cards = typeof import("./RelatedGamesCards").RelatedGamesCards;
let loaded: Cards | null = null;

/**
 * The "more games" cards under a finished game. Loaded after the result is on screen and added when they arrive: the
 * result never waits for them, nor breaks when they cannot be downloaded.
 */
export function RelatedGames({ game, locale, title }: { game: PublicGameLink | null; locale: Locale; title: string }) {
  const [CardGrid, setCardGrid] = useState<Cards | null>(() => loaded);
  const wanted = !!game && relatedPublishedGames(game).length > 0;
  useEffect(() => {
    if (!wanted || CardGrid) return;
    let alive = true;
    keepLoading(() => import("./RelatedGamesCards")).then((module) => {
      loaded = module.RelatedGamesCards;
      if (alive) setCardGrid(() => module.RelatedGamesCards);
    }, () => undefined);
    return () => { alive = false; };
  }, [wanted, CardGrid]);
  if (!game || !wanted || !CardGrid) return null;
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-bold uppercase" style={{ fontFamily: "'Poppins', sans-serif" }}>{title}</h2>
      <CardGrid game={game} locale={locale} />
    </section>
  );
}
