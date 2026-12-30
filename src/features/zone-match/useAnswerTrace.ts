'use client';

import { useEffect, useMemo, useRef } from 'react';
import { getServerReach } from '@/lib/realtime/connection-health';
import { trackEvent } from '@/lib/posthog';
import { isRefusal, newTrace, traceReason, traceWanted, type AnswerTrace } from './zoneMatch.answerTrace';
import { LATE_ANSWER_MS, type MatchState } from './zoneMatch.machine';

const GAP_CHECK_MS = 100;

/** Watches the open question's answers (presses, clicks, sends) and reports how a missed one was missed. */
export function useAnswerTrace({ matchId, match, nowMs, error, refused, resentOnConnect }: {
  matchId: string; match: MatchState; nowMs: () => number; error: string | null;
  /** The command `error` is about, when the server refused one by name (null: a fault of the room itself). */
  refused: { type: string; key?: number } | null;
  /** The unanswered commands a returning connection sent again by itself: a retry too. */
  resentOnConnect?: readonly { type: string; key?: number }[];
}) {
  const open = useRef<AnswerTrace | null>(null);
  const mcq = match.mcq;
  const key = match.battleStep === 'mcq' && mcq ? mcq.key : null;
  const openAt = mcq?.startedAt ?? 0;
  const closeAt = (mcq?.deadline ?? 0) - (mcq?.squeeze?.player ?? 0) + LATE_ANSWER_MS;
  // A Second Ball's first miss is an answer that arrived.
  const mine = mcq?.answers.player ?? mcq?.firstMiss.player ?? null;
  const shownKey = mcq?.key ?? null;
  const { stage, duelNo } = match;

  // Both before the report below: a refusal or a reconnect can come together with the reveal that ends the question.
  useEffect(() => {
    const trace = open.current;
    if (!error || !trace || trace.sentMs === null) return;
    // A refusal without its command is about one already settled, not this answer.
    if (refused ? refused.type === 'answer' && refused.key === trace.key : !isRefusal(error)) trace.error = error;
  }, [error, refused]);

  useEffect(() => {
    const trace = open.current;
    if (trace && resentOnConnect?.some((command) => command.type === 'answer' && command.key === trace.key)) trace.retries += 1;
  }, [resentOnConnect]);

  useEffect(() => {
    const trace = open.current;
    if (trace && trace.key !== key) {
      open.current = null;
      // A question that was skipped over (a missed state) has no known outcome.
      const answered = shownKey === trace.key ? mine !== null : null;
      if (answered !== null && traceWanted(trace, answered)) {
        trackEvent('kickoff_answer_trace', {
          match_id: matchId, stage, question_no: duelNo, reason: traceReason(trace, answered), answered,
          seen_ms: trace.seenMs, open_ms: trace.closeAt - trace.openAt, presses: trace.presses, press_ms: trace.pressMs, last_press_ms: trace.lastPressMs,
          clicks: trace.clicks, click_ms: trace.clickMs, sent_ms: trace.sentMs, retries: trace.retries, error: trace.error,
          gap_ms: trace.gapMs, hidden: trace.hidden, rtt_ms: getServerReach()?.roundTripMs ?? null, viewport_w: window.innerWidth,
        });
      }
    }
    if (key === null) return;
    // An outage gives the same question a new window.
    if (open.current) Object.assign(open.current, { openAt, closeAt });
    else open.current = newTrace(key, openAt, closeAt, nowMs());
  }, [key, shownKey, mine, openAt, closeAt, matchId, stage, duelNo, nowMs]);

  useEffect(() => {
    if (key === null) return;
    const at = () => (open.current ? Math.round(nowMs() - open.current.openAt) : 0);
    // By place, not by target: a closed answer takes no pointer events.
    const onAnswer = (event: MouseEvent) => [...document.querySelectorAll('[data-mcq-option-index]')].some((option) => {
      const box = option.getBoundingClientRect();
      return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    });
    const press = (event: PointerEvent) => {
      const trace = open.current;
      if (!trace || !onAnswer(event)) return;
      trace.presses += 1;
      trace.lastPressMs = at();
      trace.pressMs ??= trace.lastPressMs;
      if (trace.lastPressMs >= 0 && trace.lastPressMs <= trace.closeAt - trace.openAt) trace.pressedOpen = true;
    };
    const click = (event: MouseEvent) => {
      const trace = open.current;
      if (!trace || !(event.target as Element | null)?.closest?.('[data-mcq-option-index]')) return;
      trace.clicks += 1;
      trace.clickMs ??= at();
    };
    const away = () => { if (open.current && document.visibilityState === 'hidden') open.current.hidden = true; };
    away();
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (open.current) open.current.gapMs = Math.max(open.current.gapMs, Math.round(now - last - GAP_CHECK_MS));
      last = now;
    }, GAP_CHECK_MS);
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('click', click, true);
    document.addEventListener('visibilitychange', away);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('click', click, true);
      document.removeEventListener('visibilitychange', away);
    };
  }, [key, nowMs]);

  return useMemo(() => ({
    sent: () => { if (open.current) open.current.sentMs ??= Math.round(nowMs() - open.current.openAt); },
    resent: () => { if (open.current) open.current.retries += 1; },
  }), [nowMs]);
}
