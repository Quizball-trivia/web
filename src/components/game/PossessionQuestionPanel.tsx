'use client';

import { footballText } from '@/components/game/FootballText';
import { useEffect, useRef, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, X } from 'lucide-react';
import type { GameQuestion } from '@/lib/domain/gameQuestion';
import type { AnswerStateArray, Phase } from '@/lib/types/game.types';
import { ArenaScoreSplash } from '@/components/game/ArenaScoreSplash';
import { isLongAnswerSet } from '@/components/game/AdaptiveAnswerText';
import { QuestionImageCard } from '@/components/game/QuestionImageCard';
import { MatchHudIconButton } from '@/features/possession/components/MatchHudPrimitives';
import { MAX_PENALTY_ROUNDS } from '@/features/possession/types/possession.types';
import { useLocale } from '@/contexts/LocaleContext';

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  lineHeight: 1,
} as const;

export interface PartyPickInfo {
  userId: string;
  username: string;
  selectedIndex: number | null;
  isCorrect?: boolean | null;
  /**
   * Per-player accent color (hex) for the pick chip. In party-quiz mode this
   * is wired to the standings rank-color so each chip matches its row.
   */
  accentColor?: string;
}

interface PossessionQuestionPanelProps {
  phase: Phase;
  isPenaltyPhase: boolean;
  isShotPhase: boolean;
  isLastAttackPhase: boolean;
  /** Penalty round to display (1..5 in regulation, 1 in sudden death). */
  penaltyDisplayRound?: number;
  /** Penalty round total to display (5 in regulation, 1 in sudden death). */
  penaltyDisplayTotal?: number;
  isPenaltySuddenDeath?: boolean;

  question: GameQuestion | null;
  qIndex: number;
  totalQuestions: number;
  /** Replaces the "QUESTION x/y" pill text (modes that count rounds, not questions). */
  counterLabel?: string;
  /** Takes the pill over from the counter text (the zone match puts the question's category there). */
  counterContent?: ReactNode;
  timeRemaining: number | null;
  /** The last seconds: the clock turns red. */
  timerUrgent?: boolean;

  showOptions: boolean;
  selectedAnswer: number | null;
  answerStates: AnswerStateArray;
  opponentAnswer: number | null;
  /** Tutorial-only gate: all other MCQ options are visibly disabled. */
  guidedAnswerIndex?: number | null;

  /**
   * Optional list of other players' picks (party-quiz mode). When provided,
   * each card renders stacked chips on the right edge for every player who
   * picked that option. Replaces the single-opponent notch.
   */
  partyPicks?: PartyPickInfo[];

  showPlayerSplash?: boolean;
  showOpponentSplash?: boolean;
  playerSplashPoints?: number | null;
  opponentSplashPoints?: number | null;
  playerSplashVariant?: 'pending' | 'points';
  opponentSplashVariant?: 'pending' | 'points';
  onPlayerSplashComplete?: () => void;
  onOpponentSplashComplete?: () => void;

  onAnswer: (index: number) => void;
  /**
   * Given by a mode that says when a tap counts: answers not open yet look it, they never glide under a finger, and a
   * press counts even if its answer moved before the release.
   */
  answersOpen?: boolean;

  /** The counter pill in the other side's colour. */
  counterTone?: 'blue' | 'red';
  /** Stands where the clock stands, in its size (a mode with something else to show there for a moment). */
  timerSlot?: ReactNode;
  /** Along the lower edge of the question's box. */
  questionFoot?: ReactNode;
  /** Drawn on each answer's corners, over its edge: who picked it. Given: every answer is wrapped to carry them. */
  optionMark?: (index: number) => ReactNode;

  /** Little height, whatever the width (a phone held sideways): the sizes of a small phone. */
  compact?: boolean;

  /** Party quiz mobile: mute · question · timer · quit in one aligned row. */
  partyMatchHeader?: {
    muted: boolean;
    onToggleMute: () => void;
    onQuit: () => void;
  };
}

