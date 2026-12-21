import { DAILY_CHALLENGE_SLUGS, HOT_GAME_SLUGS, HOT_ROW_SIZE, type PlayOrder } from "@/features/play/playCatalog";

/**
 * Popularity as the Play page shows it: its hot row (most played first, only the cards it can show, cut to the row's
 * size), then its daily row (the Play page's score: players, novelty, momentum). Either falls back to its hand-made
 * order when the server had no numbers.
 */
export function popularityOrder(playOrder: Pick<PlayOrder, "hot" | "daily">, shown: (slug: string) => boolean = () => true): string[] {
  const hot = (playOrder.hot ?? HOT_GAME_SLUGS).filter(shown).slice(0, HOT_ROW_SIZE);
  const seen = new Set<string>();
  return [...hot, ...(playOrder.daily ?? DAILY_CHALLENGE_SLUGS)].filter((slug) => !seen.has(slug) && !!seen.add(slug));
}

/**
 * The leaderboard's game strip: the games where the player has a place first, best place first (equal places: the
 * more popular game first), then every other game by popularity. Games the Play page doesn't rank keep their own
 * order after the ones it does.
 */
export function orderLeaderboardGames(
  games: readonly string[],
  popularity: readonly string[],
  ranks: Readonly<Record<string, number | null | undefined>> = {},
): string[] {
  const pop = (slug: string) => {
    const at = popularity.indexOf(slug);
    return at < 0 ? popularity.length + games.indexOf(slug) : at;
  };
  const rankOf = (slug: string) => {
    const rank = ranks[slug];
    return typeof rank === "number" && Number.isFinite(rank) && rank > 0 ? rank : null;
  };
  const placed = games.filter((slug) => rankOf(slug) !== null).sort((a, b) => rankOf(a)! - rankOf(b)! || pop(a) - pop(b));
  const rest = games.filter((slug) => rankOf(slug) === null).sort((a, b) => pop(a) - pop(b));
  return [...placed, ...rest];
}
