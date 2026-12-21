import { lazy } from "react";
import { CARD } from "@/features/daily/stage/CareerSetPins";
import { tileOf, tilePoint } from "@/features/daily/stage/CountdownSetPins";
import { scoreLine, soleWinner, type RoomCue, type RoomStageSpec } from "@/features/wordgames/RoomStage";
import { CareerDuelPins, CountdownDuelPins } from "./ClaimDuelPins";
import type { CareerDuelView } from "./careerDuel.view";
import type { CountdownDuelView } from "./countdownDuel.view";

const line = (seats: ReadonlyArray<{ seat: number; score: number }>, me: number) => scoreLine(seats.map((s) => ({ seat: s.seat, value: s.score })), me);

/** Every answer taken is a ball at its tile, in the colour of whoever took it; the winner of a list celebrates. */
export function countdownDuelCues(prev: CountdownDuelView | null, next: CountdownDuelView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && prev.phase !== "intro" && next.list !== prev.list) cue.onReset();
  const before = prev && prev.list === next.list ? prev.claims.length : prev ? 0 : next.claims.length;
  let land = 0;
  next.claims.slice(before).forEach((claim, i) => {
    // (Live: answers come faster than balls fly, so the tile turns at once.)
    const at = cue.set?.shoot(claim.seat, tilePoint(tileOf(before + i)), "in", true) ?? 0;
    if (at === 0) cue.onCorrect(claim.seat);
    land = Math.max(land, at);
  });
  if (prev?.phase === "list" && next.phase === "reveal") {
    const [a, b] = next.seats;
    const won = a.here === b.here ? null : a.here > b.here ? a : b;
    const told = () => { if (won && next.list + 1 < next.totalLists) cue.onCelebrate(won.seat); };
    if (cue.set) {
      const me = next.seats.find((s) => s.seat === next.mySeat)?.here ?? 0;
      const rival = next.seats.find((s) => s.seat !== next.mySeat)?.here ?? 0;
      cue.set.say(`${me} – ${rival}`, me >= rival ? "you" : "rival", land);
      cue.set.after(land + 300, told);
    } else told();
  }
  if (next.phase === "over") {
    if (prev?.phase !== "over") {
      const win = () => cue.onWin(soleWinner(next.standings));
      if (cue.set && land > 0) cue.set.after(land + 500, win); else win();
    }
    cue.setBoard(null);
    return;
  }
  cue.onTurn(null);
  cue.setBoard(next.phase === "intro" ? null : line(next.seats, next.mySeat));
}

/** A right name is a shot at the mystery card; a wrong one goes wide of it. */
export function careerDuelCues(prev: CareerDuelView | null, next: CareerDuelView, cue: RoomCue): void {
  if (!prev && next.phase === "intro") cue.onIntro();
  if (prev && prev.phase !== "intro" && next.career !== prev.career) cue.onReset();
  let land = 0;
  if (prev && next.phase === "career" && prev.career === next.career) {
    for (const s of next.seats) {
      if (s.tries <= (prev.seats.find((p) => p.seat === s.seat)?.tries ?? 0)) continue;
      const off = cue.set?.shoot(s.seat, { x: CARD.x + CARD.w / 2, y: CARD.y }, "off", true) ?? 0;
      if (cue.set && off > 0) cue.set.after(off, () => cue.onMiss(s.seat)); else cue.onMiss(s.seat);
    }
  }
  if (prev && next.results.length > prev.results.length) {
    const { winner } = next.results[next.results.length - 1];
    if (winner === null) next.seats.forEach((s) => { if (s.status !== "withdrawn") cue.onMiss(s.seat); });
    else {
      land = cue.set?.shoot(winner, CARD, next.results.length >= next.totalCareers ? "win" : "big") ?? 0;
      if (land === 0) cue.onScore(winner);
      cue.set?.say("+1", winner === next.mySeat ? "you" : "rival", land);
    }
  }
  if (next.phase === "over") {
    if (prev?.phase !== "over") {
      const win = () => cue.onWin(soleWinner(next.standings));
      if (cue.set && land > 0) cue.set.after(land + 500, win); else win();
    }
    cue.setBoard(null);
    return;
  }
  cue.onTurn(null);
  cue.setBoard(next.phase === "intro" ? null : line(next.seats, next.mySeat));
}

export const countdownDuelStage: RoomStageSpec<CountdownDuelView> = {
  cues: countdownDuelCues,
  set: {
    Scene: lazy(() => import("./CountdownDuelScene")),
    Pins: CountdownDuelPins,
    plate: (view, seat) => { const s = view.seats.find((x) => x.seat === seat); return { value: String(s?.score ?? 0), share: (s?.here ?? 0) / Math.max(1, view.current?.answers ?? 1) }; },
    deadline: (view) => (view.phase === "list" ? view.deadline : null),
  },
};

export const careerDuelStage: RoomStageSpec<CareerDuelView> = {
  cues: careerDuelCues,
  set: {
    Scene: lazy(() => import("./CareerDuelScene")),
    Pins: CareerDuelPins,
    plate: (view, seat) => {
      const s = view.seats.find((x) => x.seat === seat);
      return { value: String(s?.score ?? 0), share: (s?.score ?? 0) / Math.max(1, view.totalCareers), done: view.phase === "career" && !!s?.out };
    },
    deadline: (view) => (view.phase === "career" ? view.deadline : null),
  },
};
