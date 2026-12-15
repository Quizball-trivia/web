"use client";

import type { PistasDuelView } from "@/features/duel/duel.views";
import { PistasDuelBoard } from "@/features/duel/PistasDuelBoard";
import { duelRankedScreens, type DuelRankedView } from "@/features/online-kit/duelRanked";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import { lazy } from "react";
import { SHOW } from "@/features/stage/set/show";
import { PistasSetPins } from "./PistasSetPins";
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
  // A wrong guess is a groan.
  moments(prev, next, cue) {
    if (prev.round !== next.round) return;
    next.seats.forEach((seat, index) => { 
      if (seat.wrong === null || seat.wrong === prev.seats[index]?.wrong) return;
      const land = cue.set?.shoot(index, { x: SHOW.x + (index === (cue.me ?? 0) ? -0.5 : 0.5), y: SHOW.y + 0.4 }, "off") ?? 0;
      if (cue.set && land > 0) cue.set.after(land, () => cue.onMiss(index));
      else cue.onMiss(index);
    });
  },
  set: {
    Scene: lazy(() => import("./PistasSetScene")),
    Pins: PistasSetPins,
    plate: (view, seat) => ({ value: String(view.scores[seat]), share: view.scores[seat] / Math.max(20, view.scores[0] + view.scores[1]), done: view.phase === "clue" && view.seats[seat]?.locked }),
    deadline: (view) => (view.phase === "clue" ? view.deadline : null),
  },
  board: ({ view, mySeat, names, copy, locale, finished, send }) => (
    <PistasDuelBoard key={view.round} view={view} mySeat={mySeat} names={names} copy={copy} locale={locale} finished={finished}
      onGuess={(text) => send({ type: "guess", round: view.round, text })} onPass={() => send({ type: "pass", round: view.round, clue: view.clue })} />
  ),
});
