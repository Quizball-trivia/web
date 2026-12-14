'use client';

/**
 * Sky Shot inside the ორშაბათობა show: one question with many right answers. Type until one is right; a wrong one
 * shakes the input and locks it for a second. The rarer the answer, the more points (and the higher the ball flies).
 */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { WlAnswerAck, WlDispatchEventPayload } from '@/lib/realtime/socket.types';
import { QuestionCard } from '@/features/weekend-league/gauntlet/RoundChrome';

const TIER_LABEL = ['ცნობილი', 'კარგი', 'იშვიათი', 'ძალიან იშვიათი', 'უნიკალური'];
const TIER_POINTS = [10, 30, 60, 85, 100];

function pick(text: unknown): string {
  if (typeof text === 'string') return text;
  if (text && typeof text === 'object') {
    const t = text as Record<string, unknown>;
    return String(t['ka'] ?? t['en'] ?? Object.values(t).find((v) => typeof v === 'string') ?? '');
  }
  return '';
}

interface RevealRow { id: string; name: unknown; tier: number; points: number; count: number }

function rowsOf(v: unknown): RevealRow[] {
  return Array.isArray(v) ? (v as RevealRow[]) : [];
}

export function SkyShotShowQuestion({ attempt, now, canAnswer, ack, lastAck, revealed, onAnswer }: {
  attempt: WlDispatchEventPayload;
  now: number;
  canAnswer: boolean;
  ack: WlAnswerAck | null;
  lastAck: WlAnswerAck | null;
  revealed: boolean;
  onAnswer: (answer: unknown) => void;
}) {
  const [guess, setGuess] = useState('');
  const [wrongAt, setWrongAt] = useState(0);
  const [lockedWrong, setLockedWrong] = useState(false);
  const [pending, setPending] = useState(false);
  const [showWrong, setShowWrong] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // The ack this view has already handled (the one present at mount belongs to an earlier question).
  const [ackSeen, setAckSeen] = useState<WlAnswerAck | null>(lastAck);
  const [lockMs, setLockMs] = useState(1_000);
  if (lastAck && lastAck !== ackSeen) {
    setAckSeen(lastAck);
    setPending(false);
    if (!lastAck.accepted && lastAck.reason === 'wrong') {
      setWrongAt((n) => n + 1);
      setShowWrong(true);
      setGuess('');
      if ((lastAck.lock_ms ?? 0) > 0) {
        setLockedWrong(true);
        setLockMs(lastAck.lock_ms!);
      }
    } else if (!lastAck.accepted && lastAck.reason === 'locked') {
      // Still cooling down from the last wrong guess: keep what was typed, wait out the rest of the lock.
      setLockedWrong(true);
      setLockMs(lastAck.lock_ms ?? 300);
    }
  }

  useEffect(() => {
    if (!lockedWrong) return;
    const id = window.setTimeout(() => {
      setLockedWrong(false);
      setShowWrong(false);
      if (document.activeElement !== inputRef.current) inputRef.current?.focus();
    }, lockMs + 20);
    return () => window.clearTimeout(id);
  }, [lockedWrong, wrongAt, lockMs]);

  const ready = now >= attempt.playableAt;
  const open = ready && now < attempt.deadlineAt && !revealed;
  const got = ack?.accepted && ack.correct ? ack : null;
  const locked = !canAnswer || !open || got != null || pending || lockedWrong;

  useEffect(() => {
    if (open && canAnswer && !got) inputRef.current?.focus();
  }, [open, canAnswer, got]);

  const submit = () => {
    const text = guess.trim();
    if (locked || text === '') return;
    // The hook owns retries; the next ack (or a give-up, which remounts this view) clears it.
    setPending(true);
    setShowWrong(false);
    onAnswer(text);
  };

  const found = rowsOf(attempt.evaluation?.['sky_found']);
  const missed = rowsOf(attempt.evaluation?.['sky_missed']);
  const tier = got?.accepted ? got.sky?.tier ?? Math.max(0, TIER_POINTS.indexOf(got.points)) : null;

  return (
    <div className="flex flex-col gap-3">
      <QuestionCard>{pick(attempt.question['prompt'])}</QuestionCard>

      {got && (
        <motion.div
          initial={{ y: 30, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          className="rounded-2xl bg-brand-yellow px-4 py-3 text-center text-black"
        >
          <div className="font-poppins text-[13px] font-bold uppercase tracking-wider">
            {tier != null ? TIER_LABEL[tier] ?? '' : ''} · +{got.points}
          </div>
          <div className="truncate font-poppins text-xl font-black uppercase">{pick(got.sky?.name) || guess}</div>
        </motion.div>
      )}

      {!got && !revealed && canAnswer && (
        <motion.form
          animate={wrongAt ? { x: wrongAt % 2 ? [0, -10, 10, -6, 6, 0] : [0, 10, -10, 6, -6, 0] } : {}}
          transition={{ duration: 0.35 }}
          onSubmit={(e) => { e.preventDefault(); submit(); }}
          className="flex gap-2"
        >
          <input
            ref={inputRef}
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            // readOnly, not disabled: a disabled input drops focus and closes the phone keyboard between guesses.
            readOnly={!open || got != null || pending}
            maxLength={60}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            placeholder={ready ? 'ჩაწერე პასუხი…' : 'მოემზადე…'}
            className={cn(
              'min-w-0 flex-1 rounded-2xl bg-white/10 px-4 py-3.5 font-poppins text-base font-bold text-white ring-2 ring-white/15 placeholder:text-white/40 focus:outline-none focus:ring-brand-yellow',
              lockedWrong && 'ring-red-500',
            )}
          />
          <button
            type="submit"
            disabled={locked || guess.trim() === ''}
            className="rounded-2xl bg-brand-yellow px-5 font-poppins text-sm font-black uppercase text-black disabled:opacity-40"
          >
            OK
          </button>
        </motion.form>
      )}

      {!got && !revealed && canAnswer && showWrong && (
        <p className="text-center font-poppins text-sm font-bold text-red-400">არასწორია — სცადე სხვა</p>
      )}

      {!revealed && !got && (
        <div className="grid grid-cols-5 gap-1 text-center font-poppins text-[11px] font-bold text-white/60">
          {TIER_POINTS.map((p, i) => (
            <div key={p} className="rounded-lg bg-white/5 py-1">
              <div className="text-white">{p}</div>
              <div className="truncate px-0.5">{TIER_LABEL[i]}</div>
            </div>
          ))}
        </div>
      )}

      {revealed && (found.length > 0 || missed.length > 0) && (
        <div className="rounded-2xl bg-black/30 p-3 ring-1 ring-white/10">
          {found.length > 0 && (
            <>
              <div className="mb-1 font-poppins text-[12px] font-bold uppercase tracking-wider text-white/60">ყველაზე ხშირი პასუხები</div>
              {found.map((r) => (
                <div key={`f${r.id}`} className="flex items-center justify-between gap-2 py-0.5 font-poppins text-sm text-white">
                  <span className="min-w-0 truncate font-bold">{pick(r.name)}</span>
                  <span className="shrink-0 tabular-nums text-white/60">{r.count} · +{r.points}</span>
                </div>
              ))}
            </>
          )}
          {missed.length > 0 && (
            <>
              <div className="mb-1 mt-2 font-poppins text-[12px] font-bold uppercase tracking-wider text-brand-yellow">იშვიათი პასუხები, რომლებიც ვერავინ თქვა</div>
              {missed.map((r) => (
                <div key={`m${r.id}`} className="flex items-center justify-between gap-2 py-0.5 font-poppins text-sm text-white">
                  <span className="min-w-0 truncate font-bold">{pick(r.name)}</span>
                  <span className="shrink-0 tabular-nums text-brand-yellow">+{r.points}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
