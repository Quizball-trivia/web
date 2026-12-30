'use client';

// Weekend League live-game client: one socket subscription (player or
// spectator) driving a screen state machine off the wl:* event stream.
//
// Ordering: every event carries a tournament-scoped `seq`; the subscribe ack
// returns the role cursor (live vs delayed stream head), and anything at or
// below the last seen seq is dropped. Gaps need no replay — dispatches are
// self-contained and reveal/game_result payloads carry ABSOLUTE standings, so
// the next event of each kind fully supersedes whatever was missed. All
// cursor/board/score state resets when the (tournament, role) target changes.
//
// Clocks: playableAt/deadlineAt are server-clock ms. The offset estimate keeps
// the MAX of (serverNowAtEmit − localNow) samples — the sample with the least
// network latency dominates, so countdowns lag the server as little as
// possible. Spectator dispatches arrive ~30s after the live window; their
// attempt window is remapped onto the delayed emission time so replay timing
// matches what live players experienced.
//
// Scoring: per-attempt, exactly once. An accepted ack adds points only the
// first time for that attempt; a void event refunds them (the backend zeroes
// accepted answers on voided attempts).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { connectSocket, reconnectSocket } from '@/lib/realtime/socket-client';
import type {
  WlAnswerAck,
  WlBoardRow,
  WlDispatchEventPayload,
  WlEventPayload,
  WlFinalResultEventPayload,
  WlGameResultEventPayload,
  WlPhaseEventPayload,
  WlRevealEventPayload,
  WlSkyLatePayload,
  WlSubscribeSnapshot,
} from '@/lib/realtime/socket.types';
import { useAuthStore } from '@/stores/auth.store';

export type WlLiveScreen =
  | { kind: 'waiting' }
  | { kind: 'question'; attempt: WlDispatchEventPayload; answer: WlAnswerAck | null }
  | { kind: 'reveal'; attempt: WlDispatchEventPayload | null; reveal: WlRevealEventPayload; answer: WlAnswerAck | null }
  | { kind: 'game_result'; result: WlGameResultEventPayload; eliminated: boolean }
  | { kind: 'final_result'; result: WlFinalResultEventPayload; champion: boolean }
  | { kind: 'cancelled' };

export interface WlLiveState {
  connected: boolean;
  subscribed: boolean;
  denied: 'not_entered' | 'not_found' | 'invalid' | null;
  screen: WlLiveScreen;
  /** Latest absolute top board (from the last reveal/game_result). */
  board: WlBoardRow[];
  /** Cumulative points this game, from answer acks (authoritative per-answer). */
  score: number;
  gameIndex: number;
  /** serverNow() – estimate of the backend clock. */
  serverNow: () => number;
  submitAnswer: (answer: unknown) => void;
  /** Last submit's ack (also embedded in the question screen). */
  lastAck: WlAnswerAck | null;
  /** Bumps when a rejected ack unlocks the question — UIs reset their choice. */
  retryNonce: number;
  /** Snapshot-restored money-drop budget for a specific attempt (reconnects). */
  snapshotMoneyBudget: { attemptId: string; budget: number } | null;
  /** The attempt whose typed answer lost its reply to a disconnect and is being asked about again. */
  recovering: string | null;
  /** Your Sky Shot answers that were settled in the background, oldest first. */
  late: WlSkyLatePayload[];
}

/** How long a typed Sky Shot answer may wait for its reply: the server's live check (6 s) and the network. */
const SKY_ACK_MS = 9_000;
/** At the reveal the stored answer comes back at once, and the next question is about 4 s away: ask again this soon,
    still listening for the earlier reply (a slow line's first one may be the only one in time). */
const SKY_REVEAL_AGAIN_MS = 1_500;
const SKY_REVEAL_RETRIES = 3;
/** A pause before asking again after a server error (a timeout has already waited). */
const SKY_ERROR_RETRY_MS = 400;
/** A Sky Shot question can stay open this long past its deadline: an answer sent in time is still being checked. */
const SKY_LATE_MS = 6_000;
const openUntil = (attempt: { kind: string; deadlineAt: number }): number => attempt.deadlineAt + (attempt.kind === 'sky_shot' ? SKY_LATE_MS : 0);

