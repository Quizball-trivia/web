"use client";

import { BuscaminasDuelBoard } from "@/features/duel/BuscaminasDuelBoard";
import type { BuscaminasDuelView } from "@/features/duel/duel.views";
import { duelRankedScreens, type DuelRankedView } from "@/features/online-kit/duelRanked";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import { buscaminasCopy } from "./buscaminas.copy";

/** Football Minesweeper as a ranked 1v1 table (Season 3): the friend duel's board on the room runtime. */
export type BuscaminasRankedView = BuscaminasDuelView & DuelRankedView;
export type BuscaminasRankedCommand = { type: "pick"; round: number; at: number; cardId: string };

/** One pick per place in a round, settled once the table has moved past it. */
export const buscaminasRoomRules: RoomClientRules<BuscaminasRankedCommand> = {
  slot: (command) => `pick:${command.round}:${command.at}`,
  settled: (raw, command) => {
    const view = raw as Partial<BuscaminasRankedView>;
    return view.round !== command.round || view.phase !== "turn" || view.pickIndex !== command.at;
  },
};

export const buscaminasRankedScreens = duelRankedScreens<BuscaminasRankedView, BuscaminasRankedCommand>({
  id: "buscaminas",
  brand: (locale) => { const c = buscaminasCopy(locale); return [c.brandA, c.brandB]; },
  home: "/buscaminas",
  clock: (view) => view.phase === "turn",
  // A card that fits is a hop for whoever turned it; the mine is a groan.
  moments(prev, next, cue) {
    if (prev.round === next.round) {
      for (const card of next.cards) if (card.pick && card.fits === true && !prev.cards.find((c) => c.id === card.id)?.pick) cue.onCorrect(card.pick.seat);
    }
    const hit = next.results.length > prev.results.length ? next.results[next.results.length - 1] : null;
    if (hit?.outcome === "mine" && hit.by !== null) cue.onMiss(hit.by);
  },
  board: ({ view, mySeat, names, copy, finished, send }) => (
    <BuscaminasDuelBoard view={view} mySeat={mySeat} names={names} copy={copy} finished={finished}
      onPick={(cardId) => send({ type: "pick", round: view.round, at: view.pickIndex, cardId })} />
  ),
});
