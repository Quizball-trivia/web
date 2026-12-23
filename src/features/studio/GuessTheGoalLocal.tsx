"use client";

import { useEffect, useMemo, useRef } from "react";
import { GuessTheGoalScreen, type GgtScreenDeps } from "@/features/mini-games/components/GuessTheGoalLive";
import type { GgtAwards, GgtGuessOutcome, GgtSession } from "@/lib/repositories/guessTheGoal.repo";
import { CLUB, PLAYERS } from "@/features/playground/fixtures/universe";

/** Guess the Goal's live screen, played as a guest, with no server. The three goals never happened; points fall as the backend's do. */
const GRACE_MS = 2_000;
const FULL_SECONDS = 20;
const [MAX, MIN] = [100, 20];
type Goal = Pick<GgtSession["goal"], "players" | "steps">;

const GOALS: Goal[] = [
  {
    players: [
      { id: "p1", team: "attack", at: [12, 40] }, { id: "p2", team: "attack", at: [30, 56] }, { id: "p3", team: "attack", at: [50, 66] }, { id: "p4", team: "attack", at: [36, 84] },
      { id: "p5", team: "defense", at: [20, 52] }, { id: "p6", team: "defense", at: [34, 70] }, { id: "p7", team: "defense", at: [46, 82] }, { id: "p8", team: "keeper", at: [34, 103] },
    ],
    steps: [
      { kind: "carry", player: "p1", to: [18, 54], via: [10, 48], duration: 1.8 },
      { kind: "pass", player: "p1", to: [31, 60], duration: 0.8 },
      { kind: "run", player: "p3", to: [54, 88], withPrev: true, duration: 1.8 },
      { kind: "pass", player: "p2", to: [54, 88], loft: 0.4, duration: 1.1 },
      { kind: "pass", player: "p3", to: [36, 94], loft: 0.3, duration: 0.9 },
      { kind: "shot", player: "p4", to: [31, 105], duration: 0.6 },
    ],
  },
  {
    players: [
      { id: "p1", team: "attack", at: [34, 48] }, { id: "p2", team: "attack", at: [16, 72] }, { id: "p3", team: "defense", at: [30, 60] }, { id: "p4", team: "defense", at: [38, 74] },
      { id: "p5", team: "defense", at: [28, 88] }, { id: "p6", team: "keeper", at: [34, 102] },
    ],
    steps: [
      { kind: "carry", player: "p1", to: [44, 66], via: [30, 60], duration: 2 },
      { kind: "carry", player: "p1", to: [28, 80], via: [46, 78], duration: 1.7 },
      { kind: "shot", player: "p1", to: [38, 105], loft: 0.5, duration: 0.8 },
    ],
  },
  {
    players: [
      { id: "p1", team: "attack", at: [60, 104] }, { id: "p2", team: "attack", at: [30, 84] }, { id: "p3", team: "attack", at: [40, 90] }, { id: "p4", team: "defense", at: [32, 94] },
      { id: "p5", team: "defense", at: [38, 98] }, { id: "p6", team: "keeper", at: [34, 103] },
    ],
    steps: [
      { kind: "run", player: "p2", to: [28, 97], withPrev: true, duration: 1.3 },
      { kind: "pass", player: "p1", to: [28, 97], loft: 0.8, duration: 1.4 },
      { kind: "shot", player: "p2", to: [36, 105], loft: 0.3, duration: 0.6 },
    ],
  },
];
const clubs = Object.values(CLUB);
const line = (i: number) => `${PLAYERS[i % PLAYERS.length]} — ${clubs[i % clubs.length]} vs ${clubs[(i + 1) % clubs.length]}, ${2031 + i}`;
const text = (en: string) => ({ en });
const NOTHING: GgtAwards = { first_solve: false, coins: 0, xp: 0, daily_cap_reached: false, wallet_coins: null, total_xp: null };

function makeApi(): GgtScreenDeps["api"] {
  let at = -1;
  let startedAt = 0;
  let outcome: GgtGuessOutcome | null = null;
  const answer = () => `o${(at + 1) % 4}`;
  const session = (): GgtSession => ({
    session_id: `studio-${at}`, state: outcome ? "guessed" : "active", server_now: new Date().toISOString(), started_at: new Date(startedAt).toISOString(), grace_ms: GRACE_MS, full_points_seconds: FULL_SECONDS, max_points: MAX, min_points: MIN,
    goal: {
      difficulty: ["easy", "medium", "hard"][at % 3], ...GOALS[at % GOALS.length], options: [0, 1, 2, 3].map((i) => ({ id: `o${i}`, text: text(line(at * 4 + i)) })),
      main_moves: GOALS[at % GOALS.length].steps.filter((s) => !s.withPrev).length, duration_seconds: GOALS[at % GOALS.length].steps.reduce((sum, s) => sum + (s.withPrev ? 0 : s.duration), 0),
    },
    ...(outcome ? { outcome } : {}), progress: { solved: 0, total: GOALS.length },
  });
  return {
    current: async () => (at >= 0 && !outcome ? session() : null),
    start: async () => { at += 1; startedAt = Date.now(); outcome = null; return session(); },
    guess: async (_id, optionId) => {
      const seconds = Math.max(0, Date.now() - startedAt - GRACE_MS) / 1000;
      const correct = optionId === answer();
      outcome = {
        correct, correct_option_id: answer(), points: correct ? Math.round(Math.max(MIN, MAX - ((MAX - MIN) * seconds) / FULL_SECONDS)) : 0, revealed_moves: 0,
        title: text(line(at * 4 + ((at + 1) % 4))), fun_fact: text("An invented goal: only the sample data knows it."), video_url: null, awards: NOTHING, session_state: "complete",
      };
      return outcome;
    },
    bonus: async () => ({ correct: false, correct_option_id: "o0", bonus_points: 0, awards: NOTHING }),
  };
}

export function GuessTheGoalLocal({ onExit }: { onExit: () => void }) {
  const leave = useRef(onExit);
  useEffect(() => { leave.current = onExit; });
  const deps = useMemo<GgtScreenDeps>(() => ({ api: makeApi(), guest: { onExit: () => leave.current(), signInHref: "#" } }), []);
  return <GuessTheGoalScreen deps={deps} />;
}
