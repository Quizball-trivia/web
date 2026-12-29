'use client';

// Question screens shared by Weekend League, the career path games and the live show.

import { useState } from 'react';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ResultSplash } from '@/features/daily/components/ResultSplash';
import { useLocale } from '@/contexts/LocaleContext';
import { findClubByName, indexedClubCrest } from '@/lib/clubs';
import { poppins } from '../constants';
import type { RoundDef } from './gauntlet.types';
import { AnswerBtn, GauntletHeader, QuestionCard, RoundProgressDashes, type AnswerState } from './RoundChrome';
import { cn } from '@/lib/utils';
import { upperText } from '@/lib/i18n/typography';

export interface RoundHeaderModel {
  gameIndex: number;
  round: RoundDef;
  score: number;
  rank: number | null;
  secondsLeft: number;
  spectator?: boolean;
  step?: string;
  stepKind?: 'question' | 'clue';
  /** Always-on placement pill (mobile) — rendered left of the score line. */
  rankPill?: React.ReactNode;
  onQuit: () => void;
}

/** Full-screen round scaffold in the daily-challenge layout. */
export function RoundScreenShell({
  header,
  splashProps,
  overlay,
  children,
}: {
  header: RoundHeaderModel;
  splashProps?: React.ComponentProps<typeof ResultSplash>;
  /** Round/game intro, absolutely positioned over the question area only —
   *  the header and timer stay visible above it, as in ranked. */
  overlay?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    // pb clears the fixed mobile/tablet bottom nav (xl:hidden in AppShell) —
    // without it the last MCQ option hides under the tab bar on phones.
    <div className="flex min-h-screen flex-col pb-28 xl:pb-10">
      <GauntletHeader {...header} />
      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-3">
        <RoundProgressDashes round={header.round} />
        {children}
        <AnimatePresence>{overlay}</AnimatePresence>
        {/* Anchored to the question column's edge, ranked-style — a centred
            splash lands on the answer grid. Defaults here; an explicit
            tone/align on splashProps still wins. */}
        {splashProps && <ResultSplash tone="ranked" align="edge" {...splashProps} />}
      </div>
    </div>
  );
}

/** The immersive gauntlet backdrop — identical for prototype and live play. */
export function GauntletBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-page-alt font-fun">
      {children}
    </div>
  );
}

export interface PairChoice {
  key: string;
  label: React.ReactNode;
  prefix?: React.ReactNode;
  state: AnswerState;
}

