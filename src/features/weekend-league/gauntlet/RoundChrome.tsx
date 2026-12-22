'use client';

import { SoundButton } from '@/features/auction/components/shared/AuctionAudioControl';
import { footballText } from '@/components/game/FootballText';
import { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { poppins } from '../constants';
import { Eye, XCircle } from 'lucide-react';
import { DailyChallengeHeader } from '@/features/daily/components/DailyChallengeHeader';
import { useLocale } from '@/contexts/LocaleContext';
import { ROUND_LABEL_KEYS, ROUNDS } from './gauntlet.data';
import type { RoundDef } from './gauntlet.types';

/**
 * Shared chrome for gauntlet rounds, matching the daily-challenge / ranked
 * question surfaces: the blue header pills, the frosted question card and the
 * yellow-outline answer buttons.
 */
export function GauntletHeader({
  gameIndex,
  round,
  score,
  rank,
  secondsLeft,
  spectator = false,
  step,
  stepKind = 'question',
  rankPill,
  onQuit,
}: {
  gameIndex: number;
  round: RoundDef;
  score: number;
  /** null = not on the visible board (live boards are truncated). */
  rank: number | null;
  secondsLeft: number;
  spectator?: boolean;
  /** "2/5" when the round holds several questions. */
  step?: string;
  /** who-am-i is ONE question revealed clue by clue — its pill counts CLUES
   *  ("მინიშნება 2/5"), not questions ("კითხვა 1/5" confused the final's
   *  players, Aug-24 report). */
  stepKind?: 'question' | 'clue';
  rankPill?: React.ReactNode;
  onQuit: () => void;
}) {
  const { t } = useLocale();
  void gameIndex; // kept in the API for callers; the meta line that used it is gone
  void rank; // rank lives in the RankPill now; prop kept for callers
  return (
    <div>
      <DailyChallengeHeader
        onQuit={onQuit}
        currentIndex={round.index}
        total={ROUNDS.length}
        timeLeft={secondsLeft}
        centerLabel={
          step
            ? t(stepKind === 'clue' ? 'weekendLeague.clueCounter' : 'possession.questionCounter',
                { current: step.split('/')[0], total: step.split('/')[1] })
            : t('possession.questionCounter', { current: 1, total: 1 })
        }
      />
      {/* Players see their score; spectators get a slim centered chip — the
          playtest showed that NO indicator reads as "answers are broken". */}
      {spectator ? (
        <div className="mx-auto mt-2 flex max-w-3xl items-center justify-center px-4">
          <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-poppins text-[11px] font-black uppercase tracking-widest text-white/70">
            <Eye className="size-3.5" /> {t('weekendLeague.gSpectator')}
          </span>
        </div>
      ) : (
        <div className="mx-auto mt-2 flex max-w-3xl items-center justify-between gap-2 px-4 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50">
          <span className="flex items-center gap-2"><SoundButton className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" />{rankPill}</span>
          <span className="font-poppins text-[15px] font-black tabular-nums text-white">
            {t('weekendLeague.gPointsWord', { n: score })}
          </span>
        </div>
      )}
    </div>
  );
}

/** Round progress dashes — rendered INSIDE the question area so the round
 *  transition overlay covers them, as it does in ranked. */
export function RoundProgressDashes({ round }: { round: RoundDef }) {
  return (
    <div className="mx-auto mb-2 flex max-w-3xl items-center gap-1.5">
      {ROUNDS.map((r) => (
        <span
          key={r.index}
          className={`h-1 flex-1 rounded-full ${
            r.index < round.index ? 'bg-brand-green-light' : r.index === round.index ? 'bg-brand-yellow' : 'bg-white/10'
          }`}
        />
      ))}
    </div>
  );
}

/** Frosted question card, as in the daily games. */
export function QuestionCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex items-center rounded-[24px] border border-white/10 bg-white/5 px-5 py-5 text-white backdrop-blur-sm sm:px-6 sm:py-6"
      style={{
        fontFamily: "'Poppins', sans-serif",
        fontWeight: 700,
        fontSize: 'clamp(15px, 1.9vw, 26px)',
        minHeight: 'clamp(84px, 10vw, 132px)',
      }}
    >
      <div className="w-full min-w-0 text-center leading-snug [overflow-wrap:anywhere]">{typeof children === "string" ? footballText(children) : children}</div>
    </div>
  );
}

/** `pending` = your pick, awaiting the server verdict (WL scrubs the answer
 *  key from dispatches, so the ack is the earliest honest verdict). */
export type AnswerState = 'idle' | 'pending' | 'correct' | 'wrong' | 'faded';

