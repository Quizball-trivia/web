import { lazy } from "react";
import { OddSetPins, podPoint } from "./OddSetPins";
import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import type { DatoFalsoServerView } from "./datoFalso.server";

/**
 * Odd One Out on the match stage: everyone answers a card at once, so nobody steps forward; at the reveal a seat that
 * found the fake hops (a doubled one strikes) and a seat that did not groans.
 */
export function datoFalsoCues(prev: DatoFalsoServerView | null, next: DatoFalsoServerView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();

  let land = 0;
  if (prev && next.reveal && next.reveal.card !== prev.reveal?.card) {
    const right = next.reveal.entries.filter((e) => e.right);
    const pods = next.current?.options.length ?? 5;
    for (const entry of next.reveal.entries) {
      if (!cue.set) { if (entry.right) (entry.doubled ? cue.onScore : cue.onCorrect)(entry.seat); else cue.onMiss(entry.seat); continue; }
      // On the set the fake is shot down by whoever found it; a wrong pick is a ball at the wrong podium.
      const pod = entry.right ? next.reveal.fake : entry.pick;
      const alone = entry.right && right.length === 1;
      const at = pod === null ? 0 : cue.set.shoot(entry.seat, podPoint(pod, pods), alone ? (next.phase === "over" ? "win" : "big") : entry.right ? "in" : "off");
      land = Math.max(land, at);
      if (entry.right && at === 0) cue.onCorrect(entry.seat);
      if (!entry.right) { if (at > 0) cue.set.after(at, () => cue.onMiss(entry.seat)); else cue.onMiss(entry.seat); }
    }
    // One word over the picture: yours, or the rival's when only they scored.
    const told = next.reveal.entries.find((e) => e.seat === next.mySeat && e.points !== 0) ?? next.reveal.entries.find((e) => e.points > 0);
    if (cue.set && told) cue.set.say(`${told.points > 0 ? "+" : "−"}${Math.abs(told.points)}`, told.points < 0 ? "bad" : told.seat === next.mySeat ? "you" : "rival", land);
  }

  if (next.phase === "over") {
    if (prev?.phase !== "over") {
      const win = () => cue.onWin(soleWinner(next.standings));
      if (cue.set && land > 0) cue.set.after(land + 500, win);
      else win();
    }
    cue.setBoard(null);
    return;
  }
  cue.onTurn(null);
  cue.setBoard(next.phase === "intro" ? null : scoreLine(next.seats.map((s) => ({ seat: s.seat, value: s.score })), next.mySeat));
}

export const datoFalsoStage: RoomStageSpec<DatoFalsoServerView> = {
  cues: datoFalsoCues,
  set: {
    Scene: lazy(() => import("./OddSetScene")),
    Pins: OddSetPins,
    plate: (view, seat) => {
      const s = view.seats.find((x) => x.seat === seat);
      return { value: String(s?.score ?? 0), share: (s?.score ?? 0) / Math.max(1, view.totalCards), done: view.phase === "card" && !!s?.answered };
    },
    deadline: (view) => (view.phase === "card" ? view.deadline : null),
  },
};
