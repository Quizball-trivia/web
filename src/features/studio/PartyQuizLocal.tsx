"use client";

import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import { PartyQuizResultsScreen } from "@/features/party/PartyQuizResultsScreen";
import { RealtimePartyQuizScreen } from "@/features/party/RealtimePartyQuizScreen";
import { CLUB } from "@/features/playground/fixtures/universe";
import { __setSocketOverride } from "@/lib/realtime/socket-client";
import type { ClientToServerEvents, MatchParticipant, ServerToClientEvents } from "@/lib/realtime/socket.types";
import type { User } from "@/lib/types";
import { useAuthStore } from "@/stores/auth.store";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";

/** Party Quiz against three bots with no server. Clocks and points mirror the backend's party-quiz-match-flow.ts and scoring.ts. */
const REVEAL_MS = 3_000;
const QUESTION_MS = 10_000;
const RESULT_MS = 3_200;
const pointsFor = (timeMs: number) => Math.ceil(Math.max(0, QUESTION_MS - Math.max(0, timeMs - 500)) / 1000) * 10;

/** Invented matches, with everything needed to answer in the question itself. The first option is the right one. */
const { aurora, brisa, nube } = CLUB;
const QUESTIONS: Array<[string, ...string[]]> = [
  [`${aurora} beat ${brisa} 3–1. How many goals were scored?`, "4", "3", "2", "5"],
  [`${nube} have 5 wins and 2 draws. How many points is that?`, "17", "15", "12", "19"],
  [`${brisa} were 2–0 down and won 3–2. How many did they score?`, "3", "2", "5", "1"],
  [`${aurora} have two players sent off. How many are left on the pitch?`, "9", "10", "8", "11"],
  [`${nube} lead 2–1 and concede once more. What is the score?`, "2–2", "3–1", "2–1", "1–2"],
  [`${brisa} score in the 90th minute, 3 minutes after ${aurora}. When did ${aurora} score?`, "87th", "93rd", "85th", "89th"],
  [`${aurora} won 1–0 away and drew 1–1 at home. What is the aggregate score?`, "2–1", "1–1", "2–2", "3–1"],
  [`${nube} score 4 of 5 penalties. How many did they miss?`, "1", "2", "0", "4"],
  [`${brisa} need 40 points and have 34. How many wins is that?`, "2", "1", "3", "6"],
  [`${aurora}, ${brisa} and ${nube} play each other once. How many matches?`, "3", "6", "2", "4"],
];

const ME = "studio-you";
const SEATS = [[ME, "You"], ["studio-bot-1", "Varelo"], ["studio-bot-2", "Montañés"], ["studio-bot-3", "Salcedal"]] as const;
const participants: MatchParticipant[] = SEATS.map(([userId, username], i) => ({ userId, username, avatarUrl: null, avatarCustomization: null, seat: i + 1, rankPoints: 100 }));

