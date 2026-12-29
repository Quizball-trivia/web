import { Suspense, type ReactNode } from "react";

import { LeaderboardPageScreen } from "@/features/leaderboard/LeaderboardScreen";
import { TeamOfSeasonLink } from "@/features/awards/season2/TeamOfSeasonLink";
import { leaderboardGame, parseBoardParams, parseGameParam } from "@/features/leaderboard/boards";
import { SEASON_3_ENABLED } from "@/lib/config";
// parseBoardParams must know every club here on the server too.
import "@/lib/fanClubs";
import { LeaderboardPageSkeleton } from "@/features/leaderboard/components/BoardSkeleton";
import { PlayOrderProvider } from "@/features/play/PlayOrderProvider";
import { loadPlayOrder } from "@/features/play/playOrder.server";

interface LeaderboardPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LeaderboardPage({ searchParams }: LeaderboardPageProps) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") query.set(key, value);
  }
  // The screen reads its board from the URL (useSearchParams), which needs a Suspense
  // boundary; the fallback already has that board's shape so nothing moves when it streams in.
  const params = parseBoardParams(query);
  // Season 3: a link naming a game holds that game's shape (its table's mode, or the empty board of a game without one).
  const game = SEASON_3_ENABLED ? leaderboardGame(parseGameParam(query)) : null;
  return (
    <Suspense fallback={<LeaderboardPageSkeleton params={game?.board ? { ...params, mode: game.board } : params} soon={!!game && !game.board} />}>
      {SEASON_3_ENABLED ? (
        <WithPlayOrder>
          <TeamOfSeasonLink />
          <LeaderboardPageScreen />
        </WithPlayOrder>
      ) : (
        <LeaderboardPageScreen />
      )}
    </Suspense>
  );
}

/** Season 3's game strip orders by the Play page's popularity, decided on the server like the Play page's rows (inside
 * the boundary, so the skeleton never waits for it). */
async function WithPlayOrder({ children }: { children: ReactNode }) {
  return <PlayOrderProvider value={await loadPlayOrder()}>{children}</PlayOrderProvider>;
}
