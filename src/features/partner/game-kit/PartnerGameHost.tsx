"use client";

import { useMemo, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { PartnerGameId } from "../api/partnerApi.types";
import { usePartnerSession } from "../PartnerSessionProvider";
import { FREECROCO_HOME_PATH } from "../partnerGames";
import { partnerGamesQueryKey, usePartnerGames } from "../hooks/usePartnerGames";
import { PartnerGamePlaceholder } from "../components/PartnerGamePlaceholder";
import { PartnerPlayResult } from "./PartnerPlayResult";
import type { PartnerFinishedPlay, PartnerGameApi, PartnerGameScreenProps } from "./types";

/** Each game stream registers its screen here; a game without one shows the "coming soon" placeholder. */
export type PartnerGameRegistry = Partial<Record<PartnerGameId, ComponentType<PartnerGameScreenProps>>>;

export function PartnerGameHost({ gameId, registry }: { gameId: PartnerGameId; registry: PartnerGameRegistry }) {
  const { api } = usePartnerSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [finished, setFinished] = useState<PartnerFinishedPlay | null>(null);
  const Screen = registry[gameId];
  // Decided once, on open, from a fresh games list: a play that ended while the player was away (its card still said
  // Continue) shows its result rather than an intro whose start would find no plays left. Ranked has its own flow.
  const games = usePartnerGames();
  const [opened, setOpened] = useState(gameId === "ranked");
  if (!opened && games.isFetchedAfterMount && !games.isFetching) {
    // Only a successful, current-day answer can turn the game into a result; anything else just opens the game.
    // A day that had already ended when the answer arrived (a request straddling Tbilisi midnight) is not current.
    const fresh = !games.isError && games.data && Date.parse(games.data.resetsAt) > games.dataUpdatedAt;
    const tile = fresh ? games.data?.games.find((g) => g.gameId === gameId) : undefined;
    if (tile && tile.playsLeft === 0 && !tile.inProgress && tile.lastResult) {
      setFinished({ playId: tile.lastResult.playId, score: tile.lastResult.score });
    }
    setOpened(true);
  }

  const gameApi = useMemo<PartnerGameApi>(
    () => ({
      get: (path) => api.game(gameId, path, "GET"),
      post: (path, body) => api.game(gameId, path, "POST", body),
    }),
    [api, gameId],
  );

  if (!Screen) return <PartnerGamePlaceholder gameId={gameId} />;
  if (finished) return <PartnerPlayResult gameId={gameId} play={finished} games={games.data?.games ?? []} listedAt={games.dataUpdatedAt} />;
  if (!opened) {
    return (
      <div className="mt-16 flex justify-center" aria-busy="true">
        <span className="size-8 animate-spin rounded-full border-2 border-line border-t-white" />
      </div>
    );
  }

  return (
    <Screen
      gameId={gameId}
      api={gameApi}
      onFinished={(play, options) => {
        void queryClient.invalidateQueries({ queryKey: partnerGamesQueryKey });
        if (!options?.ownResultScreen) setFinished(play);
      }}
      onExit={() => {
        void queryClient.invalidateQueries({ queryKey: partnerGamesQueryKey });
        // (Not left behind in the history: going back to it would start another play.)
        router.replace(FREECROCO_HOME_PATH);
      }}
    />
  );
}