/** Runs one match by itself: asks, lets the bots answer, scores, and ends with the results. Returns how to stop it. */
function runMatch(matchId: string): { stop: () => void; answer: (choice: number, timeMs: number, qIndex: number) => void } {
  const store = useRealtimeMatchStore.getState;
  const timers = new Set<number>();
  const later = (work: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); work(); }, ms); timers.add(t); };
  const clear = () => { timers.forEach((t) => window.clearTimeout(t)); timers.clear(); };
  const score = new Map(SEATS.map(([id]) => [id as string, { points: 0, correct: 0, time: 0, answers: 0 }]));
  let at = 0;
  let version = 0;
  let open = false;
  let given = new Map<string, { choice: number | null; timeMs: number; points: number }>();
  // The right answer stands somewhere else each time.
  const rightAt = (i: number) => (i * 3 + 1) % 4;
  const options = (i: number) => { const [right, ...rest] = QUESTIONS[i].slice(1); rest.splice(rightAt(i), 0, right); return rest; };
  const average = (id: string) => { const s = score.get(id)!; return s.answers ? Math.round(s.time / s.answers) : null; };
  // Equal points: more right answers, then the faster player, then the seat.
  const slow = Number.MAX_SAFE_INTEGER;
  const order = () => [...score.keys()].sort((a, b) => score.get(b)!.points - score.get(a)!.points || score.get(b)!.correct - score.get(a)!.correct || (average(a) ?? slow) - (average(b) ?? slow));
  const standings = () => {
    const ranking = order();
    store().setPartyState({
      matchId, totalQuestions: QUESTIONS.length, currentQuestionIndex: at, leaderUserId: ranking[0], rankingOrder: ranking, stateVersion: ++version,
      players: SEATS.map(([id]) => ({ userId: id, totalPoints: score.get(id)!.points, correctAnswers: score.get(id)!.correct, answered: given.has(id), rank: ranking.indexOf(id) + 1, avgTimeMs: average(id) })),
    });
  };
  const give = (id: string, choice: number | null, timeMs: number) => {
    if (!open || given.has(id)) return;
    const right = choice === rightAt(at);
    const points = right ? pointsFor(timeMs) : 0;
    given.set(id, { choice, timeMs, points });
    const mine = score.get(id)!;
    score.set(id, { points: mine.points + points, correct: mine.correct + (right ? 1 : 0), time: mine.time + timeMs, answers: mine.answers + 1 });
    if (id === ME && choice !== null) store().setAnswerAck({ matchId, qIndex: at, questionKind: "multipleChoice", selectedIndex: choice, isCorrect: right, correctIndex: rightAt(at), myTotalPoints: score.get(ME)!.points, oppAnswered: given.size > 1, pointsEarned: points, phaseKind: "normal", phaseRound: at + 1 });
    standings();
    if (given.size === SEATS.length) settle();
  };
  const settle = () => {
    clear();
    for (const [id] of SEATS) if (!given.has(id)) given.set(id, { choice: null, timeMs: QUESTION_MS, points: 0 });
    open = false;
    store().setRoundResult({
      matchId, qIndex: at, questionKind: "multipleChoice", reveal: { kind: "multipleChoice", correctIndex: rightAt(at) }, rankingOrder: order(), phaseKind: "normal", phaseRound: at + 1,
      players: Object.fromEntries([...given].map(([id, g]) => [id, { selectedIndex: g.choice, isCorrect: g.choice === rightAt(at), timeMs: g.timeMs, pointsEarned: g.points, totalPoints: score.get(id)!.points, submittedOrderIds: [] }])),
    });
    standings();
    later(() => (at + 1 < QUESTIONS.length ? ask(at + 1) : finish()), RESULT_MS);
  };
  const ask = (i: number) => {
    [at, open, given] = [i, true, new Map()];
    const playable = Date.now() + REVEAL_MS;
    standings();
    store().setMatchQuestion({
      matchId, qIndex: i, total: QUESTIONS.length, playableAt: new Date(playable).toISOString(), deadlineAt: new Date(playable + QUESTION_MS).toISOString(), phaseKind: "normal", phaseRound: i + 1,
      question: { kind: "multipleChoice", id: `studio-${i}`, prompt: QUESTIONS[i][0], options: options(i), categoryName: "Sample data", difficulty: "medium" },
    });
    store().setQuestionPhase("reveal");
    later(() => store().setQuestionPhase("playing"), REVEAL_MS);
    for (const [id] of SEATS.slice(1)) {
      const timeMs = 1_800 + Math.random() * 6_500;
      const right = Math.random() < 0.65;
      later(() => give(id, right ? rightAt(i) : (rightAt(i) + 1 + Math.floor(Math.random() * 3)) % 4, timeMs), REVEAL_MS + timeMs);
    }
    later(settle, REVEAL_MS + QUESTION_MS);
  };
  const finish = () => {
    const ranking = order();
    const line = (id: string) => ({ totalPoints: score.get(id)!.points, correctAnswers: score.get(id)!.correct, avgTimeMs: average(id) });
    store().setFinalResults({
      matchId, winnerId: ranking[0], participants, totalQuestions: QUESTIONS.length, durationMs: 120_000, resultVersion: 1,
      players: Object.fromEntries(ranking.map((id) => [id, line(id)])), standings: ranking.map((id, i) => ({ userId: id, rank: i + 1, ...line(id) })),
    });
  };
  store().setMatchStart({ matchId, mode: "friendly", variant: "friendly_party_quiz", mySeat: 1, opponent: { id: SEATS[1][0], username: SEATS[1][1], avatarUrl: null }, participants });
  ask(0);
  return { stop: clear, answer: (choice, timeMs, qIndex) => { if (qIndex === at) give(ME, choice, timeMs); } };
}

export function PartyQuizLocal({ onExit }: { onExit: () => void }) {
  const [game, setGame] = useState(0);
  const [ready, setReady] = useState(false);
  const results = useRealtimeMatchStore((s) => s.match?.finalResults ?? null);
  useEffect(() => {
    const before = useAuthStore.getState();
    const { selfUserId } = useRealtimeMatchStore.getState();
    let match: ReturnType<typeof runMatch> | null = null;
    const socket = {
      id: "studio", connected: true, active: true, auth: {},
      emit: (event: string, payload?: { selectedIndex: number; timeMs: number; qIndex: number }) => { if (event === "match:answer" && payload) match?.answer(payload.selectedIndex, payload.timeMs, payload.qIndex); return socket; },
      on: () => socket, once: () => socket, off: () => socket, removeListener: () => socket, removeAllListeners: () => socket, connect: () => socket, disconnect: () => socket, listeners: () => [], listenersAny: () => [],
      get volatile() { return socket; },
    } as unknown as Socket<ServerToClientEvents, ClientToServerEvents>;
    __setSocketOverride(socket);
    useAuthStore.setState({ status: "authenticated", user: { id: ME, nickname: "You" } as unknown as User, hasBootstrapped: true });
    useRealtimeMatchStore.getState().reset();
    useRealtimeMatchStore.getState().setSelfUserId(ME);
    match = runMatch(`studio-party-${game}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the screen may only open once its match is there
    setReady(true);
    return () => {
      match?.stop();
      __setSocketOverride(null);
      useAuthStore.setState({ status: before.status, user: before.user, hasBootstrapped: before.hasBootstrapped });
      useRealtimeMatchStore.getState().reset();
      useRealtimeMatchStore.setState({ selfUserId });
    };
  }, [game]);
  if (!ready) return null;
  const again = () => setGame((g) => g + 1);
  if (results) return <PartyQuizResultsScreen finalResults={results} participants={participants} selfUserId={ME} hideXp onPlayAgain={again} onMainMenu={again} />;
  const leave = () => { onExit(); again(); };
  return <RealtimePartyQuizScreen key={game} onQuit={leave} onForfeit={leave} />;
}
