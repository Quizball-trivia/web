/**
 * What happened to a player's own answer to one question, from the press to the server's word. Kept in memory while the
 * question is open and turned into one event when it ends, so "I tapped and it says I didn't answer" can be explained.
 */
export interface AnswerTrace {
  key: number;
  /** When the answers opened and the last moment the server takes one (server clock). */
  openAt: number;
  closeAt: number;
  /** All times below are ms after the answers opened (negative: before). */
  seenMs: number;
  presses: number;
  pressMs: number | null;
  lastPressMs: number | null;
  /** Whether any press came while the answers were open. */
  pressedOpen: boolean;
  clicks: number;
  clickMs: number | null;
  sentMs: number | null;
  retries: number;
  error: string | null;
  /** The longest the page stood still, and whether it was in the background. */
  gapMs: number;
  hidden: boolean;
}

export type AnswerTraceReason = 'answered' | 'no_press' | 'pressed_early' | 'pressed_late' | 'press_without_click' | 'click_ignored' | 'refused' | 'server_error' | 'no_reply';

export const newTrace = (key: number, openAt: number, closeAt: number, now: number): AnswerTrace => ({
  key, openAt, closeAt, seenMs: Math.round(now - openAt), presses: 0, pressMs: null, lastPressMs: null, pressedOpen: false, clicks: 0, clickMs: null,
  sentMs: null, retries: 0, error: null, gapMs: 0, hidden: false,
});

/** The server's no to one command, as opposed to a fault of the room. */
export const isRefusal = (code: string): boolean => /^(rejected$|stale|not_open$|withdrawn$)/.test(code);

export function traceReason(t: AnswerTrace, answered: boolean): AnswerTraceReason {
  if (answered) return 'answered';
  if (t.sentMs !== null) return t.error === null ? 'no_reply' : isRefusal(t.error) ? 'refused' : 'server_error';
  if (t.presses === 0) return 'no_press';
  if (!t.pressedOpen) return (t.lastPressMs ?? 0) < 0 ? 'pressed_early' : 'pressed_late';
  return t.clicks === 0 ? 'press_without_click' : 'click_ignored';
}

/** Every miss is reported; an answer that counted only when it had trouble, or as part of a small sample to compare with. */
export const TRACE_SAMPLE = 0.02;
export function traceWanted(t: AnswerTrace, answered: boolean, random = Math.random()): boolean {
  return !answered || t.retries > 0 || t.error !== null || random < TRACE_SAMPLE;
}
