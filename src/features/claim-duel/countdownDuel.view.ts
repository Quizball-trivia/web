import type { CountdownSetView } from "@/features/daily/stage/CountdownSetPins";
import type { CountdownReview } from "@/features/online-kit/reviewRows";
import type { RoomClientRules } from "@/features/room/useRoomConnection";

export interface CountdownDuelSeat { seat: number; status: "in" | "away" | "withdrawn"; score: number; here: number }
export interface ClaimStanding { seat: number; points: number; roundWins: number; place: number }

/** The room view the server sends (backend countdown.engine viewOf). */
export interface CountdownDuelView {
  phase: "intro" | "list" | "reveal" | "over";
  list: number;
  totalLists: number;
  listMs: number;
  current: { id: string; prompt: string; answers: number } | null;
  /** The answers taken on this list, oldest first. */
  claims: Array<{ seat: number; name: string }>;
  /** Once the list closed: the answers nobody named. */
  missed: string[] | null;
  seats: CountdownDuelSeat[];
  mySeat: number;
  /** Answers per seat, per closed list. */
  results: number[][];
  standings: ClaimStanding[] | null;
  deadline: string | null;
  /** Once the match is over: every closed list (older servers send none). */
  review?: CountdownReview;
}

/** `n`: how many answers of this list you had when you typed it. */
export interface CountdownDuelCommand { type: "name"; list: number; n: number; text: string }

/** Several names may be on their way at once; each is settled by its own answer from the server, or by the list closing. */
export const countdownDuelRules: RoomClientRules<CountdownDuelCommand> = {
  slot: (c) => `n:${c.list}:${c.text.toLowerCase()}`,
  settled: (raw, c) => {
    const v = raw as Partial<CountdownDuelView>;
    return v.phase !== "list" || v.list !== c.list;
  },
  acceptSettles: true,
};

/** The duel as the daily's set draws it. */
export const countdownSetView = (v: CountdownDuelView, seconds: number, order: readonly number[]): CountdownSetView => ({
  round: v.list, rounds: v.totalLists, found: v.claims.map((c) => c.name), by: v.claims.map((c) => order.indexOf(c.seat)),
  score: v.seats.find((s) => s.seat === v.mySeat)?.score ?? 0, deadline: v.phase === "list" ? v.deadline : null,
  seconds: v.phase === "intro" ? Math.round(v.listMs / 1000) : seconds, total: Math.round(v.listMs / 1000),
});
