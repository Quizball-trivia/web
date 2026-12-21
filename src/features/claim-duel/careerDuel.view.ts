import type { CareerSetView } from "@/features/daily/stage/CareerSetPins";
import type { CareerReview } from "@/features/online-kit/reviewRows";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import type { ClaimStanding } from "./countdownDuel.view";

export interface CareerDuelSeat { seat: number; status: "in" | "away" | "withdrawn"; score: number; tries: number; passed: boolean; out: boolean }
export interface CareerDuelResult { career: number; name: string; winner: number | null }

/** The room view the server sends (backend career-path.engine viewOf). */
export interface CareerDuelView {
  phase: "intro" | "career" | "reveal" | "over";
  career: number;
  totalCareers: number;
  careerMs: number;
  maxTries: number;
  /** The clubs in order; `matchName` is the English name, for the crest. */
  current: { id: string; clubs: Array<{ label: string; matchName: string }> } | null;
  seats: CareerDuelSeat[];
  mySeat: number;
  reveal: CareerDuelResult | null;
  results: CareerDuelResult[];
  standings: ClaimStanding[] | null;
  deadline: string | null;
  /** Once the match is over: every closed career (older servers send none). */
  review?: CareerReview;
}

/** `n`: the tries you had used when you typed it (the server judges one guess once). */
export type CareerDuelCommand = { type: "guess"; career: number; n: number; text: string } | { type: "pass"; career: number };

export const careerDuelRules: RoomClientRules<CareerDuelCommand> = {
  slot: (c) => (c.type === "pass" ? `p:${c.career}` : `g:${c.career}:${c.n}`),
  settled: (raw, c) => {
    const v = raw as Partial<CareerDuelView>;
    if (v.phase !== "career" || v.career !== c.career) return true;
    const me = v.seats?.find((s) => s.seat === v.mySeat);
    return c.type === "pass" ? Boolean(me?.passed) : (me?.tries ?? 0) > c.n;
  },
};

/** The duel as the daily's set draws it: the last career stays up behind the result. */
export function careerSetView(v: CareerDuelView): CareerSetView {
  const told = v.phase === "reveal" || v.phase === "over" ? v.results.find((r) => r.career === v.career) ?? null : null;
  return {
    index: v.career, total: v.totalCareers, clubs: v.current?.clubs ?? [], answer: told?.name ?? null, correct: told?.winner === v.mySeat,
    rival: told !== null && told.winner !== null && told.winner !== v.mySeat, score: v.seats.find((s) => s.seat === v.mySeat)?.score ?? 0, deadline: v.phase === "career" ? v.deadline : null,
  };
}
