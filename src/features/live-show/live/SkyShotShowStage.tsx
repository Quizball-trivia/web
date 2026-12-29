'use client';

/**
 * The Monday show's Sky Shot round, in Sky Shot's own screen: the 3D pitch, your footballer kicking, the ball climbing
 * by how rare each answer is. The show's clock, live leaderboard and reveal run it; type until an answer fits (a wrong
 * one locks the box for a second). An answer the list does not hold is checked live, as in the daily game; the clock is
 * everybody's, so it keeps running, but the answer counts from the moment it was sent. One that needs a web search does
 * not hold the box: the player goes on, and its points come when it is settled, also during a later question.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Eye, Loader2, X } from 'lucide-react';
import { poppins } from '@/features/wordgames/ui';
import { usePlayerAvatar } from '@/hooks/usePlayerAvatar';
import { cn } from '@/lib/utils';
import type { WlAnswerAck, WlDispatchEventPayload, WlSkyLatePayload } from '@/lib/realtime/socket.types';
import { AnswerCheck } from '@/features/sky-shot/AnswerCheck';
import { skyShotCopy } from '@/features/sky-shot/skyShot.copy';
import { formatAltitude, heightOfScore, MAX_SCORE, metresAt, TIER_EMOJI, TOP_Y } from '@/features/sky-shot/skyShot.logic';
import { AltitudeGauge, altitudeOfScore, Burst, Chips, GLASS, Logo, Pips, ROUND, Sheet, TIER_GLOW, TimerRing, useVisibleViewport } from '@/features/sky-shot/skyShot.hud';
import type { SkyShotKick } from '@/features/sky-shot/SkyShotScene';

const SkyShotScene = dynamic(() => import('@/features/sky-shot/SkyShotScene').then((m) => m.SkyShotScene), { ssr: false });

const APEX_FALLBACK_MS = 6_500;
/** Past the answer's own wait for a reply (useWlLive): only a send that got lost is given up on. */
const PENDING_MAX_MS = 20_000;
/** How long the question may stay open past its deadline while answers are still being checked. */
const CHECKS_END_MS = 6_000;
/** The server lets go of an unsettled answer 20 s after its question. */
const LATE_END_MS = 25_000;
/** Longer than a reveal takes: the show is waiting for the last checks before the result. */
const LAST_CHECKS_MS = 14_000;
const LATE_NOTE_MS = 4_400;
const NO_LATE: WlSkyLatePayload[] = [];
const TIER_POINTS = [10, 30, 60, 85, 100];
const CLOCK_LINE = 'დრო ითვლება გაგზავნის მომენტიდან';

/** Kicks that climb this far (scene units) get a celebration in the daily game; the show's climbs are scaled down. */
const CELEBRATE_FROM = 11;

const g = skyShotCopy('ka');

/** A show score as Sky Shot's height: the round's `total` perfect kicks fill the whole sky. */
export const skyShotHeightOf = (points: number, total: number): string => altitudeOfScore((points * MAX_SCORE) / (Math.max(1, total) * 100));

/** Georgian place: 1-ლი, მე-2, მე-3… */
const placeOf = (rank: number): string => (rank === 1 ? '1-ლი' : `მე-${rank}`);

function pick(text: unknown): string {
  if (typeof text === 'string') return text;
  if (text && typeof text === 'object') {
    const t = text as Record<string, unknown>;
    return String(t['ka'] ?? t['en'] ?? Object.values(t).find((v) => typeof v === 'string') ?? '');
  }
  return '';
}

interface RevealRow { id: string; name: unknown; tier: number; points: number; count: number }
const rowsOf = (v: unknown): RevealRow[] => (Array.isArray(v) ? (v as RevealRow[]) : []);
const seedOf = (text: string) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);

type Note = 'wrong' | 'unsure' | 'later';
const noteText = (note: { text: string; tone: Note }): string => (note.tone === 'later' ? g.checkingLater(note.text) : note.tone === 'unsure' ? g.unsure(note.text) : g.wrong(note.text));

