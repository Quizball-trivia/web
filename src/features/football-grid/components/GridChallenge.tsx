'use client';

/**
 * "Prove it" (a staging trial): a player who doubts the rival really knew the footballer they named may challenge
 * that answer once per series. The rival then answers two quick questions about the footballer. Both right: the
 * square stands. Otherwise it is cleared. The server decides everything; this file only shows it.
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { FootballGridChallenge, FootballGridChallengeQuestion, FootballGridState } from '@/lib/realtime/socket.types';
import { challengePlayerName, challengeTarget } from '../realtime/useRealtimeFootballGrid';

type Fill = Record<string, string | number>;

const COPY = {
  en: {
    call: 'Prove it',
    callHint: 'Doubt {name}? Make them prove it. One per match.',
    windowTitle: '{rival} wins the board with {name}',
    windowBody: 'Don’t believe they knew that? You get one challenge per match.',
    letStand: 'Let it stand',
    windowWaiting: 'That wins the board — {rival} can still ask you to prove it',
    quizTitle: 'Prove it: {name}',
    quizBody: '{rival} thinks you looked it up. Both right and the square is yours.',
    watchTitle: '{rival} is proving it',
    watchBody: 'Two quick questions about {name}.',
    nationality: 'Which country did he play for?',
    position: 'What was his position?',
    birth_decade: 'When was he born?',
    decade: '{year}s',
    GK: 'Goalkeeper',
    DEF: 'Defender',
    MID: 'Midfielder',
    FWD: 'Forward',
    passed: 'Proved it — {name} stands',
    failed: 'Not proved — {name} is off the board',
    timeout: 'Out of time — {name} is off the board',
    seconds: '{n}s',
  },
  ka: {
    call: 'დაამტკიცე',
    callHint: 'არ გჯერა {name}? დაამტკიცოს. მატჩში ერთხელ.',
    windowTitle: '{rival} დაფას იგებს: {name}',
    windowBody: 'არ გჯერა, რომ იცოდა? მატჩში ერთი გამოწვევა გაქვს.',
    letStand: 'დარჩეს',
    windowWaiting: 'ეს დაფას იგებს — {rival} შეიძლება დამტკიცება მოგთხოვოს',
    quizTitle: 'დაამტკიცე: {name}',
    quizBody: '{rival} ფიქრობს, რომ მოძებნე. ორივე სწორი — და უჯრა შენია.',
    watchTitle: '{rival} ამტკიცებს',
    watchBody: 'ორი სწრაფი კითხვა: {name}.',
    nationality: 'რომელი ქვეყნის ნაკრებში თამაშობდა?',
    position: 'რა პოზიციაზე თამაშობდა?',
    birth_decade: 'როდის დაიბადა?',
    decade: '{year}-იანები',
    GK: 'მეკარე',
    DEF: 'მცველი',
    MID: 'ნახევარმცველი',
    FWD: 'თავდამსხმელი',
    passed: 'დაამტკიცა — {name} რჩება',
    failed: 'ვერ დაამტკიცა — {name} დაფიდან მოიხსნა',
    timeout: 'დრო ამოიწურა — {name} დაფიდან მოიხსნა',
    seconds: '{n}წმ',
  },
} as const;

type ChallengeCopy = { [K in keyof (typeof COPY)['en']]: string };

/** Georgian has its own copy; every other language reads the English until the idea is kept. */
function copyFor(locale: string): ChallengeCopy {
  return locale === 'ka' ? COPY.ka : COPY.en;
}

function fill(template: string, values: Fill): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

export function challengeOptionLabel(question: FootballGridChallengeQuestion, option: string, copy: ChallengeCopy): string {
  if (question.kind === 'position') return option in copy ? copy[option as 'GK' | 'DEF' | 'MID' | 'FWD'] : option;
  if (question.kind === 'birth_decade') return fill(copy.decade, { year: option });
  return option;
}

/** What one player sees of the challenge in `state`, or null when there is nothing to show. */
export function challengeView(state: FootballGridState, selfUserId: string | null):
  | { kind: 'decide' | 'awaiting' | 'quiz' | 'watch'; challenge: FootballGridChallenge }
  | null {
  const challenge = state.challenge;
  if (!challenge || !selfUserId || state.phase !== 'turn') return null;
  if (challenge.status === 'window') return { kind: challenge.byUserId === selfUserId ? 'decide' : 'awaiting', challenge };
  if (challenge.status === 'quiz') return { kind: challenge.targetUserId === selfUserId ? 'quiz' : 'watch', challenge };
  return null;
}

function Clock({ remaining, copy }: { remaining: number; copy: ChallengeCopy }) {
  return (
    <span className={cn('rounded-full px-2.5 py-0.5 font-poppins text-xs font-black tabular-nums', remaining <= 3_000 ? 'bg-brand-red text-white' : 'bg-white/15 text-white')}>
      {fill(copy.seconds, { n: Math.max(0, Math.ceil(remaining / 1_000)) })}
    </span>
  );
}