/** Daily-style answer button: yellow outline → green fill / red outline. */
export function AnswerBtn({
  label,
  prefix,
  state,
  disabled,
  tall = false,
  onClick,
}: {
  label: React.ReactNode;
  prefix?: React.ReactNode;
  state: AnswerState;
  disabled?: boolean;
  tall?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative flex min-w-0 items-center justify-center overflow-hidden rounded-[16px] px-2 py-2 sm:px-4 transition-shadow duration-150 ${
        tall
          ? 'min-h-[68px] sm:min-h-[86px] md:min-h-[100px]'
          : 'min-h-[62px] sm:min-h-[72px] md:min-h-[82px]'
      }`}
      style={{
        ...{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: '0', lineHeight: 1.2 },
        fontSize: 'clamp(14px, 2vw, 26px)',
        textTransform: 'uppercase',
        color: state === 'wrong' ? '#FB3101' : '#FFFFFF',
        opacity: state === 'faded' ? 0.45 : 1,
        backgroundColor: state === 'correct' ? '#38B60E' : 'transparent',
        border:
          state === 'correct'
            ? 'none'
            : state === 'wrong'
              ? '2px solid #FB3101'
              : '2px solid #FFE500',
        boxShadow:
          state === 'correct'
            ? '0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)'
            : state === 'wrong'
              ? '0 1.76px 6.334px 1.32px rgba(251,49,1,0.25)'
              : '0 0 6.334px 1.32px rgba(255,229,0,0.25)',
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {/* Option letter pinned to the corner so it never shifts with the label. */}
      {prefix && <span className="absolute start-2.5 top-2">{prefix}</span>}
      <div className={`flex min-w-0 items-center justify-center gap-1 text-center sm:gap-3 ${prefix ? 'pt-8 sm:pt-0 sm:ps-6' : ''}`}>
        <span className="min-w-0 [overflow-wrap:anywhere]">{typeof label === 'string' ? footballText(label) : label}</span>
        {state === 'wrong' && <XCircle className="size-6 shrink-0" />}
      </div>
    </button>
  );
}

/**
 * Between-round overlay — the same component ranked matches use for their round
 * transitions, so the language is identical.
 */
export function RoundIntroOverlay({ round, onDone }: { round: RoundDef; onDone: () => void }) {
  const { t } = useLocale();
  useEffect(() => {
    // Long enough to actually read (the 1.8s version registered as a flash);
    // the round-start dispatch lead budgets for exactly this duration.
    const id = setTimeout(onDone, 2_200);
    return () => clearTimeout(id);
  }, [onDone]);

  // SSR-safe portal gate (no setState-in-effect: the store never changes).
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (!mounted) return null;

  // Masking an opaque plate never worked: the overlay is `inset-0` inside the
  // max-w-3xl question column, so it can only ever BE that column's rectangle.
  // Instead it's a scrim + a card that owns its own rounded shape — the same
  // pattern GameIntro already uses, so the two intros read as one family.
  // PORTALED to <body>: inside the keyed screen transition the entering
  // wrapper's transform/opacity makes `fixed` behave like `absolute` and lets
  // the z-40 rank rails paint above the scrim for the 220ms entrance (Codex
  // review) — at the document root the stacking is deterministic.
  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="fixed inset-0 z-[70] flex items-center justify-center px-4"
    >
      <div className="pointer-events-none absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, scale: 0.86, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="relative w-full max-w-sm overflow-hidden rounded-[28px] bg-brand-blue px-6 py-7 text-center shadow-[0_18px_60px_rgba(22,69,255,0.35)]"
      >
        <motion.div
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 26, delay: 0.05 }}
          className="font-poppins text-balance text-[15px] font-bold uppercase leading-tight tracking-[0.14em] text-brand-yellow sm:text-[19px] sm:tracking-[0.22em]"
        >
          {t(ROUND_LABEL_KEYS[round.type])}
        </motion.div>
        <motion.div
          initial={{ y: 18, opacity: 0, scale: 0.92 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22, delay: 0.14 }}
          className="mt-2 font-poppins text-[34px] font-extrabold uppercase leading-none tracking-wider text-white sm:text-[44px]"
        >
          {t('weekendLeague.gRoundWord')} <span style={poppins}>{round.index + 1}</span>
        </motion.div>
        <motion.div
          initial={{ y: -8, opacity: 0, scale: 0.85 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22, delay: 0.24 }}
          className="mt-3 font-poppins text-[13px] font-bold uppercase tracking-[0.22em] text-brand-yellow sm:text-[15px]"
        >
          {t('weekendLeague.gUpTo', { n: round.maxPoints })}
        </motion.div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
