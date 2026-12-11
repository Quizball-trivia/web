"use client";

import type { UltimoDuelView } from "@/features/duel/duel.views";
import { UltimoDuelBoard } from "@/features/duel/UltimoDuelBoard";
import { duelRankedScreens, type DuelRankedView } from "@/features/online-kit/duelRanked";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import { ultimoCopy } from "./ultimo.copy";

/** Último as a ranked 1v1 table (Season 3): the friend duel's board on the room runtime. */
export type UltimoRankedView = UltimoDuelView & DuelRankedView;
export type UltimoRankedCommand = { type: "answer"; cat: number; k: number; text: string };

/** One answer per judged attempt of a category, settled once the table shows it judged. */
export const ultimoRoomRules: RoomClientRules<UltimoRankedCommand> = {
  slot: (command) => `answer:${command.cat}:${command.k}`,
  settled: (raw, command) => {
    const view = raw as Partial<UltimoRankedView>;
    return view.category !== command.cat || view.phase !== "turn" || view.k !== command.k;
  },
};

export const ultimoRankedScreens = duelRankedScreens<UltimoRankedView, UltimoRankedCommand>({
  id: "ultimo",
  brand: (locale) => { const c = ultimoCopy(locale); return [c.brandA, c.brandB]; },
  home: "/ultimo",
  clock: (view) => view.phase === "turn",
  board: ({ view, mySeat, names, copy, finished, busy, send, secondsLeft }) => (
    <UltimoDuelBoard key={view.category} view={view} mySeat={mySeat} names={names} copy={copy} finished={finished} secondsLeft={secondsLeft} busy={busy}
      onAnswer={(text) => send({ type: "answer", cat: view.category, k: view.k, text })} />
  ),
});