interface Kicked { tier: number | null; points: number; name: string | null }

export function SkyShotShowStage({ attempt, total, now, intro, revealed, canAnswer, eliminated, ack, lastAck, recovering = false, late = NO_LATE, retryNonce, onAnswer, score, rank, alive, selfUserId, board, onExit }: {
  attempt: WlDispatchEventPayload;
  /** Questions in the round. */
  total: number;
  /** Server-clock now (ms). */
  now: number;
  /** Before the first question: the round's title card. */
  intro: boolean;
  revealed: boolean;
  canAnswer: boolean;
  eliminated: boolean;
  ack: WlAnswerAck | null;
  lastAck: WlAnswerAck | null;
  /** Your answer's reply was lost to a disconnect and is being asked for again: still being checked, not a miss. */
  recovering?: boolean;
  /** Your answers that were settled in the background, oldest first. */
  late?: WlSkyLatePayload[];
  retryNonce: number;
  onAnswer: (answer: unknown) => void;
  score: number;
  rank: number | null;
  alive: number;
  selfUserId: string | null;
  /** The show's live leaderboard. */
  board: ReactNode;
  onExit: () => void;
}) {
  const { avatarCustomization } = usePlayerAvatar();
  const viewport = useVisibleViewport();
  const compact = viewport !== null && viewport.height < 560;
  const seed = useMemo(() => seedOf(selfUserId ?? 'guest'), [selfUserId]);
  const q = attempt.question_index;
  const id = attempt.attempt_id;
  // The scene's sky holds a run of 7 perfect kicks; the show's run is `total`, so its points are scaled onto it.
  const scale = MAX_SCORE / (Math.max(1, total) * 100);

  // An answer waiting for its ack, for this question only; one that never hears back stops blocking after a while.
  const [pendingRaw, setPendingRaw] = useState<{ id: string; at: number } | null>(null);
  const pending = recovering || (pendingRaw !== null && pendingRaw.id === id && now - pendingRaw.at < PENDING_MAX_MS);
  const setPending = (on: boolean) => setPendingRaw(on ? { id, at: now } : null);

  // Your answers that are still being checked in the background.
  const [waitingRaw, setWaiting] = useState<Array<{ id: string; q: number; text: string; until: number }>>([]);
  const waiting = waitingRaw.filter((w) => now < w.until);
  const waitingHere = waiting.filter((w) => w.id === id);

  // Your kicks so far, by question.
  const [kicks, setKicks] = useState<Map<number, Kicked & { id: string }>>(() => new Map());
  const got = ack?.accepted && ack.correct ? ack : null;
  const mine = kicks.get(q);
  // A reveal can beat the correct answer's ack: the hit then replaces the miss.
  if (canAnswer && got && (mine?.id !== id || mine.tier === null || mine.points < got.points)) {
    const tier = got.sky?.tier ?? Math.max(0, TIER_POINTS.indexOf(got.points));
    setKicks(new Map(kicks).set(q, { id, tier, points: got.points, name: pick(got.sky?.name) || null }));
  } else if (canAnswer && revealed && !got && !pending && waitingHere.length === 0 && mine?.id !== id) {
    setKicks(new Map(kicks).set(q, { id, tier: null, points: 0, name: null }));
  }
  const current = mine?.id === id ? mine : null;
  let before = 0;
  for (const [i, k] of kicks) if (i < q) before += k.points;
  // After a reconnect the earlier kicks are unknown here: the server's score still knows how high you are (only in a
  // first round, where the show's score is this round's).
  const banked = attempt.round_index === 0 ? Math.max(before, score - (current?.points ?? 0)) : before;
  const pips: Kicked[] = [];
  for (const [i, k] of kicks) pips[i] = k;

  const kickKey = current ? `${id}:${current.tier === null ? 'miss' : current.points}` : null;
  const kick = useMemo<SkyShotKick | null>(() => (kickKey ? { key: kickKey, points: (current?.points ?? 0) * scale } : null), [kickKey, current?.points, scale]);
  const [apexKey, setApexKey] = useState<string | null>(null);
  const onApex = useCallback((key: string) => setApexKey(key), []);
  const altitude = useRef<HTMLSpanElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const onAltitude = useCallback((metres: number, progress: number) => {
    if (altitude.current) altitude.current.textContent = formatAltitude(metres);
    if (marker.current) marker.current.style.bottom = `${Math.max(0, Math.min(1, progress)) * 100}%`;
  }, []);
  const kickTop = heightOfScore((banked + (current?.points ?? 0)) * scale);
  useEffect(() => {
    if (!kickKey) return;
    const timer = window.setTimeout(() => { setApexKey(kickKey); onAltitude(Math.round(metresAt(kickTop)), kickTop / TOP_Y); }, APEX_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [kickKey, kickTop, onAltitude]);
  const landed = kickKey !== null && apexKey === kickKey;

  // The answer box.
  const [typed, setTyped] = useState({ id: '', text: '' });
  const draft = typed.id === id ? typed.text : '';
  const setDraft = (text: string) => setTyped({ id, text });
  const [sentRaw, setSent] = useState<{ id: string; text: string } | null>(null);
  const sent = sentRaw?.id === id ? sentRaw : null;
  const [wrongRaw, setWrong] = useState<{ n: number; id: string; text: string; tone: Note } | null>(null);
  const wrong = wrongRaw?.id === id ? wrongRaw : null;
  const [lockedUntil, setLockedUntil] = useState(0);
  const [ackSeen, setAckSeen] = useState<WlAnswerAck | null>(lastAck);
  if (lastAck && lastAck !== ackSeen) {
    setAckSeen(lastAck);
    setPending(false);
    if (!lastAck.accepted && (lastAck.reason === 'wrong' || lastAck.reason === 'unsure' || lastAck.reason === 'later')) {
      const tone = lastAck.reason;
      setWrong((w) => ({ n: (w?.n ?? 0) + 1, id, text: sent?.text ?? '', tone }));
      if (tone === 'later' && sent) setWaiting([...waiting.filter((w) => w.id !== id || w.text !== sent.text), { id, q, text: sent.text, until: attempt.deadlineAt + LATE_END_MS }]);
      setDraft('');
      if ((lastAck.lock_ms ?? 0) > 0) setLockedUntil(now + lastAck.lock_ms!);
    } else if (!lastAck.accepted && lastAck.reason === 'locked') {
      // Still cooling down from the last wrong guess: keep what was typed, wait out the rest.
      setLockedUntil(now + (lastAck.lock_ms ?? 300));
    }
  }
  // What the background checks brought.
  const [lateSeen, setLateSeen] = useState(late.length);
  const [lateNote, setLateNote] = useState<{ n: number; text: string; points: number; at: number } | null>(null);
  if (late.length !== lateSeen) {
    setLateSeen(late.length);
    const next = new Map(kicks);
    let left = waitingRaw;
    for (const [i, said] of late.slice(lateSeen).entries()) {
      const asked = left.find((w) => w.id === said.attempt_id && w.text === said.typed);
      left = left.filter((w) => w !== asked);
      const right = said.result === 'right';
      // The question on screen gets it as its answer (`ack`): the ball flies.
      if (said.attempt_id === id) {
        if (!right && wrong?.tone === 'later' && wrong.text === said.typed) setWrong({ n: wrong.n + 1, id, text: said.typed, tone: said.result === 'wrong' ? 'wrong' : 'unsure' });
        continue;
      }
      if (right && said.added > 0) setLateNote({ n: lateSeen + i, text: said.typed, points: said.added, at: now });
      if (!asked) continue;
      const held = next.get(asked.q);
      if (right && (held?.id !== asked.id || held.points < said.points)) next.set(asked.q, { id: asked.id, tier: said.sky?.tier ?? Math.max(0, TIER_POINTS.indexOf(said.points)), points: said.points, name: pick(said.sky?.name) || said.typed });
      else if (!held) next.set(asked.q, { id: asked.id, tier: null, points: 0, name: null });
    }
    setKicks(next);
    setWaiting(left);
  }
  const lateShown = lateNote && now - lateNote.at < LATE_NOTE_MS ? lateNote : null;
  // The hook gave up on an answer (no ack): the box opens again.
  const [nonceSeen, setNonceSeen] = useState(retryNonce);
  if (nonceSeen !== retryNonce) {
    setNonceSeen(retryNonce);
    setPending(false);
  }
  const lockLeft = Math.max(0, lockedUntil - now);
  const ready = now >= attempt.playableAt;
  const open = !intro && ready && now < attempt.deadlineAt && !revealed;
  // A `duplicate` ack: the server already holds an answer for this question (another tab, a retry).
  const closed = got !== null || (ack !== null && !ack.accepted && ack.reason === 'duplicate');
  const canType = canAnswer && open && !closed && !pending && lockLeft === 0;
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (canType) input.current?.focus({ preventScroll: true }); }, [canType, id]);
  const submit = () => {
    const text = draft.trim();
    if (!text || !canType) return;
    setSent({ id, text });
    setPending(true);
    setWrong(null);
    onAnswer(text);
  };
  const note = !ready ? 'მოემზადე…' : lockLeft > 0 ? g.locked(Math.ceil(lockLeft / 1000)) : pending ? g.sending : null;

  const windowMs = Math.max(1_000, attempt.deadlineAt - attempt.playableAt);
  const msLeft = open ? Math.max(0, attempt.deadlineAt - now) : 0;
  const found = rowsOf(attempt.evaluation?.['sky_found']);
  const missed = rowsOf(attempt.evaluation?.['sky_missed']);
  const fits = typeof attempt.evaluation?.['sky_total'] === 'number' ? attempt.evaluation['sky_total'] : null;
  const tier = current?.tier ?? null;
  const prompt = pick(attempt.question['prompt']);
  const showResult = canAnswer && current && (landed || revealed);

  let hud: ReactNode;
  if (intro) {
    const startsIn = Math.max(0, Math.ceil((attempt.playableAt - now) / 1000));
    hud = (
      <>
        <Header onExit={onExit} pips={pips} q={null} total={total} points={score} rank={rank} alive={alive} canAnswer={canAnswer} eliminated={eliminated} />
        <div className="mt-6">
          <Logo words={g.brand} className="text-6xl" />
          <p className="mt-3 max-w-[13rem] text-xs font-bold leading-snug text-white/85 drop-shadow">{g.tag}</p>
        </div>
        <AltitudeGauge score={0} labels />
        <div className="flex-1" />
        <div className={cn(GLASS, 'pointer-events-auto rounded-3xl p-4 text-center')}>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-brand-yellow">{total} კითხვა · {Math.round(windowMs / 1000)} წამი თითოზე</p>
          <p className="mt-1 text-sm font-bold text-white/85">ჩაწერე ნებისმიერი სწორი პასუხი. რაც უფრო იშვიათია, მით მეტი ქულა.</p>
          <p className="mt-2 text-5xl font-black tabular-nums text-white" style={poppins}>{startsIn}</p>
        </div>
      </>
    );
  } else {
    hud = (
      <>
        <Header onExit={onExit} pips={pips} q={revealed ? null : q} total={total} points={score} rank={rank} alive={alive} canAnswer={canAnswer} eliminated={eliminated} compact={compact} outOf={attempt.round_index === 0} />

        <AnimatePresence>
          {/* As in the daily game, the question makes way for the kick; the sheet repeats it. */}
          {!revealed && !(canAnswer && current) && (
            <motion.div key={`prompt-${id}`} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className={cn(GLASS, 'pointer-events-auto flex items-center gap-3 rounded-3xl shadow-2xl shadow-black/40', compact ? 'mt-2 p-2' : 'mt-3 p-3')}>
              <TimerRing seconds={ready ? Math.ceil(msLeft / 1000) : Math.round(windowMs / 1000)} share={ready ? msLeft / windowMs : 1} urgent={ready && msLeft <= 5_000} />
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-brand-yellow">{g.kick(q + 1, total)}</p>
                <p className={cn('font-black leading-tight', compact ? 'text-sm' : prompt.length > 90 ? 'text-base' : 'text-lg')} style={poppins} data-sky-shot-prompt>{prompt}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Points of an earlier question: in the page's flow, so that it never covers the question being played. */}
        <AnimatePresence>
          {lateShown && (
            <motion.p key={lateShown.n} role="status" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} data-sky-shot-late={lateShown.points}
              className={cn('mx-auto flex w-fit max-w-full items-center gap-2 rounded-3xl bg-brand-green px-4 py-1.5 text-sm font-black text-white shadow-lg', compact ? 'mt-1' : 'mt-2')} style={poppins}>
              <span className="truncate">{g.wasRight(lateShown.text)}</span><span className="shrink-0 rounded-full bg-brand-yellow px-2.5 py-0.5 tabular-nums text-black">+{lateShown.points}</span>
            </motion.p>
          )}
        </AnimatePresence>

        {/* The climb, as in the daily game: the number everyone watches, and the tier it earned once the ball is up there.
            A phone keyboard leaves little room: the answer box wins. */}
        {canAnswer && current && (
          <div className={cn('pointer-events-none mt-3 flex flex-col items-center text-center', compact && 'hidden')}>
            <p className="text-[11px] font-black uppercase tracking-[0.3em] text-white/70">{g.altitude}</p>
            <span ref={altitude} className="text-6xl font-black italic leading-none tabular-nums drop-shadow-[0_4px_0_rgba(0,0,0,0.4)]" style={poppins} data-sky-shot-altitude>{altitudeOfScore(banked * scale)}</span>
            <AnimatePresence>
              {landed && (
                <motion.div key={kickKey} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }} className="relative mt-2">
                  {tier !== null && tier >= 2 && <Burst colour={TIER_GLOW[tier]} />}
                  <p className="flex items-center gap-2 rounded-full border border-white/15 bg-black/55 py-1 pl-3 pr-1 text-base font-black tabular-nums backdrop-blur-md" style={{ ...poppins, color: tier === null ? '#ffffff' : TIER_GLOW[tier] }} data-sky-shot-climb>
                    <span aria-hidden>{tier === null ? '💨' : TIER_EMOJI[tier]}</span>
                    <span>{tier === null ? g.miss : `▲ ${formatAltitude(metresAt(heightOfScore((banked + current.points) * scale)) - metresAt(heightOfScore(banked * scale)))}`}</span>
                    <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-black">+{current.points}</span>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {!compact && <AltitudeGauge marker={canAnswer ? marker : undefined} score={banked * scale} />}
        <div className="flex-1" />

        {canAnswer && !revealed && !closed && (now < attempt.deadlineAt || pending) && (
          <div className="pointer-events-auto">
            <div className="mb-2 min-h-6 text-center" aria-live="polite">
              <AnimatePresence mode="wait">
                {pending ? (
                  <AnswerCheck key="checking" text={sent?.text ?? ''} copy={g} clockLine={CLOCK_LINE} />
                ) : wrong && (
                  <motion.p key={wrong.n} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, x: wrong.tone === 'later' ? 0 : [0, -8, 8, -4, 0] }} exit={{ opacity: 0 }} data-sky-shot-note={wrong.tone}
                    className={cn('mx-auto w-fit max-w-full rounded-2xl px-4 py-1 text-sm font-black leading-snug shadow-lg', wrong.tone === 'wrong' ? 'truncate bg-brand-red-soft text-white' : wrong.tone === 'later' ? 'line-clamp-2 bg-white text-black' : 'line-clamp-2 bg-brand-yellow text-black')}>
                    {noteText(wrong)}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={cn(GLASS, 'flex items-center gap-2 rounded-full p-2 shadow-2xl shadow-black/50', lockLeft > 0 && 'border-brand-red-soft')}>
              {/* readOnly, not disabled: a disabled input drops focus and closes the phone keyboard between guesses. */}
              <input ref={input} value={draft} readOnly={!canType} onChange={(e) => { setDraft(e.target.value.slice(0, 60)); if (wrong) setWrong(null); }} autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="send"
                placeholder={pending ? '' : note ?? g.placeholder} aria-label={g.placeholder}
                className={cn('h-12 min-w-0 flex-1 bg-transparent px-4 text-lg font-bold text-white outline-none placeholder:text-white/45', !canType && 'opacity-60')} style={poppins} />
              <button type="submit" disabled={!canType || !draft.trim()} aria-label="OK"
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-black shadow-[0_3px_0_#b98a00] transition-transform active:translate-y-0.5 disabled:opacity-40"><ArrowUp className="size-6" strokeWidth={3} /></button>
            </form>
          </div>
        )}
        {canAnswer && !revealed && !closed && !pending && now >= attempt.deadlineAt && now < attempt.deadlineAt + CHECKS_END_MS && (
          <p className={cn(GLASS, 'pointer-events-auto mx-auto w-fit rounded-full px-4 py-2 text-sm font-bold text-white/85')} role="status">{waitingHere.length > 0 ? g.checkingLater(waitingHere[waitingHere.length - 1].text) : wrong ? (wrong.tone === 'unsure' ? `„${wrong.text}“ ვერ დადასტურდა` : noteText(wrong)) : 'დრო ამოიწურა · პასუხები მოწმდება…'}</p>
        )}
        {!canAnswer && !revealed && (
          <p className={cn(GLASS, 'pointer-events-auto mx-auto flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white/85')}><Eye className="size-4" aria-hidden />{eliminated ? 'გავარდი · უყურებ' : 'უყურებ'}</p>
        )}

        <AnimatePresence>
          {(showResult || revealed) && (
            <Sheet key={`result-${id}`} tall={revealed}>
              <div role="status">
                <p className="text-xs font-bold text-white/55">{prompt}</p>
                {canAnswer && current && (
                  <>
                    <p className="mt-1 text-xl font-black leading-tight" style={poppins}>{current.name ?? (tier !== null ? 'შენი პასუხი ჩაითვალა' : sent?.text ?? g.missLine)}</p>
                    {tier !== null ? <p className="mt-1 text-sm text-white/70">{g.tierLines[tier]}</p> : <p className="mt-1 text-sm text-white/70">{g.missLine}</p>}
                  </>
                )}
                {!revealed && <p className="mt-3 text-xs font-bold text-white/50">{now < attempt.deadlineAt ? <>დაელოდე, სანამ დრო ამოიწურება · <span className="tabular-nums text-brand-yellow">{Math.ceil(msLeft / 1000)}</span></> : 'დრო ამოიწურა · პასუხები მოწმდება…'}</p>}
                {canAnswer && waitingHere.map((w) => (
                  <p key={w.text} className="mt-2 flex items-center gap-2 text-sm font-bold" data-sky-shot-waiting><Loader2 className="size-4 shrink-0 animate-spin text-brand-yellow motion-reduce:animate-none" aria-hidden />{g.checkingLater(w.text)}</p>
                ))}
                {revealed && q === total - 1 && waitingHere.length === 0 && now > attempt.deadlineAt + LAST_CHECKS_MS && <p className="mt-2 text-sm font-bold text-white/70">ბოლო პასუხები მოწმდება…</p>}
                {revealed && found.length > 0 && (
                  <>
                    <p className="mt-4 text-[11px] font-black uppercase tracking-[0.18em] text-white/55">{TIER_EMOJI[0]} {g.obvious}</p>
                    <Chips names={found.map((r) => `${pick(r.name)} · ${r.count}`)} />
                  </>
                )}
                {revealed && missed.length > 0 && (
                  <>
                    <p className="mt-3 text-[11px] font-black uppercase tracking-[0.18em] text-brand-yellow">{TIER_EMOJI[TIER_EMOJI.length - 1]} {g.rarest}</p>
                    <Chips names={missed.map((r) => pick(r.name))} />
                  </>
                )}
                {revealed && fits !== null && <p className="mt-3 text-xs text-white/50">{g.answers(fits)}</p>}
                {revealed && <div className="mt-4 xl:hidden">{board}</div>}
              </div>
            </Sheet>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div lang="ka" className="fixed inset-x-0 z-[110] select-none overflow-hidden bg-skyshot-deep font-fun text-white" style={{ top: viewport?.top ?? 0, height: viewport ? viewport.height : '100dvh' }} data-sky-shot>
      <SkyShotScene className="absolute inset-0" customization={avatarCustomization} seed={seed} rest={banked * scale} celebrateFrom={CELEBRATE_FROM * scale} kick={canAnswer ? kick : null} cover={intro ? 0.6 : 0.47} intro={intro} onAltitude={onAltitude} onApex={onApex} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0">
        <div className="relative mx-auto flex h-full max-w-lg flex-col px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-[max(env(safe-area-inset-top),12px)]">{hud}</div>
      </div>
      {/* Desktop: the live leaderboard beside the game. */}
      <div className="pointer-events-auto absolute right-6 top-6 hidden max-h-[calc(100%-3rem)] w-[340px] overflow-y-auto xl:block">{board}</div>
    </div>
  );
}

function Header({ onExit, pips, q, total, points, rank, alive, canAnswer, eliminated, compact = false, outOf = true }: {
  onExit: () => void;
  pips: ReadonlyArray<{ tier: number | null }>;
  q: number | null;
  total: number;
  points: number;
  rank: number | null;
  alive: number;
  canAnswer: boolean;
  eliminated: boolean;
  /** A phone keyboard is up: the kicks' row makes room for the answer box. */
  compact?: boolean;
  /** The round is the whole show so far: its best possible score is worth showing. */
  outOf?: boolean;
}) {
  return (
    <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-y-1">
      <button type="button" onClick={onExit} aria-label="გასვლა" className={ROUND}><X className="size-5" /></button>
      {/* Ten pips are wider than a phone's top bar: their own row there, shrunk to fit. */}
      <div className={cn('order-last h-8 w-full justify-center sm:order-none sm:flex sm:w-auto', compact ? 'hidden' : 'flex')}><div className="origin-top scale-[0.8] sm:scale-100"><Pips results={pips} current={canAnswer ? q : null} total={total} /></div></div>
      {canAnswer ? (
        <p className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-white/15 bg-black/45 pl-1 pr-3 font-black tabular-nums backdrop-blur-md" style={poppins}>
          <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-sm text-black">{rank != null ? placeOf(rank) : '–'}</span>
          <span dir="ltr"><span className="text-lg text-brand-yellow" data-daily-score>{points}</span>{outOf && <span className="text-[11px] text-white/55">/{total * 100}</span>}</span>
        </p>
      ) : (
        <span className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 text-sm font-black tabular-nums backdrop-blur-md" style={poppins}>
          {eliminated ? 'OUT' : <Eye className="size-4" aria-hidden />} {alive}
        </span>
      )}
    </header>
  );
}