function Card({ children, tone = 'orange' }: { children: React.ReactNode; tone?: 'orange' | 'blue' }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      role="dialog"
      aria-live="assertive"
      className={cn(
        'w-full max-w-sm rounded-3xl border-2 bg-surface-page-alt p-4 text-center shadow-2xl',
        tone === 'orange' ? 'border-brand-orange' : 'border-brand-blue',
      )}
    >
      {children}
    </motion.div>
  );
}

function Quiz({ challenge, remaining, copy, rivalName, pending, onAnswer }: {
  challenge: FootballGridChallenge;
  remaining: number;
  copy: ChallengeCopy;
  rivalName: string;
  pending: boolean;
  onAnswer: (picks: Array<number | null>) => boolean;
}) {
  const questions = challenge.questions ?? [];
  const [picks, setPicks] = useState<Array<number | null>>(() => questions.map(() => null));
  const [sent, setSent] = useState(false);
  const send = (answers: Array<number | null>) => {
    if (sent) return;
    // Latched only once the command really went out; a refused send leaves the quiz answerable.
    if (onAnswer(answers)) setSent(true);
  };
  // A sent answer that came back without ending the quiz was rejected (a stale version, say): open it up again.
  // An accepted one ends the quiz, which unmounts this.
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending) setSent(false);
    wasPending.current = pending;
  }, [pending]);
  // The countdown is read a moment after the quiz clock starts, so its first value can still be the previous
  // clock's last few milliseconds. Only a countdown that has been seen running may run out.
  const armed = useRef(false);
  if (remaining > 1_500) armed.current = true;
  // Nearly out of time: send whatever was picked, so a half-answered quiz is judged on what is there. A second
  // early, because the server refuses answers that arrive after its clock.
  useEffect(() => {
    if (armed.current && remaining > 0 && remaining <= 1_000) send(picks);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires at the deadline
  }, [remaining]);
  const pick = (question: number, option: number) => {
    if (sent || pending) return;
    const next = picks.map((value, index) => (index === question ? option : value));
    setPicks(next);
    if (next.every((value) => value !== null)) send(next);
  };
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <p className="text-left font-poppins text-sm font-black uppercase tracking-wide text-brand-orange">{fill(copy.quizTitle, { name: challenge.playerName })}</p>
        <Clock remaining={remaining} copy={copy} />
      </div>
      <p className="mt-1 text-left font-poppins text-[12px] font-semibold text-white/70">{fill(copy.quizBody, { rival: rivalName })}</p>
      {questions.map((question, q) => (
        <div key={question.kind} className="mt-3 text-left">
          <p className="font-poppins text-[13px] font-bold text-white">{copy[question.kind]}</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {question.options.map((option, o) => (
              <button
                key={option}
                type="button"
                disabled={sent || pending}
                onClick={() => pick(q, o)}
                className={cn(
                  'min-h-10 rounded-xl border-2 px-2 py-1.5 font-poppins text-[12px] font-bold transition-colors disabled:opacity-60',
                  picks[q] === o ? 'border-brand-orange bg-brand-orange/20 text-white' : 'border-white/15 text-white/85 hover:bg-white/5',
                )}
              >
                {challengeOptionLabel(question, option, copy)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </Card>
  );
}

/** The challenge prompts, drawn over the board while a challenge is being decided. */
export function GridChallengeOverlay({ state, selfUserId, rivalName, remaining, locale, pending, onCall, onWaive, onAnswer }: {
  state: FootballGridState;
  selfUserId: string | null;
  rivalName: string;
  remaining: number;
  locale: string;
  pending: boolean;
  onCall: () => void;
  onWaive: () => void;
  /** Sends the answers; false when the command could not be sent. */
  onAnswer: (picks: Array<number | null>) => boolean;
}) {
  const copy = copyFor(locale);
  const view = challengeView(state, selfUserId);
  const name = challengePlayerName(state);
  return (
    <AnimatePresence>
      {view && (
        <motion.div
          key={`${state.matchId}:${view.kind}:${view.challenge.cellIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={cn('absolute inset-0 z-40 grid place-items-center px-4', view.kind === 'awaiting' ? 'pointer-events-none items-start pt-16' : 'bg-black/60 backdrop-blur-[2px]')}
        >
          {view.kind === 'decide' && (
            <Card>
              <div className="flex items-start justify-between gap-2">
                <p className="text-left font-poppins text-sm font-black uppercase tracking-wide text-brand-orange">{fill(copy.windowTitle, { rival: rivalName, name })}</p>
                <Clock remaining={remaining} copy={copy} />
              </div>
              <p className="mt-1 text-left font-poppins text-[12px] font-semibold text-white/70">{copy.windowBody}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" disabled={pending} onClick={onCall} className="h-11 flex-1 rounded-xl bg-brand-orange font-poppins text-xs font-black uppercase text-white hover:brightness-110 disabled:opacity-50">{copy.call}</button>
                <button type="button" disabled={pending} onClick={onWaive} className="h-11 flex-1 rounded-xl border-2 border-white/15 font-poppins text-xs font-black uppercase text-white/80 hover:bg-white/5 disabled:opacity-50">{copy.letStand}</button>
              </div>
            </Card>
          )}
          {view.kind === 'awaiting' && (
            <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 shadow-lg">
              <span className="font-poppins text-[11px] font-black uppercase tracking-wide text-white">{fill(copy.windowWaiting, { rival: rivalName })}</span>
              <Clock remaining={remaining} copy={copy} />
            </div>
          )}
          {view.kind === 'quiz' && (
            <Quiz challenge={view.challenge} remaining={remaining} copy={copy} rivalName={rivalName} pending={pending} onAnswer={onAnswer} />
          )}
          {view.kind === 'watch' && (
            <Card tone="blue">
              <div className="flex items-center justify-between gap-2">
                <p className="text-left font-poppins text-sm font-black uppercase tracking-wide text-brand-blue">{fill(copy.watchTitle, { rival: rivalName })}</p>
                <Clock remaining={remaining} copy={copy} />
              </div>
              <p className="mt-1 text-left font-poppins text-[12px] font-semibold text-white/70">{fill(copy.watchBody, { name })}</p>
              {(view.challenge.questions ?? []).map((question) => (
                <p key={question.kind} className="mt-2 text-left font-poppins text-[12px] font-bold text-white/85">· {copy[question.kind]}</p>
              ))}
            </Card>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const RESULT_SHOWN_MS = 4_500;

/** The outcome of the last challenge, shown once to both players for a few seconds. */
export function GridChallengeResult({ state, locale }: { state: FootballGridState; locale: string }) {
  const copy = copyFor(locale);
  const resolved = state.challenge?.status === 'resolved' ? state.challenge : null;
  // One banner per resolved challenge: the same result arrives again with every later state.
  const key = resolved ? `${state.matchId}:${resolved.byUserId}:${resolved.cellIndex}:${resolved.outcome}` : null;
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [hiddenKey, setHiddenKey] = useState<string | null>(null);
  if (key && key !== shownKey) setShownKey(key);
  useEffect(() => {
    if (!shownKey) return;
    const timer = window.setTimeout(() => setHiddenKey(shownKey), RESULT_SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [shownKey]);
  const visible = resolved && key === shownKey && key !== hiddenKey;
  const passed = resolved?.outcome === 'passed';
  return (
    <AnimatePresence>
      {visible && resolved && (
        <motion.div
          key={key}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 top-14 z-40 flex justify-center px-4"
        >
          <div className={cn('rounded-2xl border-2 px-4 py-2 text-center shadow-xl', passed ? 'border-brand-green bg-brand-green/90' : 'border-brand-red bg-brand-red/90')}>
            <p className="font-poppins text-[12px] font-black uppercase tracking-wide text-white">
              {fill(copy[resolved.outcome ?? 'failed'], { name: resolved.playerName })}
            </p>
            {resolved.questions && resolved.correct && (
              <p className="mt-0.5 font-poppins text-[11px] font-semibold text-white/90">
                {resolved.questions.map((question, index) => {
                  const pick = resolved.picks?.[index];
                  const right = pick !== null && pick !== undefined && pick === resolved.correct![index];
                  return `${right ? '✓' : '✗'} ${challengeOptionLabel(question, question.options[resolved.correct![index]] ?? '', copy)}`;
                }).join('   ')}
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The "Prove it" button under the board: there at the start of your turn, about the square the rival just took. */
export function ProveItButton({ state, selfUserId, locale, pending, onCall }: {
  state: FootballGridState;
  selfUserId: string | null;
  locale: string;
  pending: boolean;
  onCall: () => void;
}) {
  const copy = copyFor(locale);
  const target = challengeTarget(state, selfUserId);
  if (!target || state.challenge?.status === 'window') return null;
  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-brand-orange/60 bg-brand-orange/10 px-3 py-2">
      <p className="flex-1 text-left font-poppins text-[12px] font-semibold text-white/80">{fill(copy.callHint, { name: target.playerName })}</p>
      <button type="button" disabled={pending} onClick={onCall} className="h-10 shrink-0 rounded-xl bg-brand-orange px-4 font-poppins text-xs font-black uppercase text-white hover:brightness-110 disabled:opacity-50">{copy.call}</button>
    </div>
  );
}
