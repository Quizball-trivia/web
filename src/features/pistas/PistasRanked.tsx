"use client";

import type { PistasDuelView } from "@/features/duel/duel.views";
import { PistasDuelBoard } from "@/features/duel/PistasDuelBoard";
import { duelRankedScreens, type DuelRankedView } from "@/features/online-kit/duelRanked";
import { pistasReview } from "@/features/online-kit/reviewRows";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import { pistasMoments, pistasSet } from "./pistas.stage";
import { pistasCopy } from "./pistas.copy";

/** Clues as a ranked 1v1 table (Season 3): the friend duel's board on the room runtime. */
export type PistasRankedView = PistasDuelView & DuelRankedView;
export type PistasRankedCommand = { type: "guess"; round: number; text: string } | { type: "pass"; round: number; clue: number };

/** One guess per round and one "next clue" per clue, settled once the table has moved past them. */
export const pistasRoomRules: RoomClientRules<PistasRankedCommand> = {
  slot: (command) => (command.type === "guess" ? `guess:${command.round}` : `pass:${command.round}:${command.clue}`),
  settled: (raw, command) => {
    const view = raw as Partial<PistasRankedView> & { mySeatLocked?: boolean };
    if (view.round !== command.round || view.phase !== "clue") return true;
    return command.type === "pass" ? view.clue !== command.clue || (view.seats ?? []).some((s) => s.passed) : (view.seats ?? []).some((s) => s.locked);
  },
};

export const pistasRankedScreens = duelRankedScreens<PistasRankedView, PistasRankedCommand>({
  id: "pistas",
  brand: (locale) => { const c = pistasCopy(locale); return [c.brandA, c.brandB]; },
  home: "/pistas",
  clock: (view) => view.phase === "clue",
  moments: pistasMoments,
  set: pistasSet,
  review: (view, me, locale) => pistasReview(view.review ?? [], { me, locale }),
  board: ({ view, mySeat, names, copy, locale, finished, send }) => (
    <PistasDuelBoard key={view.round} view={view} mySeat={mySeat} names={names} copy={copy} locale={locale} finished={finished}
      onGuess={(text) => send({ type: "guess", round: view.round, text })} onPass={() => send({ type: "pass", round: view.round, clue: view.clue })} />
  ),
});