export function useWlLive(tournamentId: string, role: 'player' | 'spectator'): WlLiveState {
  const selfUserId = useAuthStore((s) => s.user?.id ?? null);
  const [connected, setConnected] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [denied, setDenied] = useState<WlLiveState['denied']>(null);
  const [screen, setScreen] = useState<WlLiveScreen>({ kind: 'waiting' });
  const [board, setBoard] = useState<WlBoardRow[]>([]);
  const [score, setScore] = useState(0);
  const [snapshotMoneyBudget, setSnapshotMoneyBudget] = useState<{ attemptId: string; budget: number } | null>(null);
  const [gameIndex, setGameIndex] = useState(0);
  const [lastAck, setLastAck] = useState<WlAnswerAck | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [recovering, setRecoveringState] = useState<string | null>(null);
  const [late, setLate] = useState<WlSkyLatePayload[]>([]);
  const recoveringRef = useRef<string | null>(null);
  const setRecovering = useCallback((attemptId: string | null) => {
    recoveringRef.current = attemptId;
    setRecoveringState(attemptId);
  }, []);

  const lastSeqRef = useRef(-1);
  const screenRef = useRef<WlLiveScreen>({ kind: 'waiting' });
  const clockOffsetRef = useRef(Number.NEGATIVE_INFINITY);
  const currentAttemptRef = useRef<WlDispatchEventPayload | null>(null);
  const answeredRef = useRef<WlAnswerAck | null>(null);
  const inFlightRef = useRef<string | null>(null);
  const inFlightAnswerRef = useRef<unknown>(null);
  /** Sky Shot: a reply for this question was lost (disconnect, timeout), so the server may hold a scored answer this
      client never heard of. Kept until an accepted answer or the next question; the reveal always settles it, since a
      closed question gives back the stored answer whatever is sent. */
  const lostRef = useRef<{ attemptId: string; answer: unknown; askedAtReveal: boolean } | null>(null);
  const deliverRef = useRef<(attempt: WlDispatchEventPayload, answer: unknown) => void>(() => {});
  /** The latest send: a reply to an earlier one no longer speaks for the player. */
  const requestRef = useRef(0);
  /** attempt_id → points credited to the local score (for void refunds). */
  const scoredRef = useRef<Map<string, number>>(new Map());
  const lastGameIndexRef = useRef<number | null>(null);
  const pendingQuestionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Any event accepted since the LAST subscribe emit (not since mount). */
  const eventSinceSubscribeRef = useRef(false);
  /** A void arrived since the last subscribe — the snapshot score may
      predate it, so the authoritative-max merge must not resurrect it. */
  const voidSinceSubscribeRef = useRef(false);

  const serverNow = useCallback(
    () => Date.now() + (Number.isFinite(clockOffsetRef.current) ? clockOffsetRef.current : 0),
    [],
  );

  // A subscribe already replaces the socket's WL room. Unsubscribe only when
  // this hook actually unmounts: emitting it from the target effect cleanup
  // races the next role's async subscribe handler and can remove its new room.
  useEffect(() => {
    const socket = connectSocket();
    return () => {
      socket.emit('wl:unsubscribe');
    };
  }, []);

  useEffect(() => {
    const socket = connectSocket();
    let disposed = false;

    // Fresh target (tournament/role) — nothing from the previous stream may
    // leak: the new tournament's seqs restart lower, so a stale cursor would
    // silently discard every event forever.
    lastSeqRef.current = -1;
    clockOffsetRef.current = Number.NEGATIVE_INFINITY;
    currentAttemptRef.current = null;
    answeredRef.current = null;
    inFlightRef.current = null;
    lostRef.current = null;
    setRecovering(null);
    scoredRef.current = new Map();
    lastGameIndexRef.current = null;
    screenRef.current = { kind: 'waiting' };
    setScreen({ kind: 'waiting' });
    setBoard([]);
    setScore(0);
    setGameIndex(0);
    setLastAck(null);
    setLate([]);
    setDenied(null);

    const accept = (event: WlEventPayload): boolean => {
      if (event.tournamentId !== tournamentId) return false;
      if (event.seq <= lastSeqRef.current) return false;
      lastSeqRef.current = event.seq;
      eventSinceSubscribeRef.current = true;
      // Max over samples: the least-latency packet gives the best estimate.
      clockOffsetRef.current = Math.max(
        clockOffsetRef.current,
        event.serverNowAtEmit - Date.now(),
      );
      return true;
    };

    const clearPendingQuestion = () => {
      if (pendingQuestionTimerRef.current != null) {
        clearTimeout(pendingQuestionTimerRef.current);
        pendingQuestionTimerRef.current = null;
      }
    };

    const apply = (next: WlLiveScreen) => {
      screenRef.current = next;
      setScreen(next);
    };

    const forgetLost = () => {
      lostRef.current = null;
      setRecovering(null);
    };

    /** Asks again for a lost answer's verdict: at once while the clock runs (a resend waits for the running check), and
        at the reveal, when the stored answer is final. */
    const recover = () => {
      const lost = lostRef.current;
      if (!lost || !socket.connected) return;
      const attempt = currentAttemptRef.current;
      if (!attempt || attempt.attempt_id !== lost.attemptId || answeredRef.current != null) {
        forgetLost();
        return;
      }
      const cur = screenRef.current;
      if (cur.kind === 'reveal' && cur.reveal.attempt_id === lost.attemptId) {
        if (lost.askedAtReveal) return;
        lost.askedAtReveal = true;
        setRecovering(lost.attemptId);
        deliverRef.current(attempt, lost.answer);
      } else if (recoveringRef.current === lost.attemptId && inFlightRef.current == null && serverNow() < attempt.deadlineAt) {
        deliverRef.current(attempt, lost.answer);
      }
    };

    const showQuestion = (attempt: WlDispatchEventPayload) => {
      if (disposed || currentAttemptRef.current?.attempt_id !== attempt.attempt_id) return;
      apply({ kind: 'question', attempt, answer: answeredRef.current });
    };

    const onDispatch = (event: WlDispatchEventPayload) => {
      if (!accept(event)) return;
      // Spectators replay a 30s-delayed stream: the original live window is
      // long gone, so replay it relative to this (delayed) emission.
      const attempt: WlDispatchEventPayload = event.spectator
        ? {
            ...event,
            playableAt: event.serverNowAtEmit,
            deadlineAt: event.serverNowAtEmit + (event.deadlineAt - event.playableAt),
          }
        : event;
      // New game (first slot missed or not): reset the per-game score.
      if (lastGameIndexRef.current !== attempt.game_index) {
        lastGameIndexRef.current = attempt.game_index;
        setScore(0);
        scoredRef.current = new Map();
      }
      // A re-broadcast (or snapshot-then-event overlap) of the SAME attempt
      // must not wipe an answer already given to it.
      const sameAttempt = currentAttemptRef.current?.attempt_id === attempt.attempt_id;
      currentAttemptRef.current = attempt;
      if (!sameAttempt) {
        answeredRef.current = null;
        inFlightRef.current = null;
        forgetLost();
        setLastAck(null);
      }
      setGameIndex(attempt.game_index);
      clearPendingQuestion();
      // Show the new question IMMEDIATELY: the dispatch lead IS the reading
      // grace (timer held at full until playableAt), and round intros render
      // inside it. Holding the old reveal here consumed the entire lead and
      // no player ever saw the grace. The round-end standings beat is
      // protected server-side by the 6s breather, not by this hold.
      apply({ kind: 'question', attempt, answer: answeredRef.current });
    };

    const onReveal = (event: WlRevealEventPayload) => {
      if (!accept(event)) return;
      setBoard(event.board ?? []);
      const attempt = currentAttemptRef.current;
      // Only pause on the reveal when it closes the question being shown;
      // late reveals (after the next dispatch) just refresh the board.
      if (attempt && attempt.attempt_id === event.attempt_id) {
        // The attempt is over — a pending timer must not resurrect its
        // (now expired) question screen over this reveal.
        clearPendingQuestion();
        // The board is absolute: a Sky Shot answer whose ack is late (its check ended at the whistle) is in it already,
        // and so is one a reconnect's snapshot missed.
        const mine = attempt.kind === 'sky_shot' && selfUserId != null ? (event.board ?? []).find((r) => r.user_id === selfUserId) : undefined;
        if (mine) {
          if (!scoredRef.current.has(attempt.attempt_id)) scoredRef.current.set(attempt.attempt_id, 0);
          setScore(mine.points);
        }
        // A reply still on its way may never come, and the next question would drop it: ask for the stored answer now.
        if (attempt.kind === 'sky_shot' && inFlightRef.current === attempt.attempt_id && lostRef.current == null) {
          lostRef.current = { attemptId: attempt.attempt_id, answer: inFlightAnswerRef.current, askedAtReveal: false };
        }
        apply({ kind: 'reveal', attempt, reveal: event, answer: answeredRef.current });
        recover();
      }
    };

    const onVoid = (event: WlEventPayload) => {
      if (!accept(event)) return;
      voidSinceSubscribeRef.current = true;
      const voided = event as { attempt_id?: string };
      const attemptId = voided.attempt_id;
      // The backend zeroes every accepted answer on a voided attempt — refund
      // any points we credited locally.
      if (attemptId && scoredRef.current.has(attemptId)) {
        const pts = scoredRef.current.get(attemptId)!;
        scoredRef.current.delete(attemptId);
        setScore((s) => Math.max(0, s - pts));
      }
      if (currentAttemptRef.current?.attempt_id === attemptId) {
        currentAttemptRef.current = null;
        answeredRef.current = null;
        inFlightRef.current = null;
        forgetLost();
        clearPendingQuestion();
        apply({ kind: 'waiting' });
      }
    };

    const onGameResult = (event: WlGameResultEventPayload) => {
      if (!accept(event)) return;
      setBoard(event.board ?? []);
      // The board is absolute — reconcile the local ack-sum with our own row
      // (server-side awards, e.g. a voided final money-drop slot, have no ack).
      const mine = selfUserId != null
        ? (event.board ?? []).find((r) => r.user_id === selfUserId)
        : undefined;
      if (mine) setScore(mine.points);
      currentAttemptRef.current = null;
      forgetLost();
      clearPendingQuestion();
      const eliminated =
        selfUserId != null && (event.eliminated_user_ids ?? []).includes(selfUserId);
      apply({ kind: 'game_result', result: event, eliminated });
    };

    const onFinalResult = (event: WlFinalResultEventPayload) => {
      if (!accept(event)) return;
      setBoard(event.board ?? []);
      currentAttemptRef.current = null;
      forgetLost();
      clearPendingQuestion();
      apply({
        kind: 'final_result',
        result: event,
        champion: selfUserId != null && event.champion_user_id === selfUserId,
      });
    };

    const onPhase = (event: WlEventPayload) => {
      if (!accept(event)) return; // keeps cursor + clock fresh; screens flow from the other events
      const { board: rows, game_index } = event as WlPhaseEventPayload;
      if (!rows || game_index !== lastGameIndexRef.current) return;
      setBoard(rows);
      // Absolute, without the question that is still open: its points are only known here.
      const mine = selfUserId != null ? rows.find((r) => r.user_id === selfUserId) : undefined;
      const cur = screenRef.current;
      if (mine) setScore(mine.points + (cur.kind === 'question' ? scoredRef.current.get(cur.attempt.attempt_id) ?? 0 : 0));
    };

    /** An answer checked in the background. For the question on screen it is an accepted answer like any other; the
        points of an earlier question come with the next board. */
    const onSkyLate = (event: WlSkyLatePayload) => {
      if (event.tournamentId !== tournamentId) return;
      setLate((all) => [...all, event]);
      const cur = screenRef.current;
      const shown = cur.kind === 'question' ? cur.attempt.attempt_id : cur.kind === 'reveal' ? cur.reveal.attempt_id : null;
      if (event.result !== 'right' || shown !== event.attempt_id || currentAttemptRef.current?.attempt_id !== shown) return;
      const ack: WlAnswerAck = { accepted: true, correct: true, points: event.points, elapsedMs: event.elapsedMs, answer_id: event.answer_id, sky: event.sky };
      const before = scoredRef.current.get(shown) ?? 0;
      // A better answer stands already.
      if (answeredRef.current?.accepted && answeredRef.current.points >= event.points) return;
      // A snapshot asked for before this must not take it back.
      eventSinceSubscribeRef.current = true;
      scoredRef.current.set(shown, event.points);
      if (cur.kind === 'question') setScore((s) => s + event.points - before);
      answeredRef.current = ack;
      inFlightRef.current = null;
      forgetLost();
      if (cur.kind === 'question' || cur.kind === 'reveal') apply({ ...cur, answer: ack });
    };

    const onCancellation = (event: WlEventPayload) => {
      if (!accept(event)) return;
      currentAttemptRef.current = null;
      inFlightRef.current = null;
      forgetLost();
      clearPendingQuestion();
      apply({ kind: 'cancelled' });
    };

    socket.on('wl:dispatch', onDispatch);
    socket.on('wl:reveal', onReveal);
    socket.on('wl:void', onVoid);
    socket.on('wl:game_result', onGameResult);
    socket.on('wl:final_result', onFinalResult);
    socket.on('wl:phase', onPhase);
    socket.on('wl:clue_reveal', onPhase);
    socket.on('wl:cancellation', onCancellation);
    socket.on('wl:sky_late', onSkyLate);

    const hydrate = (snapshot: WlSubscribeSnapshot) => {
      clockOffsetRef.current = Math.max(
        clockOffsetRef.current,
        snapshot.server_now - Date.now(),
      );
      if (snapshot.attempt != null && typeof snapshot.money_budget === 'number') {
        setSnapshotMoneyBudget({ attemptId: snapshot.attempt.attempt_id, budget: snapshot.money_budget });
      }
      // Room events can beat the ack callback (the server emits to the room
      // the moment we join, before the ack round-trips). If ANY event has
      // arrived since this subscribe was sent, the live stream is ahead of
      // the snapshot — never regress the screen. But recovery of a dropped
      // ack must still work: when the snapshot describes the SAME attempt
      // the stream has current (and the same game), merge in the stored
      // answer and the authoritative score without touching the screen kind.
      if (eventSinceSubscribeRef.current) {
        setBoard((current) => (current.length > 0 ? current : snapshot.board ?? []));
        // The authoritative score stands per game even when the snapshot's
        // attempt is already gone (it froze between our answer and the
        // reconnect) — local score can only be missing acks, never ahead.
        // Unless a VOID raced past the ack: the snapshot may then include
        // points the void just took away, so skip the merge (the next
        // reveal board is absolute and self-corrects).
        if (snapshot.game_index === lastGameIndexRef.current && !voidSinceSubscribeRef.current) {
          setScore((s) => Math.max(s, snapshot.score));
        }
        // Recover the caller's verdict for whatever the screen shows:
        // the active attempt (your_answer) or an already-frozen one
        // (your_last_answer, attempt-identified).
        const cur = screenRef.current;
        const curAttempt = currentAttemptRef.current;
        if (
          curAttempt &&
          snapshot.attempt?.attempt_id === curAttempt.attempt_id &&
          snapshot.game_index === lastGameIndexRef.current &&
          answeredRef.current == null &&
          snapshot.your_answer
        ) {
          const priorAck: WlAnswerAck = { accepted: true, ...snapshot.your_answer };
          answeredRef.current = priorAck;
          scoredRef.current.set(curAttempt.attempt_id, snapshot.your_answer.points);
          if (cur.kind === 'question' && cur.attempt.attempt_id === curAttempt.attempt_id) {
            apply({ ...cur, answer: priorAck });
          } else if (cur.kind === 'reveal' && cur.reveal.attempt_id === curAttempt.attempt_id) {
            apply({ ...cur, answer: priorAck });
          }
        } else if (
          cur.kind === 'reveal' &&
          cur.answer == null &&
          snapshot.your_last_answer?.attempt_id === cur.reveal.attempt_id
        ) {
          // The attempt froze before the snapshot was built — the persisted
          // answer still carries the verdict for the reveal on screen.
          const recovered: WlAnswerAck = { accepted: true, ...snapshot.your_last_answer };
          scoredRef.current.set(cur.reveal.attempt_id, recovered.points);
          if (curAttempt?.attempt_id === cur.reveal.attempt_id) answeredRef.current = recovered;
          apply({ ...cur, answer: recovered });
        }
        return;
      }
      setBoard(snapshot.board ?? []);
      setGameIndex(snapshot.game_index);
      lastGameIndexRef.current = snapshot.game_index;
      scoredRef.current = new Map();
      // The snapshot score is authoritative (persisted + in-flight accepted).
      setScore(snapshot.score);
      if (snapshot.status === 'cancelled' || snapshot.status === 'voided') {
        currentAttemptRef.current = null;
        clearPendingQuestion();
        apply({ kind: 'cancelled' });
        return;
      }
      const attempt = snapshot.attempt;
      if (attempt && openUntil(attempt) > serverNow()) {
        const restored: WlDispatchEventPayload = {
          ...attempt,
          type: 'dispatch',
          tournamentId,
          seq: lastSeqRef.current,
          serverNowAtEmit: snapshot.server_now,
        };
        // A snapshot read before the answer (or a better one) was stored never takes back what was accepted here.
        const known = currentAttemptRef.current?.attempt_id === attempt.attempt_id ? answeredRef.current : null;
        const kept = known?.accepted && (!snapshot.your_answer || known.points > snapshot.your_answer.points) ? known : null;
        if (kept) setScore(snapshot.score + kept.points - (snapshot.your_answer?.points ?? 0));
        const priorAck: WlAnswerAck | null = kept ?? (snapshot.your_answer ? { accepted: true, ...snapshot.your_answer } : null);
        // An answer still waiting for its ack on this socket keeps waiting: it resolves or times out by itself (a
        // disconnect has already dropped it). Reopening the box here let a second answer take the first one's reply.
        const waiting = inFlightRef.current === attempt.attempt_id && !priorAck;
        currentAttemptRef.current = restored;
        answeredRef.current = priorAck;
        if (!waiting) inFlightRef.current = null;
        if (priorAck?.accepted) {
          scoredRef.current.set(attempt.attempt_id, priorAck.points);
        }
        clearPendingQuestion();
        apply({ kind: 'question', attempt: restored, answer: priorAck });
      } else if (screenRef.current.kind === 'question' && !(snapshot.status.endsWith('_live') && openUntil(screenRef.current.attempt) > serverNow())) {
        // The question we were on is over and nothing newer is in flight.
        currentAttemptRef.current = null;
        clearPendingQuestion();
        apply({ kind: 'waiting' });
      } else {
        // Still on screen but already closed (its reveal is on the way), or its reveal is up without your verdict: the
        // snapshot's score holds the answer's points, so a late ack must not add them again.
        const cur = screenRef.current;
        const last = snapshot.your_last_answer;
        const shown = cur.kind === 'question' ? cur.attempt.attempt_id : cur.kind === 'reveal' ? cur.reveal.attempt_id : null;
        if (last && last.attempt_id === shown) {
          scoredRef.current.set(last.attempt_id, last.points);
          if ((cur.kind === 'question' || cur.kind === 'reveal') && cur.answer == null) {
            const recovered: WlAnswerAck = { accepted: true, ...last };
            answeredRef.current = recovered;
            inFlightRef.current = null;
            apply({ ...cur, answer: recovered });
          }
        }
      }
    };

    const subscribe = () => {
      eventSinceSubscribeRef.current = false;
      voidSinceSubscribeRef.current = false;
      // A resubscribe reports the last seq this client actually received so
      // the server backfills events broadcast while the socket was down.
      // Best-effort: if a newer live event races ahead of the backfill the
      // monotonic gate below drops the replay, which is exactly today's
      // behavior — screens are absolute payloads and self-heal on the next
      // event, so no ordering machinery is worth the race-defense cost here.
      socket.emit('wl:subscribe', {
        tournament_id: tournamentId,
        role,
        ...(lastSeqRef.current > 0 ? { last_seq: lastSeqRef.current } : {}),
      }, (result) => {
        if (disposed) return;
        if (!result.ok) {
          setDenied(result.reason ?? 'invalid');
          setSubscribed(false);
          // Answering needs no subscription: a lost answer still gets its verdict, or its box back.
          recover();
          return;
        }
        // The role cursor marks the stream head at join — older events are
        // gone (and unnecessary; payloads are absolute). Never move the
        // cursor backwards on a resubscribe.
        lastSeqRef.current = Math.max(lastSeqRef.current, result.seq ?? -1);
        setDenied(null);
        setSubscribed(true);
        if (result.snapshot) hydrate(result.snapshot);
        if (answeredRef.current != null) {
          // The snapshot settled it: a lookup still on its way has nothing left to ask.
          inFlightRef.current = null;
          forgetLost();
        }
        recover();
      });
    };

    const onConnect = () => {
      setConnected(true);
      subscribe(); // also runs on every reconnect — rooms don't survive disconnects
    };
    const onDisconnect = () => {
      // Socket.IO discards pending ack callbacks on disconnect — a submit
      // that was in flight will never resolve, so unlock it for a retry
      // (the backend dedupes and returns the stored result idempotently).
      // The choice UI holds its pick until retryNonce bumps; without this an
      // unanswered question stays functionally locked after the reconnect.
      // A typed Sky Shot answer may already be scored, or still be checked: its verdict is asked for again on reconnect
      // and the box stays shut meanwhile. Unlocking it showed a miss at the reveal while the board counted the points.
      const attempt = currentAttemptRef.current;
      if (attempt?.kind === 'sky_shot' && inFlightRef.current === attempt.attempt_id && answeredRef.current == null) {
        lostRef.current = { attemptId: attempt.attempt_id, answer: inFlightAnswerRef.current, askedAtReveal: false };
        setRecovering(attempt.attempt_id);
      }
      inFlightRef.current = null;
      requestRef.current += 1;
      if (answeredRef.current == null && attempt != null && recoveringRef.current !== attempt.attempt_id) {
        setRetryNonce((n) => n + 1);
      }
      setConnected(false);
      setSubscribed(false);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    if (socket.connected) onConnect();

    // Phones lock/background while players wait out the pre-game screens
    // (check-in → kickoff): the frozen tab's socket dies or silently drops out
    // of the WL room, and nothing re-syncs on return until socket.io's own
    // ping timeout notices — players sat on a frozen waiting screen through
    // the final's first questions until they hard-refreshed. On foreground:
    // force a reconnect when the socket is down (the manager's backoff timer
    // may have been throttled away while hidden), and resubscribe when it
    // claims to be up — the subscribe ack backfills missed events and its
    // snapshot restores the current question either way.
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || disposed) return;
      if (!socket.connected) {
        reconnectSocket();
        return;
      }
      subscribe();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      // Nothing is sent again once the show is left.
      inFlightRef.current = null;
      lostRef.current = null;
      recoveringRef.current = null;
      requestRef.current += 1;
      clearPendingQuestion();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('wl:dispatch', onDispatch);
      socket.off('wl:reveal', onReveal);
      socket.off('wl:void', onVoid);
      socket.off('wl:game_result', onGameResult);
      socket.off('wl:final_result', onFinalResult);
      socket.off('wl:phase', onPhase);
      socket.off('wl:clue_reveal', onPhase);
      socket.off('wl:cancellation', onCancellation);
      socket.off('wl:sky_late', onSkyLate);
    };
    // serverNow is a stable callback (reads a ref).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tournamentId, role, selfUserId]);

  /** Sends an answer and settles its ack. */
  const deliver = useCallback(
    (attempt: WlDispatchEventPayload, answer: unknown) => {
      const attemptId = attempt.attempt_id;
      inFlightRef.current = attemptId;
      inFlightAnswerRef.current = answer;
      const request = ++requestRef.current;
      const sky = attempt.kind === 'sky_shot';
      const isRevealed = () => {
        const cur = screenRef.current;
        return cur.kind === 'reveal' && cur.reveal.attempt_id === attemptId;
      };
      /** No verdict yet, and the answer may still have scored: not a miss until the server says so. */
      const keepWaiting = () => {
        inFlightRef.current = null;
        setRecovering(attemptId);
      };

      let retriesLeft = !sky ? 2 : isRevealed() ? SKY_REVEAL_RETRIES : 1;
      let waiting = 0;
      const again = () => {
        retriesLeft -= 1;
        send();
      };
      const againIn = (ms: number, still: () => boolean = () => true) => {
        setTimeout(() => {
          const live = requestRef.current === request && inFlightRef.current === attemptId && currentAttemptRef.current?.attempt_id === attemptId;
          if (live && retriesLeft > 0 && still()) again();
        }, ms);
      };

      const send = () => {
        // socket.timeout() rewrites ack callbacks to (err, res); our manual
        // event map doesn't model that transform, hence the local cast.
        // Sky Shot: the reply can wait for the live answer check.
        const atReveal = sky && isRevealed();
        let heard = false;
        waiting += 1;
        if (atReveal) againIn(SKY_REVEAL_AGAIN_MS, () => !heard);
        const emitter = connectSocket().timeout(sky && !atReveal ? SKY_ACK_MS : 4_000) as unknown as {
          emit: (
            event: 'wl:answer',
            data: { tournament_id: string; attempt_id: string; answer: unknown },
            cb: (err: Error | null, ack?: WlAnswerAck) => void,
          ) => void;
        };
        emitter.emit(
          'wl:answer',
          { tournament_id: tournamentId, attempt_id: attemptId, answer },
          (err: Error | null, ack?: WlAnswerAck) => {
            heard = true;
            waiting -= 1;
            // Scope everything to the attempt this submit belonged to — a late
            // ack for a previous attempt must not lock or score the next one.
            if (currentAttemptRef.current?.attempt_id !== attemptId) {
              if (inFlightRef.current === attemptId) inFlightRef.current = null;
              return;
            }
            // Only an accepted answer still counts once this send was given up on (a disconnect): anything else would
            // speak for the answer typed after it.
            if (requestRef.current !== request && !ack?.accepted) return;
            // Settled already, by the snapshot or by the other lookup of this reveal.
            // (Only a better answer than the one a background check brought meanwhile still changes it.)
            const better = ack?.accepted === true && answeredRef.current?.accepted === true && ack.points > answeredRef.current.points;
            if (sky && !better && (inFlightRef.current !== attemptId || answeredRef.current?.accepted) && (!ack?.accepted || answeredRef.current?.accepted)) return;
            const cur = screenRef.current;
            const revealed = isRevealed();
            // A server error says nothing about a typed answer, which may be stored already: the same as no reply.
            const failed = sky && ack != null && !ack.accepted && ack.reason === 'invalid';
            if (err || !ack || failed) {
              // Timed out / dropped. The backend accepts duplicates
              // idempotently (returns the stored result), so retrying while
              // the window is open is safe — but only while OUR lock is
              // still held (a disconnect clears it and may have already
              // allowed a fresh manual submit).
              if (inFlightRef.current !== attemptId) return;
              if (sky && lostRef.current == null) lostRef.current = { attemptId, answer, askedAtReveal: false };
              if (sky && !revealed && attempt.deadlineAt <= serverNow()) {
                keepWaiting();
                return;
              }
              if (atReveal) {
                // Another lookup may still answer; a timed-out one has been followed up already.
                if (failed && retriesLeft > 0) againIn(SKY_ERROR_RETRY_MS);
                if (waiting > 0 || retriesLeft > 0) return;
              } else if (retriesLeft > 0 && attempt.deadlineAt > serverNow()) {
                if (failed) againIn(SKY_ERROR_RETRY_MS);
                else again();
                return;
              }
              if (sky && revealed) {
                // Nobody could say: it stays open (never a miss) until a reconnect or the next question.
                if (lostRef.current?.attemptId === attemptId) lostRef.current.askedAtReveal = false;
                keepWaiting();
                return;
              }
              inFlightRef.current = null;
              setRecovering(null);
              // Give up: unlock the choice UI so the player can try again.
              setRetryNonce((n) => n + 1);
              return;
            }
            if (sky && lostRef.current?.attemptId === attemptId && !ack.accepted && ack.reason === 'closed' && !revealed) {
              keepWaiting();
              return;
            }
            inFlightRef.current = null;
            setRecovering(null);
            setLastAck(ack);
            // A reveal can race ahead of the ack — the late ack must still
            // land on the reveal screen so the personal verdict shows.
            const onThisQuestion = (cur.kind === 'question' && cur.attempt.attempt_id === attemptId) || revealed;
            if (ack.accepted || ack.reason === 'duplicate') {
              answeredRef.current = ack;
              lostRef.current = null;
              if (ack.accepted && (better || !scoredRef.current.has(attemptId))) {
                const before = scoredRef.current.get(attemptId) ?? 0;
                scoredRef.current.set(attemptId, ack.points);
                // At the reveal the board has said what the score is.
                if (!better || !revealed) setScore((s) => s + ack.points - before);
              }
              if (onThisQuestion) {
                const next = { ...cur, answer: ack };
                screenRef.current = next;
                setScreen(next);
              }
            } else if (ack.reason === 'wrong' || ack.reason === 'unsure' || ack.reason === 'later' || ack.reason === 'locked') {
              // Sky Shot: a wrong (or unconfirmed) typed answer — the view shows it (lastAck) and the player types again.
              answeredRef.current = null;
            } else {
              // Rejected (closed/invalid/…): leave the question unlocked so
              // the player can answer again inside the window.
              answeredRef.current = null;
              setRetryNonce((n) => n + 1);
              if (onThisQuestion) {
                const next = { ...cur, answer: null };
                screenRef.current = next;
                setScreen(next);
              }
            }
          },
        );
      };
      send();
    },
    [tournamentId, serverNow, setRecovering],
  );
  useEffect(() => { deliverRef.current = deliver; }, [deliver]);

  const submitAnswer = useCallback(
    (answer: unknown) => {
      const attempt = currentAttemptRef.current;
      if (!attempt || role !== 'player') return;
      // Single-flight per attempt: no resubmits while an ack is pending (or
      // a lost one is being asked for again), no resubmits after an ACCEPTED
      // ack. Rejections other than `duplicate` (e.g. `closed` from a
      // too-early click) unlock so the player can try again inside the window.
      if (inFlightRef.current === attempt.attempt_id || recoveringRef.current === attempt.attempt_id) return;
      const prior = answeredRef.current;
      if (prior && (prior.accepted || prior.reason === 'duplicate')) return;
      deliver(attempt, answer);
    },
    [role, deliver],
  );

  return useMemo(
    () => ({
      connected,
      subscribed,
      denied,
      screen,
      board,
      score,
      gameIndex,
      serverNow,
      submitAnswer,
      lastAck,
      retryNonce,
      snapshotMoneyBudget,
      recovering,
      late,
    }),
    [connected, subscribed, denied, screen, board, score, gameIndex, serverNow, submitAnswer, lastAck, retryNonce, snapshotMoneyBudget, recovering, late],
  );
}