// Mini-notch matching the production possession opponent notch (white outer
// pill with a colored stripe inside) but small enough to stack 3 on one
// side, 2 on the other. White outer keeps every color legible — including
// yellow on a green correct-answer fill.
function renderPartyPickChip(
  pick: PartyPickInfo,
  side: 'left' | 'right',
  t: ReturnType<typeof useLocale>['t'],
) {
  const fill = pick.accentColor ?? 'rgba(255,255,255,0.85)';
  const initialX = side === 'right' ? 8 : -8;
  const wrapperRadius = side === 'right' ? 'rounded-l-md' : 'rounded-r-md';
  const stripeRadius = side === 'right' ? 'rounded-l-sm' : 'rounded-r-sm';
  const justify = side === 'right' ? 'justify-end pr-[2px]' : 'justify-start pl-[2px]';

  return (
    <motion.span
      key={pick.userId}
      initial={{ x: initialX, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      className={`flex h-5 w-[8px] items-center bg-white ${wrapperRadius} ${justify}`}
      aria-label={t('possession.partyPickSelected', { username: pick.username })}
      title={pick.username}
    >
      <span
        className={`block h-3 w-[3px] ${stripeRadius}`}
        style={{ backgroundColor: fill }}
      />
    </motion.span>
  );
}

/** A press that wandered further than this was a scroll, not a tap. */
const PRESS_SLOP_PX = 12;
/** A release's own click comes within this; only without one does the press stand for it. */
const CLICK_WAIT_MS = 60;

function getButtonState(
  index: number,
  selectedAnswer: number | null,
  answerStates: AnswerStateArray,
  correctIndex: number | undefined,
  showOptions: boolean,
  revealCorrectAnswer: boolean,
): 'default' | 'selected-correct' | 'selected-wrong' | 'reveal-correct' {
  const state = answerStates[index];
  if (state === 'correct') return 'selected-correct';
  if (state === 'wrong') return 'selected-wrong';

  // After round resolves, reveal the correct answer (even if not selected by player)
  if (revealCorrectAnswer && !showOptions && correctIndex === index) return 'reveal-correct';

  return 'default';
}

export function PossessionQuestionPanel({
  phase,
  isPenaltyPhase,
  isShotPhase,
  penaltyDisplayRound,
  penaltyDisplayTotal,
  isPenaltySuddenDeath = false,
  question,
  qIndex,
  totalQuestions,
  counterLabel,
  counterContent,
  timeRemaining,
  timerUrgent = false,
  showOptions,
  selectedAnswer,
  answerStates,
  opponentAnswer,
  guidedAnswerIndex = null,
  partyPicks,
  showPlayerSplash = false,
  showOpponentSplash = false,
  playerSplashPoints = null,
  opponentSplashPoints = null,
  playerSplashVariant = 'points',
  opponentSplashVariant = 'points',
  onPlayerSplashComplete,
  onOpponentSplashComplete,
  onAnswer,
  answersOpen,
  counterTone = 'blue',
  timerSlot,
  questionFoot,
  optionMark,
  compact = false,
  partyMatchHeader,
}: PossessionQuestionPanelProps) {
  const { t } = useLocale();

  // On small screens the pitch + header push the 4 answer options below the
  // fold, so the player has to scroll to see them all. When a question's
  // options appear, auto-scroll the answer grid fully into view (its
  // scroll-mb-* keeps clearance below the last row). Fires once per question,
  // for every question kind (image or text). Mobile only — desktop's split
  // layout already fits both pitch and options.
  const optionsRef = useRef<HTMLDivElement | null>(null);
  const questionId = question?.id ?? null;
  const autoScrolledQuestionRef = useRef<string | null>(null);
  const tapsJudged = answersOpen !== undefined;
  useEffect(() => {
    if (!showOptions || !questionId) return;
    if (autoScrolledQuestionRef.current === questionId) return;

    const grid = optionsRef.current;
    if (!grid || grid.offsetParent === null) return; // hidden (e.g. desktop split layout)
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return; // lg+: panel fits

    autoScrolledQuestionRef.current = questionId;
    // Two RAFs so the option cards (which fade/translate in on showOptions) have
    // finished their entry layout before we measure + scroll.
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        optionsRef.current?.scrollIntoView({ behavior: tapsJudged ? 'auto' : 'smooth', block: 'end', inline: 'nearest' });
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [questionId, showOptions, tapsJudged]);

  // The browser sends no click when the button moved between press and release: the press stands for it.
  const pressed = useRef<{ pointerId: number; option: string; questionId: string; x: number; y: number } | null>(null);
  const answerRef = useRef({ onAnswer, options: question?.options });
  useEffect(() => { answerRef.current = { onAnswer, options: question?.options }; }, [onAnswer, question?.options]);
  useEffect(() => {
    if (!tapsJudged) return;
    let timer = 0;
    const clicked = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest?.('[data-mcq-option-index]')) window.clearTimeout(timer);
    };
    const release = (event: PointerEvent) => {
      const press = pressed.current;
      if (!press || press.pointerId !== event.pointerId) return;
      pressed.current = null;
      if (event.type !== 'pointerup' || press.questionId !== questionId) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > PRESS_SLOP_PX) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // The answer that was pressed, wherever it stands by now.
        const index = answerRef.current.options?.indexOf(press.option) ?? -1;
        if (index >= 0) answerRef.current.onAnswer(index);
      }, CLICK_WAIT_MS);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('click', clicked, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', clicked, true);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, [tapsJudged, questionId]);

  if (phase === 'goal') return null;
  if (!question) return null;

  const isPlaying = isPenaltyPhase
    ? phase === 'penalty-playing'
    : isShotPhase
      ? phase === 'shot' && selectedAnswer === null
      : phase === 'playing';

  const correctIndex = question.correctIndex;
  const displayQuestionNum = qIndex + 1;
  const displayTimer = timeRemaining ?? 0;
  const timerLabel = displayTimer >= 10 ? `${displayTimer}` : `0${displayTimer}`;
  // Image MCQs render a photo band above the prompt; everything below it uses
  // a compact variant so the options grid stays above the fold.
  const hasQuestionImage = Boolean(question.image) && !isPenaltyPhase && !isShotPhase;
  // Variant C: stack answers in one full-width column when any is long, so long
  // sentences read well; otherwise keep the compact 2×2 grid.
  const stackedAnswers = isLongAnswerSet(question.options);

  const questionPillClass =
    `flex items-center justify-center rounded-xl text-white transition-colors ${counterTone === 'red' ? 'bg-tictactoe' : 'bg-brand-blue'}`;
  const timerPillClass = `flex shrink-0 items-center justify-center rounded-xl tabular-nums ${
    timerUrgent ? 'bg-brand-red text-play-ink' : 'bg-brand-blue text-white'
  }`;

  const questionCounterLabel = counterLabel ?? (isPenaltyPhase
    ? isPenaltySuddenDeath
      // Sudden-death kicks are still penalties — the generic "Question 1/1"
      // label here read as a glitch to players mid-shootout (bug report).
      ? t('possession.suddenDeath')
      : t('possession.penaltyRound', {
        round: penaltyDisplayRound ?? 1,
        max: penaltyDisplayTotal ?? MAX_PENALTY_ROUNDS,
      })
    : t('possession.questionCounter', {
      current: displayQuestionNum,
      total: totalQuestions,
    }));

  const questionPill = (
    <div
      className={`${questionPillClass} py-1 text-center [overflow-wrap:anywhere] min-w-0 flex-1 px-3 ${compact ? 'min-h-[36px]' : 'min-h-[40px] sm:min-h-[52px] sm:px-5 md:min-h-[62px] lg:min-h-[72px]'} ${
        partyMatchHeader || (counterContent && (timeRemaining !== null || timerSlot)) ? '' : 'px-5'
      }`}
      style={{
        ...poppins,
        lineHeight: 1.4,
        fontSize: compact ? '14px' : partyMatchHeader ? 'clamp(12px, 3vw, 18px)' : 'clamp(14px, 2.2vw, 26px)',
      }}
    >
      {counterContent ?? questionCounterLabel}
    </div>
  );

  // A null timeRemaining means "this mode has no clock" (training, promo) —
  // render no pill at all rather than a frozen 00.
  // Beside a category (two lines) the clock is as tall as it, narrower on a phone, with large digits.
  const timerSize = counterContent ? `self-stretch font-bold ${compact ? 'w-[64px]' : 'w-[56px] sm:w-[92px] md:w-[116px] lg:w-[136px]'}` : compact ? 'h-[36px] w-[64px]' : 'h-[40px] w-[64px] sm:h-[52px] sm:w-[92px] md:h-[62px] md:w-[116px] lg:h-[72px] lg:w-[136px]';
  const timerPill = timerSlot ? <div className={`grid shrink-0 ${timerSize}`}>{timerSlot}</div> : timeRemaining === null ? null : (
    <div
      className={`${timerPillClass} ${timerSize}`}
      style={{ ...poppins, fontSize: counterContent ? 'clamp(24px, 2.4vw, 32px)' : compact ? '14px' : 'clamp(14px, 2.2vw, 26px)' }}
      data-question-timer={timerUrgent ? 'urgent' : 'running'}
    >
      {timerLabel}
    </div>
  );

  return (
    <div className="mt-1.5 px-3 sm:px-4" data-question-panel="true">
      {partyMatchHeader ? (
        <>
          <div className="flex min-h-10 items-center gap-2 sm:min-h-[52px] sm:gap-2.5 lg:hidden">
            <MatchHudIconButton
              onClick={partyMatchHeader.onToggleMute}
              className="shrink-0"
              aria-label={
                partyMatchHeader.muted ? t('possession.unmuteAudio') : t('possession.muteAudio')
              }
              aria-pressed={partyMatchHeader.muted}
              title={partyMatchHeader.muted ? t('common.unmute') : t('common.mute')}
            >
              {partyMatchHeader.muted ? (
                <VolumeX className="size-4 sm:size-5" />
              ) : (
                <Volume2 className="size-4 sm:size-5" />
              )}
            </MatchHudIconButton>

            <div className="flex min-w-0 flex-1 items-stretch justify-start gap-2 sm:gap-2.5">
              {questionPill}
              {timerPill}
            </div>

            <MatchHudIconButton
              onClick={partyMatchHeader.onQuit}
              className="shrink-0"
              data-testid="party-match-quit"
              title={t('partyResults.leaveMatch')}
              aria-label={t('partyResults.leaveMatch')}
            >
              <X className="size-4 sm:size-5" />
            </MatchHudIconButton>
          </div>

          <div className="hidden items-stretch gap-2.5 lg:flex">
            <div
              className={`${questionPillClass} min-h-[40px] py-1 text-center [overflow-wrap:anywhere] min-w-0 flex-1 px-5 sm:min-h-[52px] md:min-h-[62px] lg:min-h-[72px]`}
              style={{ ...poppins, lineHeight: 1.4, fontSize: 'clamp(14px, 2.2vw, 26px)' }}
            >
              {questionCounterLabel}
            </div>
            {timerPill}
          </div>
        </>
      ) : (
        <div className="flex items-stretch gap-2.5">
          {questionPill}
          {timerPill}
        </div>
      )}

      {/* Question card — popLayout pops exiting question out of flow to prevent height doubling */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`question-${question.id}`}
          layout
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className={compact ? 'relative mt-2' : 'relative mt-3'}
        >
          {hasQuestionImage && (
            <QuestionImageCard image={question.image!} compact={compact} />
          )}
          {/* Compact when an image is shown: the photo band already eats a lot
              of vertical space, so the prompt box tightens (smaller min-height,
              padding, font) to keep the options grid above the fold. */}
          <div
            className={
              compact
                ? 'flex items-center rounded-xl bg-surface-page px-4 py-2.5 text-white'
                : hasQuestionImage
                ? 'flex items-center rounded-xl bg-surface-page px-5 py-3.5 text-white sm:px-6 sm:py-4 md:px-8 md:py-5'
                : 'flex items-center rounded-xl bg-surface-page px-5 py-5 text-white sm:px-6 sm:py-6 md:px-8 md:py-7'
            }
            style={{
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 700,
              fontSize: compact ? '14px' : hasQuestionImage
                ? 'clamp(14px, 1.6vw, 21px)'
                : 'clamp(15px, 1.9vw, 26px)',
              minHeight: compact ? 60 : hasQuestionImage
                ? 'clamp(72px, 9vw, 112px)'
                : 'clamp(108px, 15vw, 176px)',
            }}
          >
            <p className="min-w-0 leading-snug [overflow-wrap:anywhere]">{footballText(question.prompt)}</p>
          </div>
          {questionFoot}

          {/* +points floating splash — player on left, opponent on right.
              The data-splash-anchor attribute lets `usePossessionBarBattleFlights`
              measure these exact screen positions so a `+N` flight ghost can
              launch from here onto the pitch.
              The min-size is critical: when `ArenaScoreSplash` is hidden
              (e.g. before the player has answered) the wrapper would collapse
              to 0×0 and `findVisibleRect` would reject it — silently breaking
              the flight in production matches. A 1×1 anchor keeps the flight
              launch position findable without affecting layout. */}
          <div
            data-splash-anchor="player"
            className="pointer-events-none absolute left-[-12px] top-1/2 z-10 -translate-y-1/2"
            style={{ minWidth: 1, minHeight: 1 }}
          >
            <ArenaScoreSplash
              show={showPlayerSplash}
              points={playerSplashPoints}
              variant={playerSplashVariant}
              side="left"
              onComplete={onPlayerSplashComplete}
            />
          </div>
          <div
            data-splash-anchor="opponent"
            className="pointer-events-none absolute right-[-12px] top-1/2 z-10 -translate-y-1/2"
            style={{ minWidth: 1, minHeight: 1 }}
          >
            <ArenaScoreSplash
              show={showOpponentSplash}
              points={opponentSplashPoints}
              variant={opponentSplashVariant}
              side="right"
              onComplete={onOpponentSplashComplete}
            />
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Answer cards — 2x2 grid. Cards are visible during the read phase
          (yellow-bordered empty slots) so the layout is stable; only the
          answer text inside fades in when showOptions flips true. */}
      <div
        ref={optionsRef}
        data-mcq-options-grid="true"
        className={`${compact ? 'mt-2 gap-2' : 'mt-2.5 gap-2.5'} ${
          stackedAnswers ? 'flex flex-col' : 'grid grid-cols-2 items-stretch'
        } ${showOptions ? 'pointer-events-auto' : 'pointer-events-none'} scroll-mb-[calc(env(safe-area-inset-bottom)+var(--party-dock-height,1.5rem))]`}
        aria-hidden={!showOptions}
      >
        {question.options.map((opt, i) => {
          const buttonState = getButtonState(
            i,
            selectedAnswer,
            answerStates,
            correctIndex,
            showOptions,
            phase === 'reveal',
          );
          const isWinningAnswer = buttonState === 'selected-correct' || buttonState === 'reveal-correct';
          const isWrongPick = buttonState === 'selected-wrong';
          const isGuidedTarget = guidedAnswerIndex === i;
          const isGuidedBlocked = guidedAnswerIndex !== null && !isGuidedTarget;

          const isPlayerPicked = selectedAnswer === i;
          const opponentPickedThis = !partyPicks && opponentAnswer === i;
          const opponentPickCorrect = opponentAnswer !== null && correctIndex !== undefined
            ? opponentAnswer === correctIndex
            : null;
          // Party-mode chips: every other player who picked this option.
          // After reveal we tint based on isCorrect; before reveal stays neutral.
          const partyPicksForThis = partyPicks
            ? partyPicks.filter((pick) => pick.selectedIndex === i)
            : [];

          const button = (
            <motion.button
              key={`${question.id}-${i}`}
              type="button"
              data-mcq-option-index={i}
              data-guided-answer={isGuidedTarget ? 'true' : undefined}
              disabled={!showOptions || !isPlaying || isGuidedBlocked || answersOpen === false}
              onPointerDown={(event) => {
                if (!tapsJudged || !event.isPrimary || event.button !== 0 || !showOptions || !isPlaying || !answersOpen) return;
                pressed.current = { pointerId: event.pointerId, option: opt, questionId: question.id, x: event.clientX, y: event.clientY };
              }}
              onClick={() => {
                if (!showOptions || !isPlaying || isGuidedBlocked) return;
                onAnswer(i);
              }}
              initial={false}
              animate={{
                opacity: isGuidedBlocked && isPlaying ? 0.38 : answersOpen === false && !showOptions ? 0.45 : 1,
                scale: isGuidedTarget && isPlaying ? [1, 1.018, 1] : 1,
              }}
              transition={{
                ...(isGuidedTarget && isPlaying
                  ? { duration: 1.25, repeat: Infinity, ease: 'easeInOut' as const }
                  : { type: 'spring' as const, stiffness: 320, damping: 24, mass: 0.75 }),
              }}
              className={`relative flex items-center justify-center overflow-hidden rounded-xl transition-shadow duration-150 ${
                compact
                  ? stackedAnswers ? 'min-h-[42px]' : 'min-h-[56px]'
                  : stackedAnswers
                  ? 'min-h-[64px]'
                  : hasQuestionImage
                    ? 'min-h-[62px] sm:min-h-[72px] md:min-h-[82px] lg:min-h-[92px]'
                    : 'min-h-[68px] sm:min-h-[86px] md:min-h-[100px] lg:min-h-[120px]'
              }`}
              style={{
                ...poppins,
                color: isWrongPick ? '#FF6660' : '#FFFFFF',
                backgroundColor: isWinningAnswer ? '#4BC81E' : 'transparent',
                border: isWinningAnswer
                  ? 'none'
                  : isWrongPick
                    ? '2px solid #FF6660'
                    : '2px solid var(--color-action)',
                boxShadow: isWinningAnswer
                  ? '0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)'
                  : isWrongPick
                    ? '0 1.76px 6.334px 1.32px rgba(251,49,1,0.25)'
                    : isGuidedTarget && isPlaying
                      ? '0 0 14px 3px rgba(255,229,0,0.48)'
                      : '0 0 6.334px 1.32px rgba(255,229,0,0.25)',
                cursor: !showOptions || !isPlaying || isGuidedBlocked || answersOpen === false ? 'default' : 'pointer',
              }}
            >
              {/* Player's pick notch (left) */}
              {isPlayerPicked && (
                <motion.div
                  initial={{ x: -14, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  className="absolute left-0 top-1/2 z-10 h-12 w-[6px] -translate-y-1/2 rounded-r-md"
                  style={{ backgroundColor: '#FFFFFF' }}
                />
              )}
              {/* Opponent's pick notch (right) — 1v1 modes only */}
              {opponentPickedThis && opponentPickCorrect !== null && (
                <motion.div
                  initial={{ x: 14, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  className="absolute right-0 top-1/2 z-10 flex h-12 w-[10px] -translate-y-1/2 items-center justify-end rounded-l-md bg-white pr-[2px]"
                  aria-label={t('possession.opponentSelected')}
                >
                  <span
                    className="h-9 w-[4px] rounded-l-sm"
                    style={{ backgroundColor: opponentPickCorrect ? '#4BC81E' : '#FF6660' }}
                  />
                </motion.div>
              )}

              {/* Party-quiz: pick chips for each other player who selected
                  this option. Split max 3 on the right edge and max 2 on the
                  left edge to keep the card from stacking too tall. The green
                  chip (rank-1 / "you") gets a white pill wrapper for emphasis;
                  the rest render as a flat colored bar. */}
              {partyPicksForThis.length > 0 && (
                <>
                  <div className="pointer-events-none absolute right-0 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1">
                    {partyPicksForThis.slice(0, 3).map((pick) => renderPartyPickChip(pick, 'right', t))}
                  </div>
                  {partyPicksForThis.length > 3 && (
                    <div className="pointer-events-none absolute left-0 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1">
                      {partyPicksForThis.slice(3, 5).map((pick) => renderPartyPickChip(pick, 'left', t))}
                    </div>
                  )}
                </>
              )}

              <motion.span
                className={`relative z-[1] flex min-w-0 w-full items-center justify-center ${
                  compact
                    ? 'px-3 py-1.5'
                    : stackedAnswers
                    ? 'px-5 py-4'
                    : 'px-3.5 py-2.5 sm:px-4 sm:py-3'
                }`}
                initial={false}
                animate={{ opacity: showOptions ? 1 : 0, y: showOptions ? 0 : 6 }}
                transition={{ duration: 0.25, delay: showOptions ? i * 0.08 : 0, ease: 'easeOut' }}
              >
                {/* Uniform fixed font for every option (no per-answer
                    auto-fit) — short and long answers render at the same size;
                    long ones simply wrap. Replaces the adaptive measurer that
                    made answers different sizes / too big. */}
                <span
                  className="block w-full text-center leading-tight [overflow-wrap:anywhere]"
                  style={{
                    fontSize: compact ? '14px' : hasQuestionImage
                      ? 'clamp(13px, 3.4vw, 18px)'
                      : 'clamp(14px, 3.8vw, 20px)',
                  }}
                >
                  {footballText(opt)}
                </span>
              </motion.span>
            </motion.button>
          );
          if (!optionMark) return button;
          // The marks sit on the answer's corners, half outside it: they never cover its text.
          return (
            <div key={`${question.id}-${i}`} className="relative grid min-w-0">
              {button}
              {optionMark(i)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