/** Two tall side-by-side answers — true/false and higher/lower rounds. */
export function PairAnswers({
  choices,
  disabled,
  onPick,
}: {
  choices: [PairChoice, PairChoice];
  disabled: boolean;
  onPick: (key: string, index: number) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5">
      {choices.map((c, i) => (
        <AnswerBtn
          key={c.key}
          tall
          label={c.label}
          prefix={c.prefix}
          state={c.state}
          disabled={disabled}
          onClick={() => onPick(c.key, i)}
        />
      ))}
    </div>
  );
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface ListedOption {
  key: string;
  label: React.ReactNode;
  state: AnswerState;
}

/** Vertical option list with letter chips — the MCQ / career-path answers. */
export function AnswerOptionList({
  options,
  disabled,
  onPick,
  columns = false,
}: {
  options: ListedOption[];
  disabled: boolean;
  onPick: (key: string, index: number) => void;
  /** Two columns on wide screens (career-path style); single column otherwise. */
  columns?: boolean;
}) {
  return (
    <div className={columns ? 'mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2' : 'mt-3 flex flex-col gap-2.5'}>
      {options.map((o, i) => (
        <AnswerBtn
          key={o.key}
          label={o.label}
          prefix={
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-line/50 font-poppins text-sm font-black text-white/70">
              {OPTION_LETTERS[i] ?? ''}
            </span>
          }
          state={o.state}
          disabled={disabled}
          onClick={() => onPick(o.key, i)}
        />
      ))}
    </div>
  );
}

/** Career chip: an explicit crest, or a club name we resolve to one. */
export interface CareerItem {
  imageSrc?: string;
  label?: string;
  /** Name used for crest lookup — always English; label may be localized. */
  matchName?: string;
}

/** The career chain inside the question card: chips joined by yellow arrows. */
export function CareerPathCard({ heading, items }: { heading: string; items: CareerItem[] }) {
  return (
    <QuestionCard>
      <div>
        <div className="text-center text-base sm:text-lg">{heading}</div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {items.map((item, i) => (
            <motion.span
              key={`${item.imageSrc ?? item.label}-${i}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.12 }}
              className="flex items-center gap-2"
            >
              <CareerChip item={item} />
              {i < items.length - 1 && <ArrowRight className="size-4 shrink-0 text-brand-yellow" />}
            </motion.span>
          ))}
        </div>
      </div>
    </QuestionCard>
  );
}

/** A label word too long for the tile (ΓΙΟΥΒΕΝΤΟΥΣ, ФИОРЕНТИНА) is set smaller instead of breaking in the middle. */
const chipLabelSize = (label: string) => (label.split(/[\s-]+/).some((word) => word.length >= 9) ? 'text-xs leading-tight sm:text-xs sm:leading-tight' : 'text-xs leading-tight');

/** One club in the chain: crest when we can resolve one (with the name under
 *  it), a text chip otherwise — never a bare unlabelled logo. */
export function CareerChip({ item }: { item: CareerItem }) {
  // A crest that fails to load drops to the next source (index → registry → monogram), never retried.
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const name = item.matchName ?? item.label;
  const candidates = item.imageSrc ? [item.imageSrc] : [indexedClubCrest(name), findClubByName(name)?.logo ?? null];
  const src = candidates.find((c): c is string => Boolean(c) && !failed.has(c!)) ?? null;
  if (src == null) {
    // No crest in the registry: a monogram shield keeps the chain visually
    // uniform — every step reads as a badge, never a bare text pill.
    const initials = upperText((item.label ?? '?').trim().slice(0, 2));
    return (
      <span className="flex w-16 flex-col items-center gap-1 sm:w-20">
        <span className="flex size-11 items-center justify-center rounded-lg border-2 border-line bg-line/50 font-poppins text-sm font-black text-white sm:size-14 sm:text-base">
          {initials}
        </span>
        {item.label && (
          <span className={cn("w-full text-center font-poppins font-bold text-white/70 [overflow-wrap:anywhere]", chipLabelSize(item.label))}>
            {item.label}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className="flex w-16 flex-col items-center gap-1 sm:w-20">
      {/* White tile: dark crests (Juventus, Newcastle…) vanish on the dark boards. */}
      <span className="flex size-11 items-center justify-center rounded-lg bg-white p-1 sm:size-14">
        <Image
          src={src}
          alt={item.label ?? ''}
          width={96}
          height={96}
          className="size-full object-contain"
          unoptimized
          onError={() => setFailed((prev) => new Set(prev).add(src))}
        />
      </span>
      {item.label && (
        <span className={cn("w-full text-center font-poppins font-bold text-white/70 [overflow-wrap:anywhere]", chipLabelSize(item.label))}>
          {item.label}
        </span>
      )}
    </span>
  );
}

/** Higher/lower card body: stat label, subject, optional value, prompt. */
export function HigherLowerCard({
  statLabel,
  stepLabel,
  subject,
  value,
  prompt,
}: {
  statLabel: string;
  stepLabel?: string;
  subject?: string;
  value?: string;
  prompt: string;
}) {
  return (
    <QuestionCard>
      <div className="text-center">
        {/* The STAT is the question — big. The prompt is the small ask under
            it; the two names live on the answer buttons. */}
        <div className="text-xl leading-snug sm:text-2xl">
          {statLabel}
        </div>
        {subject && <div className="mt-2 text-lg sm:text-xl">{subject}</div>}
        {value && (
          <div className="mt-1 font-poppins text-3xl font-black tabular-nums text-brand-yellow" style={poppins}>
            {value}
          </div>
        )}
        <div className="mt-2 font-poppins text-xs font-bold text-white/70">
          {prompt}
          {stepLabel ? ` · ${stepLabel}` : ''}
        </div>
      </div>
    </QuestionCard>
  );
}

export interface WhoAmIClue {
  text: string;
  revealed: boolean;
  points: number;
}

/** All clue cards render upfront — locked ones show `???` — with a per-clue
 *  points pill on the right, as in the ranked clues panel. */
export function WhoAmIClueLadder({ clues }: { clues: WhoAmIClue[] }) {
  return (
    <div className="mt-4 space-y-1.5">
      {clues.map((clue, i) => (
        <motion.div
          key={i}
          initial={i === 0 ? false : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          className="flex items-center gap-3 rounded-xl bg-line/30 px-5 py-4"
        >
          <div className="min-w-0 flex-1 text-center">
            <p
              className={`font-fun text-base font-black ${
                clue.revealed ? 'text-white' : 'text-white/50'
              }`}
            >
              {clue.revealed ? clue.text : '???'}
            </p>
          </div>
          <span
            className={`inline-flex h-8 min-w-[3rem] shrink-0 items-center justify-center rounded-xl border-2 border-brand-green font-poppins text-sm font-black tabular-nums ${
              clue.revealed
                ? 'bg-brand-green text-play-ink '
                : 'bg-surface-page text-brand-green'
            }`}
          >
            {clue.points}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

/** Type-the-name panel: the blue input with green submit / red give up while
 *  open, or the verdict box once locked — matching the ranked clues panel. */
export function TypedAnswerPanel({
  locked,
  outcome,
  answerText,
  guess,
  onGuessChange,
  onSubmit,
  onGiveUp,
  readOnly,
}: {
  locked: boolean;
  /** Verdict once locked; null renders nothing while the reveal is pending. */
  outcome: 'correct' | 'wrong' | null;
  /** Correct answer shown on a wrong verdict (empty hides the line). */
  answerText: string;
  guess: string;
  onGuessChange: (v: string) => void;
  onSubmit: () => void;
  onGiveUp?: () => void;
  readOnly?: boolean;
}) {
  const { t } = useLocale();
  if (locked) {
    if (outcome == null) return null;
    if (outcome === 'correct') {
      return (
        <div className="mt-4 rounded-xl bg-brand-green px-5 py-4 text-center font-poppins text-base font-black text-play-ink">
          {t('weekendLeague.gCorrect')}
        </div>
      );
    }
    // Wrong: plain text — the boxed red pill drew more attention than the answer.
    return (
      <div className="mt-4 text-center font-poppins text-base font-black">
        {answerText ? (
          <>
            <span className="text-white/70">{t('weekendLeague.gCorrectAnswer')}</span>{' '}
            <span className="text-brand-green-light">{answerText}</span>
          </>
        ) : (
          <span className="text-brand-red-soft">{t('weekendLeague.gWrong')}</span>
        )}
      </div>
    );
  }
  return (
    <div className="mt-4 space-y-2">
      <input
        type="text"
        placeholder={t('possession.typeYourAnswerPlaceholder')}
        value={guess}
        onChange={(e) => onGuessChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSubmit();
        }}
        disabled={readOnly}
        aria-label={t('possession.typeYourAnswerAriaLabel')}
        className="h-14 w-full rounded-xl border-none bg-raised px-5 text-center font-poppins text-base text-white outline-none placeholder:text-white/70 focus:outline-none disabled:opacity-50"
       
      />
      <div className={onGiveUp ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3'}>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!guess.trim() || readOnly}
          className="h-14 rounded-xl bg-brand-yellow font-poppins text-play-ink outline-none transition-colors hover:bg-brand-yellow-deep disabled:cursor-not-allowed disabled:opacity-40"
          style={{ fontSize: 16, }}
        >
          {t('possession.submit')}
        </button>
        {onGiveUp && (
          <button
            type="button"
            onClick={onGiveUp}
            disabled={readOnly}
            className="h-14 rounded-xl bg-brand-red-soft font-poppins text-play-ink outline-none transition-colors hover:bg-brand-red-deep disabled:opacity-40"
            style={{ fontSize: 16, }}
          >
            {t('possession.giveUp')}
          </button>
        )}
      </div>
    </div>
  );
}
