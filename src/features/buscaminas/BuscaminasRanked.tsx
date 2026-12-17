"use client";

import { BuscaminasDuelBoard } from "@/features/duel/BuscaminasDuelBoard";
import type { BuscaminasDuelView } from "@/features/duel/duel.views";
import { duelRankedScreens, type DuelRankedView } from "@/features/online-kit/duelRanked";
import { buscaminasReview } from "@/features/online-kit/reviewRows";
import { duelCopy } from "@/features/duel/duel.copy";
import type { Locale } from "@/lib/i18n/locale";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import { buscaminasCopy } from "./buscaminas.copy";
import { buscaminasMoments, buscaminasSet } from "./buscaminas.stage";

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
  moments: buscaminasMoments,
  set: buscaminasSet,
  review: (view, me, locale) => buscaminasReview(view.review ?? [], { me, locale, random: duelCopy(locale as Locale).bm.random }),
  board: ({ view, mySeat, names, copy, finished, send }) => (
    <BuscaminasDuelBoard view={view} mySeat={mySeat} names={names} copy={copy} finished={finished}
      onPick={(cardId) => send({ type: "pick", round: view.round, at: view.pickIndex, cardId })} />
  ),
});
