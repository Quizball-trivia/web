'use client';

/**
 * The zone match's in-play screen, assembled from the live ranked match's pieces: PossessionMatchViewport (the HUD —
 * the pitch is left out until it gets zone-match visuals), PossessionQuestionPanel and PossessionFeed — with the card
 * UI around the question. Who attacks reads off the 3D scene; the round and category head the question sheet.
 */

import type { Flair } from '@/features/flair/api';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/contexts/LocaleContext';
import { formatValue } from '@/features/aproximado/aproximado.copy';
import { getI18nText } from '@/lib/utils/i18n';
import type { AnswerState, AnswerStateArray } from '@/lib/types/game.types';
import type { AvatarCustomization } from '@/types/game';
import { PossessionMatchViewport, type PossessionViewportModel } from '@/features/possession/components/PossessionMatchViewport';
import { PossessionQuestionPanel } from '@/components/game/PossessionQuestionPanel';
import { MatchHudIconButton } from '@/features/possession/components/MatchHudPrimitives';
import type { ShotMode } from '@/features/possession/components/pitch/pitch.types';
import { NumericPad } from '@/features/numeric-question/NumericPad';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { MATCH_ROUNDS, pitchColumn, type BattleOutcome, type Possession } from './zoneMatch.rules';
import { outcomeReason, stealStep, type OutcomeReason } from './zoneMatch.reason';
import { CARD_BY_ID, FLOODLIGHT_MS, type CardId, type CardPhase, type OutcomeNote } from './zoneMatch.cards';
import {
  GLOVES_SAVE_NOTE,
  ATTACKS_EACH,
  CATEGORY_SHOWN_MS,
  OVERLAY_IN_MS,
  activeCards,
  attackNumber,
  attacksLeft,
  LATE_ANSWER_MS,
  MCQ_READ_MS,
  roundOpening,
  sabotageOn,
  hasSkipped,
  skippable,
  type Category,
  type CardEvent,
  type MatchState,
  type ShootoutState,
  type Mcq,
  type NumericDuel,
  unusedCategories,
} from './zoneMatch.machine';
import { useSideways } from '@/hooks/useSideways';
import { phoneCardMax } from './emotePlace';
import { CardClash, useDesktop } from './ZoneMatchCards';
import { useWebGL } from './zoneMatch3d.webgl';
import { drawEveryFrame } from './zoneMatch.motion';
import { FLAT_PITCH_SHARE, ZoneMatchFlatPitch } from './ZoneMatchFlatPitch';
import { AttackCounter, HudLoadouts, LiveCardChips, PlaystyleChoices } from './ZoneMatchHandUI';
import { CARD_TYPE_THEME, CardFace, CardGlyph } from './ZoneMatchCardFace';
import { ZoneMatch3D } from './ZoneMatch3D';
import { hudSeatAvatars } from './ZoneMatchSeatBadge';
import { CategoryBanner, CategoryTile } from './ZoneMatchCategories';
import { SkyShot, skyWinnerAt } from './ZoneMatchSkyShot';
import { FogWipe } from './ZoneMatchFogWipe';
import { SHOOTOUT_KICKS_EACH } from './zoneMatch.shootout';
import { answerResult, HIDDEN_ANSWER, type AnswerResult } from './zoneMatch.view';
import { answerSeconds } from './zoneMatch.points';
import { RivalResultPop } from './RivalResultPop';
import { canAnswer, revealedPicks } from './zoneMatch.answer';
import { cardEventLine, fill, type ZoneMatchCopy } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import { useZoneTime, ZoneNow } from './zoneMatch.clock';
import { useDuelLife } from './useDuelLife';
import { useZoneSounds } from './useZoneSounds';
import { PickMark, ReadingBar, ReadingClock, SkipButton, StatusChip, StatusRow, type SideStatus, type SkipState, type StatusSeats } from './ZoneMatchStatus';
import { playSfx } from '@/lib/sounds/gameSounds';
import { useMatchBallImage } from './zoneMatch.ballSkin';
import type { FormResult } from './ZoneMatchFutCard';
import { useGraphicsView } from '@/lib/graphics/graphicsView';

const poppins = { fontFamily: "'Poppins', sans-serif", } as const;

/** Pitch share for each zone column — the full visible travel of PitchVisualization's ball. */
const PITCH_POSITION = [30, 50, 70] as const;
/** How long a card stays up when it fires (shorter while several are queued). */
const MOMENT_MS = 1600;
/** 50/50: the two answers grey out for this long before they are cut. */
const FIFTY_CUT_MS = 900;
const MUD_SPLASH_MS = 1200;
/** When the mud hits: [earliest, spread] in ms from the question opening. */
const MUD_FIRST_MS = [1800, 1000] as const;
const MUD_SECOND_MS = [5500, 1500] as const;
const BLUE = 'var(--color-friends)';
const RED = 'var(--color-tictactoe)';
const WHITE = '#FFFFFF';
const GOAL_YELLOW = 'var(--color-action)';
const GOAL_INK = '#0E1E27';
const HELD_BG = 'rgba(40,52,64,0.92)';
const BOTH_WRONG_BG = '#0E1E27';
/** The question sheet and the result panel over the 3D view: dark, see-through, blurred behind. */
const SHEET_BG = 'rgba(9,18,27,0.8)';
/** The HUD's soft fade into the scene. */
const HUD_FADE = 'linear-gradient(to bottom, rgba(5,11,18,0.88) 0%, rgba(5,11,18,0.6) 70%, rgba(5,11,18,0) 100%)';
/** Space between the HUD and the result title. */
const RESULT_TITLE_GAP = 6;
/** The floating step card over the 3D view: dark, a little see-through, blurred behind the card only. */
export const STEP_CARD_BG = 'rgba(10,19,28,0.86)';
/** Desktop: the space kept between the card's edge and each player. */
export const SPLIT_GAP = 24;
/** Phone: the band above the card kept for the players (the card's contents shrink rather than cover them). */
export const PHONE_PLAYER_BAND = 150;
/** A phone held sideways: the step's card on the right, the players in what is left of it. */
export const SIDEWAYS_CARD = 'ml-auto mr-0 max-w-[min(430px,52vw)]';
/** Sky shot: the share of the screen height kept above the players for the balls' flight. */
const SKY_SHARE = 0.42;
/** Between the sky shot's result box and the launch line: a ball on the line and the label under it. */
const SKY_FOOT_GAP = 48;

export interface ZoneMatchSeat {
  name: string;
  avatarCustomization: AvatarCustomization | null;
  rankPoints: number | null;
  /** The server's tier for this seat (a rated match). */
  tier?: string;
  /** The last Quiz Match results, oldest first (as the card draws them). */
  form?: FormResult[];
  clubId?: string | null;
  /** Season 3: frame + stamp, earned title, pin 1 (undefined: this surface has none). */
  flair?: Flair | null;
  /** The account to offer "Add friend" for at full time (seatFriendId). */
  friendId?: string | null;
}


export function ZoneMatchStage({
  state,
  now,
  player,
  opponent,
  muted,
  onToggleMute,
  onQuit,
  onAnswer,
  onGuess,
  onChooseCard,
  onLiveCard,
  onReaction,
  onHomeCategory,
  onPickCategory,
  opponentAnswered = false,
  opponentResult = null,
  opponentGuessed = false,
  opponentTyping = false,
  opponentTouch = null,
  onTouchCategory,
  onTyping,
  onSkip,
  notice = null,
}: {
  state: MatchState;
  /** The clock to count down against; omitted, the room's (ZoneClockContext), read only by the parts that count. */
  now?: number;
  player: ZoneMatchSeat;
  opponent: ZoneMatchSeat;
  muted: boolean;
  onToggleMute: () => void;
  onQuit: () => void;
  onAnswer: (index: number, questionId: string) => void;
  onGuess: (value: number) => void;
  onChooseCard: (card: CardId | null) => void;
  onLiveCard: (card: CardId) => void;
  onReaction: (card: CardId) => void;
  onHomeCategory: (categoryId: string) => void;
  /** Your attack: the category you pick for it. */
  onPickCategory: (categoryId: string) => void;
  /** Online: the other side has answered the open question (their answer itself stays hidden). */
  opponentAnswered?: boolean;
  /** How that answer went, before the reveal (never which option). */
  opponentResult?: AnswerResult | null;
  /** Online: the other side has locked their guess in the number question (the guess itself stays hidden). */
  opponentGuessed?: boolean;
  /** They have begun to type their number. */
  opponentTyping?: boolean;
  /** Their attack: the category under their finger. */
  opponentTouch?: string | null;
  /** Your attack: the category under your finger (null: none), for the other player to see. */
  onTouchCategory?: (categoryId: string | null) => void;
  /** You have begun to type your number. */
  onTyping?: () => void;
  /** Seen enough of what is being shown (given only where the match can move on early). */
  onSkip?: () => void;
  /** Connection and inactivity notices, right under the HUD whatever its height. */
  notice?: ReactNode;
}) {
  const { locale } = useLocale();
  const { c } = useZoneCopy();
  // One continuous match: the player's goal is always on the left.
  const mirrored = false;
  const outcome = state.battleStep === 'outcome' ? state.outcome : null;
  const goal = outcome?.kind === 'goal' ? outcome : null;
  const glovesSave = outcome !== null && state.outcomeNote === GLOVES_SAVE_NOTE;

  // A goal (or a Gloves save) replays from where the shot was taken; otherwise the ball shows where it is now.
  const shotFrom = (goal || glovesSave) && state.outcomeFrom ? state.outcomeFrom : null;
  const shownPossession = shotFrom ?? state.possession;


  // Stable between clock ticks, so the pitch never restarts the shot mid-flight.
  // Whoever scored took the shot: a stolen goal is the defender's.
  const shotAttacker = goal ? goal.scorer : shotFrom?.attacker ?? null;
  const shotResult = goal ? 'goal' : glovesSave ? 'saved' : null;
  const shotMode: ShotMode | undefined = useMemo(
    () => (shotAttacker && shotResult
      ? { result: shotResult, ballOriginX: 250, isPlayerAttacker: shotAttacker === 'player', shotId: state.duelNo }
      : undefined),
    [shotAttacker, shotResult, state.duelNo],
  );
  const attackerIsMe = shotAttacker === 'player';

  // One clock at a time: every step with a countdown shows its own, beside what it is for.
  const clockRunning = state.battleStep === 'cards';
  const seats: StatusSeats = useMemo(() => ({ player, opponent }), [player, opponent]);
  const skip: SkipState | null = onSkip && skippable(state) ? { you: hasSkipped(state, 'player'), them: hasSkipped(state, 'opponent'), onSkip } : null;
  const { onCue } = useZoneSounds(state, { now, opponentAnswered, opponentGuessed, opponentTouch });
  const { moods, said } = useDuelLife(state, { now, opponentAnswered, opponentResult, opponentGuessed });
  const mcqOpen = state.battleStep === 'mcq' && state.mcq !== null;

  const hudModel = useCallback(
    (timeLeft: number | null): PossessionViewportModel => ({
      showMainUI: true,
      hud: {
        kind: 'possession',
        props: {
          playerGoals: state.score.player,
          opponentGoals: state.score.opponent,
          playerName: player.name,
          opponentName: opponent.name,
          playerAvatarUrl: '',
          opponentAvatarUrl: '',
          playerAvatarCustomization: player.avatarCustomization,
          opponentAvatarCustomization: opponent.avatarCustomization,
          playerRankPoints: player.rankPoints,
          opponentRankPoints: opponent.rankPoints,
          renderAvatar: hudSeatAvatars({ player, opponent }),
          // Under each score: the attacks that side has left.
          renderPoints: (side) => <AttackCounter state={state} side={side} name={side === 'player' ? player.name : opponent.name} />,
          centerLabel: roundLabel(state, c),
          timeRemaining: clockRunning ? timeLeft : null,
          hideIdleTimer: true,
          half: 1,
          questionInHalf: Math.min(state.round + 1, MATCH_ROUNDS),
          zone: shownPossession.zone,
          zoneColor: '',
          onQuit,
        },
      },
      pitchProps: {
        playerPosition: PITCH_POSITION[pitchColumn(shownPossession)],
        playerAvatarUrl: '',
        opponentAvatarUrl: '',
        playerAvatarCustomization: player.avatarCustomization,
        opponentAvatarCustomization: opponent.avatarCustomization,
        playerName: player.name,
        opponentName: opponent.name,
        shotMode,
        targetGoal: shotFrom ? (attackerIsMe !== mirrored ? 'right' : 'left') : undefined,
        mirrored,
        centerPossessionTrack: true,
        zoneTrack: { column: pitchColumn(shownPossession), attacker: shownPossession.attacker },
        simpleShotAnimation: true,
        opponentThinking: mcqOpen && state.mcq?.answers.opponent === null && !opponentAnswered,
      },
      // No pitch for now, so no pitch-side celebration: the result card shows the goal.
      showPitch: false,
      goalCelebration: null,
      penaltySplash: null,
      muted,
      // The zones are drawn on the pitch itself (zoneTrack), so no meter beside it.
      renderMeter: () => null,
    }),
    [
      state, shownPossession, player, opponent, clockRunning,
      onQuit, shotMode, shotFrom, attackerIsMe, mirrored, mcqOpen, opponentAnswered, muted, c,
    ],
  );

  const handPhase: CardPhase | null =
    state.battleStep === 'cards' && state.choice.player === undefined
      ? 'blind'
      : state.battleStep === 'reveal'
        ? 'reaction'
        : state.battleStep === 'mcq' && state.mcq?.answers.player === null
          ? 'live'
          : null;
  const playCard = useCallback(
    (card: CardId) => (handPhase === 'blind' ? onChooseCard(card) : handPhase === 'reaction' ? onReaction(card) : onLiveCard(card)),
    [handPhase, onChooseCard, onReaction, onLiveCard],
  );
  // The card moment on screen, so the 3D duel plays the card's effect in step with the pop-up.
  const [moment, setMoment] = useState<CardEvent | null>(null);

  const panelKey = `${state.duelNo}-${
    // The picked category is shown in the pick's own panel (its tile flies out of the row).
    state.battleStep === 'reveal' ? 'cards' : state.battleStep === 'mcqReveal' ? 'mcq' : state.battleStep === 'categoryShown' ? 'category' : state.battleStep
  }`;
  const numericDark = useZoneTime((t) => numericLightsOut(state, t), now);

  // Full-screen 3D underneath; each step (category, cards, question, tiebreak) opens as an overlay over it with the hand
  // at its foot, and goes once the answers have been shown, so the result plays out on the clear scene with its title.
  const showResult = state.battleStep === 'outcome' && state.outcome !== null;
  // The tiebreak's reveal is the sky shot: the card steps aside and the balls fly up over the scene.
  const skyShot = state.battleStep === 'numericReveal' && state.numeric?.result ? state.numeric : null;
  const overlayOpen = state.battleStep !== 'outcome' && state.battleStep !== 'numericReveal';
  // One overlay per opening (a new duel or round starts after every result): when the next step comes before the last
  // overlay has finished fading out (Next pressed quickly with timers off), the new one mounts fresh over it.
  const overlayKey = `overlay-${state.round}-${state.duelInRound}`;
  // Desktop (and tablet landscape): the card floats between the players, one each side. Phone: the players stand in the
  // band under the HUD and the card floats below them, over the hand.
  const desktop = useDesktop();
  const sideways = useSideways();
  const flat = useWebGL() === false;
  useGraphicsView('zone_match');
  const pitch = useMemo(() => hudModel(null).pitchProps, [hudModel]);
  const [hudRef, hudHeight] = useBoxHeight<HTMLDivElement>();
  // A notice moves only the result title down: the question card must not jump under a finger.
  const [noticeRef, noticeHeight] = useBoxHeight<HTMLDivElement>();
  const [titleRef, titleHeight] = useBoxHeight<HTMLDivElement>();
  const [resultRef, resultHeight, resultWidth] = useBoxSize<HTMLDivElement>();
  const [verdictRef, verdictHeight] = useBoxHeight<HTMLDivElement>();
  const [areaRef, areaHeight, areaWidth] = useBoxSize<HTMLDivElement>();
  const [cardRef, cardHeight, cardWidth] = useBoxSize<HTMLDivElement>();
  // The camera, from the real card: desktop keeps the players either side of it; phone frames them above it; at the
  // result, between the title and the bottom panel.
  const insets = useMemo(
    () =>
      skyShot
        ? // The players just above the result box, as big as without it, the sky above them.
          { top: hudHeight + Math.max(0, Math.round(window.innerHeight * SKY_SHARE) - verdictHeight), bottom: verdictHeight, left: 0, right: 0 }
        : showResult || !overlayOpen
        ? { top: hudHeight + (showResult ? titleHeight + RESULT_TITLE_GAP : 0), bottom: showResult && !sideways ? resultHeight : 0, left: 0, right: showResult && sideways ? resultWidth + 8 : 0 }
        : sideways
          ? { top: hudHeight, bottom: 0, left: 0, right: cardWidth ? cardWidth + 16 : 0, both: true }
        : desktop
          ? { top: hudHeight, bottom: 0, left: 0, right: 0, split: cardWidth ? cardWidth / 2 + SPLIT_GAP : 0 }
          : { top: hudHeight, bottom: cardHeight ? cardHeight + 16 : 0, left: 0, right: 0, both: true },
    [skyShot, verdictHeight, showResult, overlayOpen, hudHeight, titleHeight, resultHeight, resultWidth, desktop, sideways, cardWidth, cardHeight],
  );
  // The card's contents shrink to fit: on desktop the space between the HUD and the hand; on a phone that less the band,
  // and never up to the emote button.
  const cardMax = Math.max(0, desktop || sideways ? areaHeight - 16 : Math.min(areaHeight - 16 - PHONE_PLAYER_BAND, phoneCardMax(areaWidth, 10)));

  const clearStep = state.battleStep === 'cards' || state.battleStep === 'reveal';
  const overlayStyle: CSSProperties & { '--party-dock-height': string } = {
    // Beside the 2D pitch, not over it.
    ...(flat && desktop ? { paddingLeft: FLAT_PITCH_SHARE } : {}),
    // PossessionQuestionPanel scrolls its answers into view inside the card: the hand is below it, not over it.
    '--party-dock-height': '0.75rem',
  };

  return (
    <div className="relative h-dvh overflow-hidden bg-surface-page text-white">
      {/* The duel, full screen behind everything (the 2D ball strip without WebGL). */}
      <div className="fixed inset-0 z-0">
        <ZoneMatch3D
          state={state}
          player={player}
          opponent={opponent}
          insets={insets}
          moment={moment}
          moods={moods}
          said={said}
          onCue={onCue}
          fallback={<ZoneMatchFlatPitch pitch={pitch} top={hudHeight} bottom={insets.bottom} beside={desktop || sideways} />}
        />
      </div>

      <MatchHudIconButton onClick={onToggleMute} aria-label={muted ? c.stage.unmute : c.stage.mute} className="fixed left-3 top-3 z-[70] sm:left-4 sm:top-4">
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </MatchHudIconButton>

      {/* Top: the slim HUD and any effects in play, over a soft gradient. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[45]" style={{ background: HUD_FADE }}>
        <div ref={hudRef} data-score-header className="pointer-events-auto mx-auto flex w-full max-w-3xl flex-col pb-1.5">
          <StageHud model={hudModel} state={state} now={now} running={clockRunning} />
          {/* Each side's playstyles, under its score (the hand lives in the step card now). */}
          <HudLoadouts state={state} opponentName={opponent.name} phase={handPhase} onPlay={playCard} />
          <div className="px-3 sm:px-4">
            <StandingEffects state={state} opponentName={opponent.name} />
          </div>
        </div>
        <div ref={noticeRef}>{notice}</div>
      </div>

      {/* The step overlay: over the 3D view, under the HUD; it fades in for each step, cross-fades between the steps
          of a duel, and fades out for the result. The first clock of the step it opens on starts once it is in
          (OVERLAY_IN_MS in the engine). */}
      <AnimatePresence>
        {overlayOpen && (
          <motion.div
            key={overlayKey}
            className="pointer-events-none fixed inset-0 z-40 flex flex-col"
            style={overlayStyle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: OVERLAY_IN_MS / 1000, ease: 'easeOut' }}
            data-zm-sheet={state.battleStep}
          >
            <div className="shrink-0" style={{ height: hudHeight }} aria-hidden />
            <div ref={areaRef} className={cn('flex min-h-0 flex-1 flex-col py-2', sideways ? 'px-2' : 'px-4', desktop || sideways ? 'justify-center' : 'justify-end')}>
              <motion.div
                ref={cardRef}
                className={cn(
                  'pointer-events-auto max-h-full w-full overflow-y-auto overscroll-contain rounded-xl',
                  // The playstyle pick floats on the pitch (see-through); the other steps sit on a card.
                  clearStep ? '' : 'border border-line backdrop-blur-md',
                  // Desktop: narrower on narrow screens, so the players beside it keep room (the camera fits the rest).
                  sideways ? SIDEWAYS_CARD : desktop ? 'mx-auto max-w-[min(600px,calc(100vw-480px))]' : 'mx-auto max-w-[600px]',
                )}
                style={{ background: clearStep ? 'transparent' : STEP_CARD_BG }}
                initial={{ y: 24, scale: 0.97 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: 12, scale: 0.98 }}
                transition={{ duration: OVERLAY_IN_MS / 1000, ease: [0.22, 1, 0.36, 1] }}
                data-zm-step-card
              >
              {/* FitHeight shrinks the step when the space is too short for it (never covering the players). */}
              <FitHeight max={cardMax}>
                <div className="flex flex-col gap-2 px-4 py-2">
                  {/* The last result (through the card window) and the cards working on this question. */}
                  <OutcomeFeed outcome={state.lastOutcome} note={state.lastOutcomeNote} show={state.battleStep === 'cards' || state.battleStep === 'reveal'} opponentName={opponent.name} />
                  <CardsInPlay state={state} now={now} opponentName={opponent.name} />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={panelKey}
                      initial={{ opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      // Quick: the panels take turns, and a question's reading time already runs.
                      exit={{ opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.08 } }}
                      transition={{ duration: 0.12, ease: 'easeOut' }}
                      onUpdate={drawEveryFrame}
                    >
                      {roundOpening(state) && <CategoryPick state={state} now={now} opponentName={opponent.name} onPick={onPickCategory} touched={opponentTouch} onTouch={onTouchCategory} />}
                      {(state.battleStep === 'cards' || state.battleStep === 'reveal') && (
                        <CardClash
                          state={state}
                          now={now}
                          opponentName={opponent.name}
                          onNoCard={() => onChooseCard(null)}
                          onReaction={onReaction}
                          onHomeCategory={onHomeCategory}
                        >
                          {handPhase === 'blind' && <PlaystyleChoices state={state} onChoose={onChooseCard} />}
                        </CardClash>
                      )}
                      {(state.battleStep === 'mcq' || state.battleStep === 'mcqReveal') && state.mcq && (
                        <ZoneNow now={now}>
                          {(t) => (
                            <McqPanel
                              state={state}
                              mcq={state.mcq!}
                              now={t}
                              revealed={state.battleStep === 'mcqReveal'}
                              timeLeft={state.battleStep === 'mcq' ? stepSecondsLeft(state, t) : null}
                              onAnswer={onAnswer}
                              opponentName={opponent.name}
                              opponentAnswered={opponentAnswered}
                              opponentResult={opponentResult}
                              seats={seats}
                              skip={skip}
                            />
                          )}
                        </ZoneNow>
                      )}
                      {handPhase === 'live' && <LiveCardChips state={state} onPlay={onLiveCard} />}
                      {state.battleStep === 'numeric' && state.numeric && (
                        <NumericPanel numeric={state.numeric} now={now} dark={numericDark} seats={seats} opponentTyping={opponentTyping} opponentGuessed={opponentGuessed} onTyping={onTyping} onGuess={onGuess} />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </FitHeight>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <RivalResultPop result={opponentResult} questionKey={state.mcq?.key ?? null} />

      {skyShot?.result && (
        <SkyShot
          key={`sky-${state.duelNo}-${skyShot.key}`}
          result={skyShot.result}
          precision={skyShot.question.precision}
          unit={getI18nText(skyShot.question.unit, locale)}
          opponentName={opponent.name}
          top={hudHeight}
          foot={verdictHeight ? verdictHeight + SKY_FOOT_GAP : 0}
        />
      )}
      {skyShot?.result && (
        <NumericVerdict
          boxRef={verdictRef}
          key={`verdict-${state.duelNo}-${skyShot.key}`}
          result={skyShot.result}
          precision={skyShot.question.precision}
          unit={getI18nText(skyShot.question.unit, locale)}
          opponentName={opponent.name}
          skip={skip}
        />
      )}

      {/* The result, over the scene: the title under the HUD, why and where the ball went at the bottom. */}
      <AnimatePresence>
        {showResult && state.outcome && (
          <ResultOverlay
            key={`result-${state.duelNo}`}
            outcome={state.outcome}
            from={state.outcomeFrom ?? state.possession}
            note={state.outcomeNote}
            fired={state.cardEvents.filter((event) => event.duelNo === state.duelNo && event.phase === 'result')}
            opponentName={opponent.name}
            reason={outcomeReason(state, locale)}
            state={state}
            top={hudHeight + noticeHeight + RESULT_TITLE_GAP}
            titleRef={titleRef}
            panelRef={resultRef}
            sideways={sideways ? resultWidth + 8 : null}
            attacks={state.outcome.roundOver ? { player: attacksLeft(state, 'player'), opponent: attacksLeft(state, 'opponent') } : null}
            tiebreak={Boolean(state.numeric?.result)}
            skip={skip}
          />
        )}
      </AnimatePresence>

      <CardMoments state={state} opponentName={opponent.name} onMoment={setMoment} />
    </div>
  );
}

/** The round of the penalty on show (one kick each per round): it moves on with the next question, not mid-kick. */
export function penaltyRound({ kicks, step }: ShootoutState): number {
  const taken = step === 'kick' || step === 'done' ? kicks.length - 1 : kicks.length;
  return Math.floor(taken / 2) + 1;
}

/**
 * Seconds left on the step's clock: a question's stands at its full time until the answers show, and runs to the
 * question's own end (once both have answered the step moves on sooner: the clock must not jump down to that). Time
 * Wasting: during the question every clock shows your own (shortened) time.
 */
export function stepSecondsLeft(state: MatchState, now: number): number | null {
  const opensAt = state.battleStep === 'mcq' ? state.mcq?.startedAt : state.battleStep === 'numeric' ? state.numeric?.startedAt : undefined;
  const from = Math.max(now, opensAt ?? now);
  const question = state.battleStep === 'mcq' ? state.mcq : state.battleStep === 'numeric' ? state.numeric : null;
  const globalLeft = state.advanceAt === null ? null : Math.max(0, Math.ceil(((question?.deadline ?? state.advanceAt) - from) / 1000));
  const squeeze = state.battleStep === 'mcq' && state.mcq ? state.mcq.squeeze?.player ?? 0 : 0;
  return globalLeft === null || squeeze === 0 ? globalLeft : Math.min(globalLeft, Math.max(0, Math.ceil((state.mcq!.deadline - squeeze - now) / 1000)));
}

/** The scoreboard: the only part of the stage that re-renders as its clock counts down. */
function StageHud({ model, state, now, running }: { model: (timeLeft: number | null) => PossessionViewportModel; state: MatchState; now?: number; running: boolean }) {
  const timeLeft = useZoneTime((t) => (running ? stepSecondsLeft(state, t) : null), now);
  const shown = useMemo(() => model(timeLeft), [model, timeLeft]);
  return <PossessionMatchViewport model={shown} />;
}

/** Below this the step scrolls instead of shrinking further. */
const FIT_MIN_SCALE = 0.72;

/**
 * Shrinks its content to fit `max` px of height (never enlarges): the shared question panel's roomy sizes can run
 * taller than a short screen leaves. Scaled as a whole, so nothing reflows.
 */
export function FitHeight({ max, children }: { max: number; children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [natural, setNatural] = useState(0);
  useEffect(() => {
    const content = inner.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    // The observer reports once on observe, then whenever the content changes size.
    const observer = new ResizeObserver(() => setNatural(content.offsetHeight));
    observer.observe(content);
    return () => observer.disconnect();
  }, []);
  const scale = natural > 0 && max > 0 ? Math.max(FIT_MIN_SCALE, Math.min(1, max / natural)) : 1;
  const shrunk = scale < 0.995;
  return (
    <div style={shrunk ? { height: natural * scale } : undefined}>
      <div ref={inner} style={shrunk ? { transform: `scale(${scale})`, transformOrigin: 'top center' } : undefined}>
        {children}
      </div>
    </div>
  );
}

/** An element's border-box size (untransformed), kept up to date; 0 while it is not mounted. */
export function useBoxSize<T extends HTMLElement>(): [(element: T | null) => void, number, number] {
  const [element, setElement] = useTrackedElement<T>();
  const [size, setSize] = useState({ height: 0, width: 0 });
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      const height = Math.round(box ? box.blockSize : (entry.target as HTMLElement).offsetHeight);
      const width = Math.round(box ? box.inlineSize : (entry.target as HTMLElement).offsetWidth);
      setSize((current) => (current.height === height && current.width === width ? current : { height, width }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, element?.isConnected ? size.height : 0, element?.isConnected ? size.width : 0];
}

/** An element's border-box height (untransformed), kept up to date; 0 while it is not mounted. */
export function useBoxHeight<T extends HTMLElement>(): [(element: T | null) => void, number] {
  const [element, setElement] = useTrackedElement<T>();
  const [measured, setMeasured] = useState(0);
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
    // The observer reports once on observe, then on every change.
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      setMeasured(Math.round(box ? box.blockSize : (entry.target as HTMLElement).offsetHeight));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, element?.isConnected ? measured : 0];
}

/**
 * A ref target that survives keyed AnimatePresence swaps: while the outgoing copy fades out the incoming one has
 * already attached, so the outgoing copy's detach (null) must not clear it.
 */
function useTrackedElement<T extends HTMLElement>(): [T | null, (element: T | null) => void] {
  const [element, setElement] = useState<T | null>(null);
  const track = useCallback((next: T | null) => setElement((current) => (next ? next : current?.isConnected ? current : null)), []);
  return [element, track];
}

/** The round pill is one line tall on phones: long category names are cut to fit. */
const PILL_CATEGORY_CHARS = 16;
function shortName(name: string): string {
  return name.length > PILL_CATEGORY_CHARS ? `${name.slice(0, PILL_CATEGORY_CHARS - 1).trimEnd()}…` : name;
}

/** Over the HUD clock: which of the ten rounds this is (the last one called out). */
function roundLabel(state: MatchState, c: ZoneMatchCopy): string {
  if (state.stage === 'fulltime') return c.common.fullTime;
  const round = Math.min(state.round + 1, MATCH_ROUNDS);
  return round === MATCH_ROUNDS ? c.stage.lastRound : fill(c.stage.round, { n: round, total: MATCH_ROUNDS });
}

/** The round's first step: the attacker picks one of their categories (yours to tap; theirs to watch). */
function CategoryPick({ state, now, opponentName, onPick, touched, onTouch }: {
  state: MatchState;
  now?: number;
  opponentName: string;
  onPick: (categoryId: string) => void;
  /** Their pick: the tile under their finger. */
  touched: string | null;
  onTouch?: (categoryId: string | null) => void;
}) {
  const { c } = useZoneCopy();
  const timeLeft = useZoneTime((t) => stepSecondsLeft(state, t), now);
  const attacker = state.possession.attacker;
  const mine = attacker === 'player';
  const open = unusedCategories(state, attacker).map((c) => c.id);
  const lastAttack = attacksLeft(state, attacker) === 1;
  // The pick is in (theirs, yours or the clock's): it is shown to both before the question opens.
  const shown = state.battleStep === 'categoryShown' ? state.roundCategory : null;
  if (shown) return <CategoryShown category={shown} side={attacker} opponentName={opponentName} />;
  return (
    <div className="flex flex-col gap-2.5" data-zm-category-pick={attacker}>
      <div className="rounded-xl px-4 py-3 text-center text-white" style={{ background: mine ? BLUE : RED }}>
        <div className="text-xs text-white/70" style={poppins}>
          {fill(mine ? c.stage.yourAttackOf : c.stage.theirAttackOf, { n: attackNumber(state.round), total: ATTACKS_EACH })}
          {timeLeft !== null ? ` · ${fill(c.common.secondsShort, { s: timeLeft })}` : ''}
        </div>
        <div className="mt-0.5 text-lg leading-tight sm:text-xl" style={poppins}>
          {mine ? c.stage.chooseCategory : fill(c.stage.isChoosing, { name: opponentName })}
        </div>
        {lastAttack && (
          <div className="mx-auto mt-1 w-fit rounded-full bg-brand-yellow px-2.5 py-0.5 text-xs text-surface-page" style={poppins} data-zm-last-attack>
            {mine ? c.stage.yourLastAttack : c.stage.theirLastAttack}
          </div>
        )}
      </div>
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {state.categories[attacker].map((category, index) => {
          const used = !open.includes(category.id);
          const tile = <CategoryTile category={category} side={attacker} used={used} layoutId={used ? undefined : `zm-cat-${category.id}`} />;
          return mine && !used ? (
            <motion.button
              key={category.id}
              type="button"
              className="min-w-0"
              onClick={() => onPick(category.id)}
              onPointerEnter={() => onTouch?.(category.id)}
              onPointerDown={() => onTouch?.(category.id)}
              onPointerLeave={() => onTouch?.(null)}
              onFocus={() => onTouch?.(category.id)}
              onBlur={() => onTouch?.(null)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.95 }}
              aria-label={fill(c.stage.attackWith, { category: category.name })}
            >
              {tile}
            </motion.button>
          ) : (
            <motion.div
              key={category.id}
              className={cn('min-w-0 rounded-xl', !mine && touched === category.id && 'ring-4 ring-brand-yellow')}
              animate={mine || used ? undefined : touched === category.id ? { y: -6, scale: 1.08 } : touched ? { y: 0, scale: 0.96 } : { y: [0, -3, 0], scale: 1 }}
              transition={touched ? { duration: 0.14, ease: 'easeOut' } : { duration: 1.2, repeat: Infinity, delay: index * 0.17 }}
              data-zm-touched={!mine && touched === category.id ? category.id : undefined}
            >
              {tile}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** The category this attack is played with, shown big to both sides: its tile flies out of the row to the centre and
 *  grows, with its name above it, so nobody meets the question without knowing its category. */
function CategoryShown({ category, side, opponentName }: { category: Category; side: DuelSide; opponentName: string }) {
  const { c } = useZoneCopy();
  const mine = side === 'player';
  useEffect(() => { playSfx('draftLand'); }, [category.id]);
  return (
    <div className="flex flex-col gap-2.5" data-zm-category-shown={category.id} aria-live="polite">
      <div className="rounded-xl px-4 py-3 text-center text-white" style={{ background: mine ? BLUE : RED }}>
        <div className="text-xs text-white/70" style={poppins}>
          {mine ? c.stage.youAttackWith : fill(c.stage.theirAttackWith, { name: opponentName })}
        </div>
        <motion.div
          className="mt-0.5 text-2xl leading-tight text-brand-yellow drop-shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:text-3xl"
          style={poppins}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: [0.6, 1.12, 1] }}
          transition={{ duration: 0.45, delay: 0.15, ease: 'easeOut' }}
        >
          {category.name}
        </motion.div>
      </div>
      <div className="relative grid place-items-center overflow-hidden py-2">
        {/* Behind the card: turning rays, a flash, then a ring going out from it. */}
        <motion.span
          aria-hidden
          className="absolute aspect-square h-[260%] rounded-full"
          style={{
            background: 'repeating-conic-gradient(rgba(255,214,10,0.3) 0deg 9deg, transparent 9deg 18deg)',
            maskImage: 'radial-gradient(circle, #000 12%, transparent 58%)',
            WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 58%)',
          }}
          initial={{ opacity: 0, rotate: 0, scale: 0.5 }}
          animate={{ opacity: 1, rotate: 50, scale: 1 }}
          transition={{ opacity: { duration: 0.35, delay: 0.1 }, scale: { duration: 0.5, ease: 'easeOut' }, rotate: { duration: CATEGORY_SHOWN_MS / 1000 + 0.6, ease: 'linear' } }}
        />
        <motion.span
          aria-hidden
          className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at center, rgba(255,214,10,0.5) 0%, rgba(255,214,10,0.16) 38%, transparent 68%)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.7] }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
        <motion.span
          aria-hidden
          className="absolute aspect-square h-[70%] rounded-full border-[3px] border-brand-yellow"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.9, 0], scale: [0.5, 1.2, 2.1] }}
          transition={{ duration: 0.9, delay: 0.3, ease: 'easeOut' }}
        />
        <div className="relative w-[clamp(96px,30%,150px)]">
          <CategoryTile category={category} side={side} selected layoutId={`zm-cat-${category.id}`} />
        </div>
      </div>
    </div>
  );
}

/** Standing card effects worth keeping in view (gloves on, a Tiki-Taka run, a yellow card). */
function StandingEffects({ state, opponentName }: { state: MatchState; opponentName: string }) {
  const { c } = useZoneCopy();
  const chips: Array<{ key: string; card: CardId; label: string; side: DuelSide }> = [];
  for (const side of ['player', 'opponent'] as const) {
    const who = side === 'player' ? c.common.you : opponentName;
    if (state.gloves[side]) chips.push({ key: `g-${side}`, card: 'goalkeeper-gloves', label: fill(c.stage.glovesOn, { who }), side });
    if (state.tiki[side] > 0) chips.push({ key: `t-${side}`, card: 'tiki-taka', label: fill(c.stage.tikiRun, { who, n: state.tiki[side] }), side });
    // During a round's category pick the next duel is the one that counts.
    const duel = roundOpening(state) ? state.duelNo + 1 : state.duelNo;
    if (state.yellowThrough[side] > 0 && duel <= state.yellowThrough[side]) chips.push({ key: `y-${side}`, card: 'yellow-card', label: fill(c.stage.noCards, { who }), side });
  }
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 px-3 py-2">
      <AnimatePresence initial={false}>
        {chips.map((chip) => (
          <motion.span
            key={chip.key}
            layout
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            className={cn('flex items-center gap-1 rounded-full py-0.5 pl-0.5 pr-2 text-xs text-white', chip.side === 'player' ? 'bg-brand-blue/30' : 'bg-brand-red-soft/30')}
            style={poppins}
          >
            <MiniGlyph id={chip.card} /> {chip.label}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

function MiniGlyph({ id }: { id: CardId }) {
  const theme = CARD_TYPE_THEME[CARD_BY_ID[id].type];
  return (
    <span className="grid size-[18px] shrink-0 place-items-center rounded-full text-xs" style={{ background: theme.color, color: theme.ink }}>
      <CardGlyph id={id} />
    </span>
  );
}

/** The cards working on this question, popping in as they are played (live cards and 50/50s included). */
export function CardsInPlay({ state, now, opponentName }: { state: MatchState; now?: number; opponentName: string }) {
  const { c } = useZoneCopy();
  // Your sabotage works on their screen, which you can't see: say what it is doing to them right now.
  const openedAt = state.battleStep === 'numeric' ? state.numeric?.startedAt : state.battleStep === 'mcq' ? state.mcq?.startedAt : undefined;
  const lightsOut = useZoneTime((t) => openedAt !== undefined && t < openedAt + FLOODLIGHT_MS, now);
  const inQuestion = ['mcq', 'mcqReveal', 'numeric', 'numericReveal'].includes(state.battleStep);
  if (!inQuestion) return null;
  const active = activeCards(state);
  const inMcq = state.battleStep === 'mcq' || state.battleStep === 'mcqReveal';
  const chips = (['player', 'opponent'] as const).flatMap((side) =>
    // Reactions did their work at the reveal; the rest are still shaping this question.
    active[side].filter((id) => CARD_BY_ID[id].phase !== 'reaction').map((id) => {
      const name = c.cards[id].name;
      const sabotage = CARD_BY_ID[id].type === 'sabotage';
      const lights = id === 'floodlight-failure' && lightsOut && side === 'player';
      const text = inMcq
        ? fill(c.stage.cardDoes, { card: name, effect: lights ? c.stage.lightsOutNow : c.impact[id][side === 'player' ? 'mine' : 'theirs'] })
        : side === 'player'
          ? sabotage ? (lights ? c.stage.lightsOut : fill(c.stage.cardOnThem, { card: name })) : fill(c.stage.whoCard, { who: c.common.you, card: name })
          : sabotage ? fill(c.stage.cardOnYou, { card: name }) : fill(c.stage.whoCard, { who: opponentName, card: name });
      return { key: `${side}-${id}`, id, side, text };
    }),
  );
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      <AnimatePresence initial={false}>
        {chips.map((chip) => (
          <motion.span
            key={chip.key}
            layout
            initial={{ scale: 0.4, opacity: 0, y: -8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className={cn(
              'flex items-center gap-1.5 rounded-xl py-1 pl-1 pr-2.5 text-xs leading-tight text-white shadow-md',
              chip.side === 'player' ? 'bg-brand-blue/50' : 'bg-brand-red-soft/50',
            )}
            style={poppins}
          >
            <MiniGlyph id={chip.id} /> {chip.text}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Floodlight Failure on the player's number question: the pad is dark for its first seconds. */
export function numericLightsOut(state: MatchState, now: number): boolean {
  return state.numeric !== null && sabotageOn(state, 'player').includes('floodlight-failure') && now < state.numeric.startedAt + FLOODLIGHT_MS;
}

/**
 * The number tiebreak: who is typing and who has locked in either side of the clock, the prompt and the pad (dark under
 * Floodlight Failure). It opens on what is at stake; the pad and the clock start with the time to answer.
 */
export function NumericPanel({ numeric, now, dark, seats, opponentTyping = false, opponentGuessed = false, onTyping, onGuess }: {
  numeric: NumericDuel;
  now?: number;
  dark: boolean;
  seats: StatusSeats;
  opponentTyping?: boolean;
  opponentGuessed?: boolean;
  onTyping?: () => void;
  onGuess: (value: number) => void;
}) {
  const { locale } = useLocale();
  const { c } = useZoneCopy();
  const sideways = useSideways();
  const [typedFor, setTypedFor] = useState<number | null>(null);
  const reading = useZoneTime((t) => t < numeric.startedAt, now);
  const left = useZoneTime((t) => Math.max(0, Math.ceil((numeric.deadline - Math.max(t, numeric.startedAt)) / 1000)), now);
  const locked = numeric.guesses.player.value !== null;
  const mine: SideStatus = locked ? 'in' : typedFor === numeric.key ? 'typing' : 'thinking';
  const theirs: SideStatus = opponentGuessed || numeric.guesses.opponent.value !== null ? 'in' : opponentTyping ? 'typing' : 'thinking';
  const urgent = !reading && !locked && left <= TIMER_URGENT_S;
  return (
    <div className="relative flex flex-col gap-2" data-zm-numeric={reading ? 'reading' : 'open'}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <StatusChip seat={seats.player} side="player" status={mine} />
        <div className={cn('grid h-9 w-14 place-items-center rounded-xl text-xl font-bold tabular-nums', urgent ? 'bg-brand-red text-play-ink' : 'bg-brand-blue text-white')} style={poppins} data-question-timer={urgent ? 'urgent' : 'running'}>
          {left < 10 ? `0${left}` : left}
        </div>
        <StatusChip seat={seats.opponent} side="opponent" status={theirs} />
      </div>
      <div
        className="flex items-center justify-center rounded-xl bg-surface-page px-4 py-2.5 text-center text-white"
        style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, lineHeight: 1.3, fontSize: 'clamp(15px, 1.9vw, 22px)' }}
      >
        {getI18nText(numeric.question.prompt, locale)}
      </div>
      <div className="relative">
        <NumericPad
          key={numeric.key}
          precision={numeric.question.precision}
          unit={getI18nText(numeric.question.unit, locale)}
          locked={locked}
          disabled={dark || reading}
          compact
          low={sideways}
          onType={() => {
            if (typedFor === numeric.key) return;
            setTypedFor(numeric.key);
            onTyping?.();
          }}
          onSubmit={onGuess}
        />
        <AnimatePresence>
          {reading && (
            <motion.div
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 rounded-xl bg-surface-page/90 text-center"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              data-zm-numeric-intro
            >
              <motion.div className="text-3xl leading-tight text-brand-yellow" style={{ ...poppins, fontWeight: 700 }} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: [0.5, 1.12, 1], opacity: 1 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
                {c.live.bothRight}
              </motion.div>
              <motion.div className="px-4 text-lg leading-tight text-white" style={{ ...poppins, fontWeight: 700 }} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.25 }}>
                {c.live.closestWins}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {dark && <Blackout />}
    </div>
  );
}

function Blackout() {
  const { c } = useZoneCopy();
  return (
    <motion.div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-black text-sm text-white/70"
      style={poppins}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      💡 {c.stage.floodlight}
    </motion.div>
  );
}

/** The question's clock turns red for its last seconds. */
const TIMER_URGENT_S = 3;

/**
 * PossessionQuestionPanel fed through an adapter: the cards' option effects (50/50 removals, Muddy Pitch's reshuffle,
 * Second Ball's spent miss) become a view of the question, and taps map back to the real option index.
 */
export function McqPanel({
  state,
  mcq,
  now,
  revealed,
  timeLeft,
  onAnswer,
  opponentName: opponentNameProp,
  opponentAnswered = false,
  opponentResult = null,
  seats: seatsProp,
  skip = null,
}: {
  state: MatchState;
  mcq: Mcq;
  now: number;
  revealed: boolean;
  timeLeft: number | null;
  onAnswer: (index: number, questionId: string) => void;
  opponentName?: string;
  /** Online the other side's answer stays hidden until the reveal: only that they have answered. */
  opponentAnswered?: boolean;
  /** How that answer went, before the reveal (never which option). */
  opponentResult?: AnswerResult | null;
  /** Both players' faces, on the answers they tapped and beside where each of them is. */
  seats?: StatusSeats;
  /** At the reveal: moving on early. */
  skip?: SkipState | null;
}) {
  const { c } = useZoneCopy();
  const sideways = useSideways();
  const opponentName = opponentNameProp ?? c.common.opponent;
  const seats: StatusSeats = seatsProp ?? { player: { name: c.common.you, avatarCustomization: null }, opponent: { name: opponentName, avatarCustomization: null } };
  const sabotage = sabotageOn(state, 'player');
  const dark = !revealed && sabotage.includes('floodlight-failure') && now < mcq.startedAt + FLOODLIGHT_MS;
  // The question alone first: its answers (and the clock) come at startedAt.
  const reading = !revealed && now < mcq.startedAt;
  // Time Wasting: their clock runs out early, and answers after it are refused.
  const myDeadline = mcq.deadline - (mcq.squeeze?.player ?? 0);
  // The server takes an answer a moment past the clock, so a tap at zero still goes out.
  const closed = !revealed && now > myDeadline + LATE_ANSWER_MS;
  const round = state.shootout ? penaltyRound(state.shootout) : null;
  const shownLeft = timeLeft === null ? null : Math.min(timeLeft, Math.max(0, Math.ceil((myDeadline - now) / 1000)));
  const nowRef = useRef(now);
  useEffect(() => {
    nowRef.current = now;
  }, [now]);
  // Fog: the whole question misted over until wiped clear (ZoneMatchFogWipe).
  const fogged = !revealed && sabotage.includes('fog');
  const panelRef = useRef<HTMLDivElement>(null);
  const muddy = sabotage.includes('muddy-pitch');
  const [shuffle, setShuffle] = useState<{ key: number; order: number[]; at: number; top: number } | null>(null);
  const answeredRef = useRef(false);
  useEffect(() => {
    answeredRef.current = mcq.answers.player !== null;
  }, [mcq.answers.player]);
  useEffect(() => {
    if (!muddy || revealed) return;
    // Twice, early enough to catch someone reading: every answer changes place, so the shuffle can't go unnoticed.
    const hit = () => {
      if (answeredRef.current) return;
      // The mud lands from the first answer down: the question stays readable.
      const panel = panelRef.current;
      const first = panel?.querySelector('[data-mcq-option-index]');
      const top = panel && first ? Math.max(0, first.getBoundingClientRect().top - panel.getBoundingClientRect().top - 4) : 0;
      setShuffle((current) => ({ key: mcq.key, order: movedOrder(current?.key === mcq.key ? current.order : [0, 1, 2, 3]), at: nowRef.current, top }));
    };
    const timers = [MUD_FIRST_MS[0] + Math.random() * MUD_FIRST_MS[1], MUD_SECOND_MS[0] + Math.random() * MUD_SECOND_MS[1]].map((at) => window.setTimeout(hit, at));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [mcq.key, muddy, revealed]);

  const order = shuffle?.key === mcq.key ? shuffle.order : [0, 1, 2, 3];
  const splashing = !revealed && shuffle?.key === mcq.key && now < shuffle.at + MUD_SPLASH_MS;
  // 50/50: the two answers grey out for a beat, then go.
  const cutAt = mcq.hiddenAt.player;
  const cutting = !revealed && cutAt !== null && now < cutAt + FIFTY_CUT_MS;
  // Real option indexes in the order shown; 50/50 removals drop out (never at reveal: the answer must show).
  const visible = order.filter((i) => revealed || cutting || !mcq.hidden.player.includes(i));
  const toView = (index: number | null) => (index === null ? null : visible.indexOf(index) === -1 ? null : visible.indexOf(index));
  const { correctIndex } = mcq.question;
  // Online, the right answer arrives with the reveal; a locked answer learns before that only whether it was right.
  const answerKnown = correctIndex !== HIDDEN_ANSWER;
  const viewQuestion = useMemo(
    () => ({ ...mcq.question, options: visible.map((i) => mcq.question.options[i]), correctIndex: visible.indexOf(correctIndex) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mcq.question, visible.join(',')],
  );

  const questionCategory = [...state.categories.player, ...state.categories.opponent].find((category) => category.name === mcq.categoryName) ?? null;
  const mine = mcq.answers.player;
  const theirs = mcq.answers.opponent;
  // Your own result as soon as it is known: the server's word for your locked answer online (`mine`), the answer
  // itself where the whole state is on hand. Until it arrives the tapped answer just shows as locked.
  const ownResult: 'correct' | 'wrong' | null =
    mine === null ? null : (mcq.mine ?? (answerKnown ? (mine === correctIndex ? 'correct' : 'wrong') : null));
  // What each side tapped that the reveal must show: a Second Ball's first miss is not in `answers` (see revealedPicks).
  const picks = revealedPicks(mcq, revealed);
  const states: AnswerState[] = visible.map((real) => {
    if (revealed) return real === correctIndex ? 'correct' : real === picks.mine || real === picks.myMiss ? 'wrong' : 'disabled';
    if (mine !== null) return real === mine ? (ownResult ?? 'default') : 'disabled';
    if (real === mcq.firstMiss.player) return 'wrong';
    return 'default';
  });
  while (states.length < 4) states.push('disabled');
  const answerStates = states.slice(0, 4) as AnswerStateArray;

  // The shared panel has no look for a struck-out option, so the cut is styled here, scoped to this question.
  const cutViews = cutting ? mcq.hidden.player.map((real) => visible.indexOf(real)).filter((i) => i >= 0) : [];
  const cutScope = `cut-${mcq.key}`;
  // Who picked what, named on the answer itself: yours as soon as you lock it, theirs at the reveal. At the reveal
  // every click shows: a side with no final answer is named on its Second Ball miss, and a miss that was followed by
  // another answer keeps its own (dimmer) tag, so nothing either side tapped goes unshown.
  const myShown = picks.mine;
  const theirShown = picks.theirs;
  const myView = toView(myShown);
  const theirView = toView(theirShown);
  const myMissView = toView(picks.myMiss);
  const theirMissView = toView(picks.theirMiss);
  const resultOf = (pick: number | null) => (!revealed || !answerKnown || pick === null ? null : pick === correctIndex ? ('right' as const) : ('wrong' as const));
  const myResult = revealed && answerKnown && myShown !== null ? (myShown === correctIndex ? 'correct' : 'wrong') : ownResult;
  const optionMark = (index: number) => (
    <>
      {index === myView && <PickMark key={`you-${myShown}`} seat={seats.player} side="player" result={myResult === null ? null : myResult === 'correct' ? 'right' : 'wrong'} />}
      {index === myMissView && index !== myView && <PickMark seat={seats.player} side="player" result="wrong" faded />}
      {index === theirView && <PickMark seat={seats.opponent} side="opponent" result={resultOf(theirShown)} />}
      {index === theirMissView && index !== theirView && <PickMark seat={seats.opponent} side="opponent" result="wrong" faded />}
    </>
  );
  // Where each side is with it: theirs turns right or wrong the moment they answer; which option waits for the reveal.
  const status: Record<DuelSide, SideStatus> = {
    player: myResult === 'correct' ? 'right' : myResult === 'wrong' ? 'wrong' : mine !== null ? 'in' : revealed ? 'none' : 'thinking',
    opponent: revealed ? (resultOf(theirShown) ?? 'none') : opponentResult ? (opponentResult.right ? 'right' : 'wrong') : theirs !== null || opponentAnswered ? 'in' : 'thinking',
  };
  const took = (side: DuelSide) => {
    const ms = revealed ? (answerResult({ mcq }, side)?.ms ?? null) : side === 'opponent' ? (opponentResult?.ms ?? null) : null;
    return ms === null ? null : fill(c.common.secondsShort, { s: answerSeconds(ms) });
  };
  // The moment your result lands (a lock, or a Second Ball miss): the answer pops or shakes, with a sound and a buzz.
  const missView = mine === null && !revealed ? toView(mcq.firstMiss.player) : null;
  const feedback = !revealed && ownResult !== null && myView !== null ? { at: myView, result: ownResult } : missView !== null ? { at: missView, result: 'wrong' as const } : null;
  // The same key before and at the reveal, so the sound plays once: at the lock, or at the reveal if the lock's own
  // view never arrived (snapshots coalesced).
  const soundKey = mine !== null && myResult !== null ? `${mcq.key}-${mcq.question.id}-${mine}-${myResult}` : missView !== null ? `${mcq.key}-${mcq.question.id}-miss${mcq.firstMiss.player}-wrong` : null;
  const lastSound = useRef(soundKey);
  useEffect(() => {
    if (soundKey === null || soundKey === lastSound.current) return;
    lastSound.current = soundKey;
    // Only a result arriving now: a panel that opens on one already known (a reconnect) stays quiet.
    const wrong = soundKey.endsWith('-wrong');
    playSfx(wrong ? 'wrongAnswer' : 'correctRanked');
    try {
      navigator.vibrate?.(wrong ? [40, 50, 40] : 30);
    } catch {
      // Not every browser lets a page buzz.
    }
  }, [soundKey]);

  return (
    <div ref={panelRef} className="relative" data-fifty-cut={cutScope} data-zm-option-player={myView ?? undefined} data-zm-option-opponent={theirView ?? undefined}>
      {cutViews.length > 0 && <style>{fiftyCutStyle(cutScope, cutViews)}</style>}
      {feedback && <style>{answerFeedbackStyle(cutScope, feedback.at, feedback.result)}</style>}
      {/* A Substitution flips the question over to the new one. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mcq.question.id}
          style={{ transformPerspective: 900 }}
          initial={{ rotateX: -75, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1 }}
          exit={{ rotateX: 75, opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          <PossessionQuestionPanel
            compact={sideways}
            phase={revealed ? 'reveal' : 'playing'}
            isPenaltyPhase={false}
            isShotPhase={false}
            isLastAttackPhase={false}
            question={viewQuestion}
            qIndex={state.round}
            totalQuestions={MATCH_ROUNDS}
            counterLabel={round === null ? undefined : fill(c.stage.penaltyCounter, { n: round > SHOOTOUT_KICKS_EACH ? round : `${round}/${SHOOTOUT_KICKS_EACH}` })}
            counterContent={
              state.shootout ? undefined : (
                <CategoryBanner
                  wrap
                  category={mcq.offCategory ? null : questionCategory}
                  name={mcq.offCategory ? c.banner.general : mcq.categoryName}
                  label={mcq.extra ? c.live.oneMore : mcq.offCategory ? fill(c.banner.noneLeft, { category: shortName(mcq.categoryName) }) : state.possession.attacker === 'player' ? c.banner.yourAttack : c.banner.theirAttack}
                />
              )
            }
            counterTone={!state.shootout && state.possession.attacker === 'opponent' ? 'red' : 'blue'}
            timerSlot={reading ? <ReadingClock /> : revealed && skip ? <SkipButton small skip={skip} name={opponentName} /> : undefined}
            questionFoot={reading ? <ReadingBar key={mcq.key} leftMs={mcq.startedAt - now} totalMs={MCQ_READ_MS} /> : undefined}
            optionMark={optionMark}
            // At the reveal the time is over: the step's own clock would count up again.
            timeRemaining={revealed ? 0 : shownLeft}
            timerUrgent={!revealed && !reading && mine === null && shownLeft !== null && shownLeft <= TIMER_URGENT_S}
            showOptions={!dark && !reading}
            answersOpen={revealed || mine !== null || (!reading && !closed)}
            selectedAnswer={toView(mine)}
            answerStates={answerStates}
            opponentAnswer={revealed ? theirView : mine !== null ? toView(theirs) : null}
            onAnswer={(viewIndex) => {
              const real = visible[viewIndex];
              // One answer per question: once yours is locked (or on its way) a tap sends nothing. Only Second Ball's
              // retry on another option goes out. Tagged with this question: the outgoing one stays tappable while a
              // Substitution flips it away.
              if (real === undefined || reading || closed || revealed || !canAnswer(mcq, real)) return;
              onAnswer(real, mcq.question.id);
            }}
          />
        </motion.div>
      </AnimatePresence>
      {(mcq.squeeze?.player ?? 0) > 0 && state.played.opponent.includes('time-wasting') && mine === null && !revealed && (
        <div className="mt-2 text-center text-xs text-brand-red-soft" style={poppins} data-zm-squeeze>
          ⏳ {fill(c.stage.squeeze, { card: c.cards['time-wasting'].name, s: Math.round((mcq.squeeze?.player ?? 0) / 1000) })}
        </div>
      )}
      <AnimatePresence>{reading && mcq.extra && <OneMore key={`one-more-${mcq.key}`} />}</AnimatePresence>
      {/* Season 3 notes float over the top of the sheet: appearing or going mid-question they never move the answers. */}
      {mcq.firstMiss.player !== null && mine === null && !revealed && (
        <div className="mt-2 text-center text-xs text-brand-yellow" style={poppins}>
          {c.stage.secondBallTry}
        </div>
      )}
      <div className="mt-2 px-3 sm:px-4" data-zm-answer-status data-zm-own-result={mine === null ? undefined : (ownResult ?? 'pending')}>
        <StatusRow seats={seats} status={status} times={{ player: took('player'), opponent: took('opponent') }} />
      </div>
      <AnimatePresence>{fogged && <FogWipe key={`fog-${mcq.key}-${mcq.question.id}`} panelRef={panelRef} seed={mcq.key * 97 + 13} />}</AnimatePresence>
      <AnimatePresence>{splashing && <MudSplash key={shuffle?.at} top={shuffle?.top ?? 0} />}</AnimatePresence>
      {dark && <Blackout />}
    </div>
  );
}

/** Nobody was right: said over the empty place of the answers while the extra question is read. */
function OneMore() {
  const { c } = useZoneCopy();
  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 bottom-[52px] z-10 flex h-[38%] items-center justify-center px-4 text-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      data-zm-one-more
    >
      <div className="flex flex-col items-center gap-1 rounded-xl bg-surface-page/95 px-5 py-3">
        <motion.div className="text-2xl leading-tight text-brand-yellow sm:text-3xl" style={poppins} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: [0.5, 1.12, 1], opacity: 1 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
          {c.live.nobodyRight}
        </motion.div>
        <motion.div className="text-base leading-tight text-white sm:text-lg" style={poppins} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.25 }}>
          {c.live.oneMore}
        </motion.div>
      </div>
    </motion.div>
  );
}

/** Your answer's result landing: a pop for right, a shake for wrong (the panel's own colours say which). */
function answerFeedbackStyle(scope: string, viewIndex: number, result: 'correct' | 'wrong'): string {
  const target = `[data-fifty-cut="${scope}"] [data-mcq-option-index="${viewIndex}"]`;
  return result === 'correct'
    ? `${target}{animation:zm-own-right .42s cubic-bezier(.3,1.6,.5,1)}@keyframes zm-own-right{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}`
    : `${target}{animation:zm-own-wrong .42s ease-in-out}@keyframes zm-own-wrong{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}`;
}

/** The same answers with every one in a new place. */
export function movedOrder(order: readonly number[]): number[] {
  const n = order.length;
  const shift = 1 + Math.floor(Math.random() * (n - 1));
  return order.map((_, i) => order[(i + shift) % n]);
}

/** 50/50: the two answers fade and a red slash runs through each before they go. */

function fiftyCutStyle(scope: string, viewIndexes: number[]): string {
  const target = (i: number) => `[data-fifty-cut="${scope}"] [data-mcq-option-index="${i}"]`;
  return [
    ...viewIndexes.map((i) => `${target(i)}{opacity:.3!important;transform:scale(.94)!important;border-color:rgba(255,255,255,.25)!important;transition:opacity .3s,transform .3s}`),
    ...viewIndexes.map(
      (i) =>
        `${target(i)}::after{content:'';position:absolute;left:8%;right:8%;top:50%;height:4px;border-radius:4px;background:#FF6660;transform:rotate(-10deg) scaleX(0);transform-origin:left center;animation:zm-fifty-cut .35s .1s ease-out forwards}`,
    ),
    '@keyframes zm-fifty-cut{to{transform:rotate(-10deg) scaleX(1)}}',
  ].join('');
}

const MUD_BLOBS = [
  { x: '2%', y: '4%', size: 118 }, { x: '26%', y: '38%', size: 140 }, { x: '50%', y: '0%', size: 112 }, { x: '68%', y: '36%', size: 132 },
  { x: '82%', y: '2%', size: 92 }, { x: '40%', y: '62%', size: 96 }, { x: '6%', y: '56%', size: 104 }, { x: '72%', y: '70%', size: 82 },
];

/** Muddy Pitch: mud covers the answers (no tapping through it) while they move underneath. */
function MudSplash({ top }: { top: number }) {
  const { c } = useZoneCopy();
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 z-20 grid place-items-center overflow-hidden rounded-xl"
      style={{ top }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      data-zm-mud
    >
      {MUD_BLOBS.map((blob, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{ left: blob.x, top: blob.y, width: blob.size, height: blob.size, background: 'radial-gradient(circle at 35% 35%, #9A6A3A, #4A2C12 75%)' }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: i * 0.035, type: 'spring', stiffness: 520, damping: 16 }}
        />
      ))}
      <motion.span
        className="relative z-[1] rounded-full bg-black/80 px-3 py-1 text-center text-xs text-white"
        style={poppins}
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.1 }}
      >
        {c.stage.mudMoved}
      </motion.span>
    </motion.div>
  );
}

/**
 * A card firing: whenever a card does something, it pops up big with a burst in its colour and one line on what it
 * did, one at a time. Results show in the outcome card instead.
 */
function CardMoments({ state, opponentName, onMoment }: { state: MatchState; opponentName: string; onMoment: (event: CardEvent | null) => void }) {
  const { c } = useZoneCopy();
  const [baseline] = useState(() => state.cardEvents[state.cardEvents.length - 1]?.id ?? 0);
  const [doneUpTo, setDoneUpTo] = useState(0);
  const queue = state.cardEvents.filter(
    (event) => event.id > Math.max(baseline, doneUpTo) && event.duelNo === state.duelNo && event.phase !== 'result',
  );
  const current = queue[0] ?? null;
  const hold = queue.length > 2 ? MOMENT_MS * 0.6 : MOMENT_MS;
  const currentId = current?.id ?? null;
  useEffect(() => {
    onMoment(current);
  }, [current, onMoment]);
  useEffect(() => {
    if (currentId === null) return;
    const id = window.setTimeout(() => setDoneUpTo(currentId), hold);
    return () => window.clearTimeout(id);
  }, [currentId, hold]);

  // While a question or the number guess is open the question is what matters: a slim toast under the scoreboard,
  // never the big card over the question text. The same while the answers are shown (a Second Ball fires right then):
  // the right answer and both picks are on screen for three seconds and nothing may cover them.
  const answering = state.battleStep === 'mcq' || state.battleStep === 'numeric' || state.battleStep === 'mcqReveal';
  if (answering) {
    return (
      <AnimatePresence>
        {current && (
          <motion.div
            key={current.id}
            className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+64px)] z-[66] flex justify-center px-4"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            data-zm-card-toast
          >
            <div className="flex max-w-sm items-center gap-2 rounded-full py-1 pl-1 pr-3 text-white shadow-lg" style={{ background: current.side === 'player' ? BLUE : RED }}>
              <CardFace id={current.card} width={34} size="compact" showCost={false} />
              <div className="min-w-0 leading-tight" style={poppins}>
                <div className="truncate text-xs text-white/70">
                  {current.side === 'player' ? c.common.you : opponentName} · {c.cards[current.card].name}
                </div>
                <div className="truncate text-xs">{cardEventLine(c, current, state)}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }
  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={current.id}
          className="pointer-events-none fixed inset-x-0 top-[22%] z-[66] flex flex-col items-center px-4"
          initial={{ opacity: 0, scale: 0.4, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: -24, transition: { duration: 0.2 } }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
        >
          <div className="relative grid place-items-center">
            {current.against && (
              <motion.div
                className="absolute"
                initial={{ x: 0, rotate: 0, scale: 0.9 }}
                animate={{ x: current.side === 'player' ? 78 : -78, rotate: current.side === 'player' ? 20 : -20, scale: 0.78 }}
                transition={{ delay: 0.22, type: 'spring', stiffness: 300, damping: 15 }}
              >
                <motion.div animate={{ filter: 'grayscale(1) brightness(0.55)' }} transition={{ delay: 0.3, duration: 0.3 }}>
                  <CardFace id={current.against.card} width={104} size="compact" showCost={false} />
                </motion.div>
                <motion.span
                  className="absolute inset-x-0 top-[42%] flex justify-center"
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.45, type: 'spring', stiffness: 420, damping: 16 }}
                >
                  <span className="-rotate-12 rounded-md bg-brand-red-soft px-2 py-0.5 text-xs font-black text-play-ink">{c.stage.beaten}</span>
                </motion.span>
              </motion.div>
            )}
            <motion.div
              className="absolute size-[280px] rounded-full"
              style={{ background: `radial-gradient(circle, ${CARD_TYPE_THEME[CARD_BY_ID[current.card].type].color}b0 0%, transparent 62%)` }}
              initial={{ scale: 0.3, opacity: 1 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
            <motion.div initial={{ rotate: current.side === 'player' ? -14 : 14 }} animate={{ rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
              <CardFace id={current.card} width={118} size="compact" showCost={false} playable />
            </motion.div>
          </div>
          <div className="mt-2 max-w-md rounded-2xl px-4 py-2 text-center text-white shadow-xl" style={{ background: current.side === 'player' ? BLUE : RED }}>
            <div className="flex items-center justify-center gap-1.5 text-xs text-white/70" style={poppins}>
              <span className="rounded-full bg-black/25 px-1.5 py-px text-xs text-white">
                {current.against ? c.stage.countered : current.phase === 'result' ? c.stage.tookEffect : c.stage.activated}
              </span>
              {current.side === 'player' ? c.common.you : opponentName} · {c.cards[current.card].name}
            </div>
            <div className="text-base leading-tight" style={poppins}>{cardEventLine(c, current, state)}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function OutcomeFeed({ outcome, note, show, opponentName }: { outcome: BattleOutcome | null; note: OutcomeNote | null; show: boolean; opponentName: string }) {
  const { c } = useZoneCopy();
  if (!outcome || !show) return null;
  const f = c.stage.feed;
  const name = opponentName;
  const next = outcome.next.attacker;
  const message = {
    advance: next === 'player' ? f.forwardYou : fill(f.forwardThem, { name }),
    held: f.heldUp,
    goal: outcome.kind === 'goal' ? (outcome.stolen ? (outcome.scorer === 'player' ? f.stoleYou : fill(f.stoleThem, { name })) : outcome.scorer === 'player' ? f.scoredYou : fill(f.scoredThem, { name })) : '',
    turnover: next === 'player' ? f.wonBall : f.lostBall,
    bothWrong: next === 'player' ? f.bothWrongYours : f.bothWrongTheirs,
  }[outcome.kind];
  const good = next === 'player' ? outcome.kind !== 'goal' : outcome.kind === 'goal';
  // A dark pill, readable over the pitch (the possession feed's coloured text on green was not).
  return (
    <div className="flex justify-center">
      <div className="max-w-full truncate rounded-full bg-surface-page/80 px-3 py-1 text-xs text-white/70 ring-1 ring-line" style={poppins}>
        {c.stage.lastDuel} · <span className={good ? 'text-brand-green' : 'text-brand-red-soft'}>{note ? `${c.notes[note] ?? note} · ` : ''}{message}</span>
      </div>
    </div>
  );
}

/**
 * The number tiebreak in one card at the foot of the sky shot: the answer, both named guesses and how far each was,
 * and who won it. The sky shot is the show; this is what a player reads, once the balls have shown the winner.
 */
function NumericVerdict({ boxRef, result, precision, unit, opponentName, skip }: { boxRef: Ref<HTMLDivElement>; result: NonNullable<NumericDuel['result']>; precision: number; unit: string; opponentName: string; skip: SkipState | null }) {
  const { c, locale } = useZoneCopy();
  const v = c.verdict;
  const fmt = (value: number) => formatValue(value, '', precision, locale, unit !== '').trim();
  const row = (side: DuelSide, name: string) => {
    const guess = result.guesses[side];
    const diff = result.diffs[side];
    const won = result.winner === side;
    return (
      <div className={cn('flex items-center justify-between gap-3 rounded-xl px-3 py-1.5', won ? 'bg-brand-green/20 ring-1 ring-brand-green/60' : 'bg-line/30')}>
        <span className="truncate text-xs" style={poppins}>{name}</span>
        <span className="shrink-0 text-sm tabular-nums" style={poppins}>
          {guess === null ? c.sky.noAnswer : `${fmt(guess)}${diff !== null ? ` · ${diff === 0 ? v.exact : fill(v.offBy, { off: fmt(Math.abs(diff)) })}` : ''}`}
        </span>
      </div>
    );
  };
  const shownAt = skyWinnerAt(result, precision);
  // Until the card shows, its button must not take a tap or a key either.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(true), shownAt * 1000);
    return () => window.clearTimeout(id);
  }, [shownAt]);
  const reason = result.reason === 'faster' ? v.faster : result.reason === 'onlyAnswer' ? v.onlyAnswer : result.reason === 'coinFlip' ? v.coinFlip : null;
  return (
    <motion.div
      ref={boxRef}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[36] flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: shownAt, duration: 0.3 }}
      inert={!shown}
      data-zm-numeric-verdict
    >
      <div className="flex w-full max-w-sm flex-col gap-1.5 rounded-2xl bg-surface-page/90 p-3 text-white ring-1 ring-line backdrop-blur-sm">
        <div className="text-center text-xs text-brand-yellow" style={poppins}>
          {c.sky.answer} · {fmt(result.answer)}{unit ? ` ${unit}` : ''}
        </div>
        {row('player', c.common.you)}
        {row('opponent', opponentName)}
        <div className="text-center text-xs" style={poppins}>
          {result.winner === 'player' ? v.youWin : fill(v.themWin, { name: opponentName })}
          {reason && <span className="text-white/70"> · {reason}</span>}
        </div>
        {skip && <SkipButton skip={skip} name={opponentName} className="mt-1 w-full" />}
      </div>
    </motion.div>
  );
}

/** Where the ball sits on a three-zone strip, your goal on the left: -1 and 3 are inside the goals. */
const trackLeft = (column: number) => `${[4, 16.7, 50, 83.3, 96][column + 1]}%`;

/** The ball moving from where the duel started to where the next one starts (or into the net); after the last attack it stays. */
function ZoneTrack({ from, outcome, last }: { from: Possession; outcome: BattleOutcome; last: boolean }) {
  const { c } = useZoneCopy();
  const ballSrc = useMatchBallImage();
  const fromColumn = pitchColumn(from);
  const toColumn = outcome.kind === 'goal' ? (outcome.scorer === 'player' ? 3 : -1) : last ? fromColumn : pitchColumn(outcome.next);
  const nextIsMe = (last ? from : outcome.next).attacker === 'player';
  return (
    <div className="relative mx-auto mt-3 h-10 w-full max-w-[300px]">
      <div className="absolute inset-y-1 left-0 w-1.5 rounded-full bg-white/50" />
      <div className="absolute inset-y-1 right-0 w-1.5 rounded-full bg-white/50" />
      <div dir="ltr" className="absolute inset-y-0 left-3 right-3 grid grid-cols-3 gap-1">
        {c.pitch.zones.map((label, column) => (
          <div
            key={label}
            className={cn(
              'grid place-items-end justify-center rounded-lg pb-0.5 text-xs transition-colors duration-500',
              column === toColumn ? (nextIsMe ? 'bg-brand-blue/50 text-white' : 'bg-brand-red-soft/50 text-white') : 'bg-black/20 text-white/70',
            )}
            style={poppins}
          >
            {label}
          </div>
        ))}
      </div>
      <motion.img
        src={ballSrc}
        alt=""
        draggable={false}
        className="absolute top-[38%] size-6 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_4px_rgba(0,0,0,0.5)]"
        initial={{ left: trackLeft(fromColumn) }}
        animate={{ left: trackLeft(toColumn), rotate: (toColumn - fromColumn) * 180 }}
        transition={{ delay: 0.35, type: 'spring', stiffness: 110, damping: 16 }}
      />
    </div>
  );
}

/** The result's headline: title, the line under it and its colour. */
function outcomeView(
  outcome: BattleOutcome,
  from: Possession,
  c: ZoneMatchCopy,
  name: string,
  { last, tiebreak, line }: { last: boolean; tiebreak: boolean; line: string },
): { title: string; detail: string; background: string; ink: string } {
  const s = c.stage;
  const mine = outcome.next.attacker === 'player';
  // After the last attack nobody attacks again: never promise a next attack there.
  const detail = last ? s.lastAttackFullTime : line;
  const side = mine ? BLUE : RED;
  switch (outcome.kind) {
    case 'advance':
      return { title: mine ? s.forward : s.pushedBack, detail, background: side, ink: WHITE };
    case 'held':
      return { title: s.heldTitle, detail: line || s.heldDetail, background: HELD_BG, ink: WHITE };
    case 'goal':
      return {
        title: outcome.stolen ? s.stolenTitle : s.goalTitle,
        detail: outcome.stolen
          ? outcome.scorer === 'player' ? s.stolenYou : fill(s.stolenThem, { name })
          : outcome.scorer === 'player' ? s.scoredYou : fill(s.scoredThem, { name }),
        background: GOAL_YELLOW,
        ink: GOAL_INK,
      };
    case 'turnover':
      // Both right and settled on the number: say so, never "stolen" after two right answers.
      if (tiebreak) return { title: mine ? s.tiebreakWon : s.tiebreakLost, detail, background: side, ink: WHITE };
      return stealStep(from, outcome) > 0
        ? { title: mine ? s.ballStolenYou : s.ballStolenThem, detail, background: side, ink: WHITE }
        : { title: mine ? s.ballWon : s.ballLost, detail, background: side, ink: WHITE };
    case 'bothWrong':
      return { title: s.bothWrong, detail, background: BOTH_WRONG_BG, ink: WHITE };
  }
}

/**
 * The result over the full-screen duel: the big title under the HUD with one line on what it means, and at the bottom
 * the cards that moved it (older matches), the zone strip and moving on early.
 */
function ResultOverlay({
  outcome,
  from,
  note,
  fired,
  opponentName,
  reason,
  state,
  top,
  titleRef,
  panelRef,
  attacks,
  tiebreak,
  sideways,
  skip,
}: {
  outcome: BattleOutcome;
  from: Possession;
  note: OutcomeNote | null;
  /** The cards that decided or moved this duel. */
  fired: CardEvent[];
  opponentName: string;
  reason: OutcomeReason | null;
  state: MatchState;
  /** Where the title sits: just under the HUD. */
  top: number;
  titleRef: (element: HTMLDivElement | null) => void;
  panelRef: (element: HTMLDivElement | null) => void;
  /** Once the round is over: the attacks each side has left. */
  attacks: { player: number; opponent: number } | null;
  /** Both were right and the number question settled it. */
  tiebreak: boolean;
  /** A phone held sideways: the panel stands on the right, this wide; the title is over what is left of it. */
  sideways: number | null;
  skip: SkipState | null;
}) {
  const { c } = useZoneCopy();
  const last = !!attacks && attacks.player + attacks.opponent === 0;
  const v = outcomeView(outcome, from, c, opponentName, { last, tiebreak, line: reason?.line ?? '' });
  return (
    <>
      <motion.div
        ref={titleRef}
        className="pointer-events-none fixed inset-x-0 z-[35] flex justify-center px-4"
        style={{ top, ...(sideways === null ? {} : { right: sideways }) }}
        initial={{ opacity: 0, scale: 0.6, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, y: -16, transition: { duration: 0.2 } }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        data-zm-result-title
      >
        <div data-under-score className="max-w-full rounded-xl border-2 border-white/70 px-6 py-1.5 text-center" style={{ background: v.background, color: v.ink }}>
          <div className="text-3xl leading-tight sm:text-4xl" style={poppins}>{v.title}</div>
          {v.detail && <div className="text-sm opacity-90" style={poppins} data-zm-reason>{v.detail}</div>}
        </div>
      </motion.div>

      <motion.div
        ref={panelRef}
        className={cn('fixed z-[35] border-line pt-3 text-center text-white backdrop-blur-xl', sideways === null
          ? 'inset-x-0 bottom-0 mx-auto max-w-[680px] rounded-t-xl border-x border-t px-4 pb-[calc(env(safe-area-inset-bottom)+12px)]'
          : 'bottom-2 right-2 w-[min(17rem,34vw)] rounded-xl border px-3 pb-3')}
        style={{ background: SHEET_BG }}
        initial={{ y: '105%' }}
        animate={{ y: 0 }}
        exit={{ y: '105%', transition: { duration: 0.2 } }}
        transition={{ delay: 0.25, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        data-zm-result
      >
        {fired.length > 0 ? (
          <div className="mb-2 flex flex-col items-center gap-1.5">
            {fired.map((event, i) => (
              <motion.div
                key={event.id}
                className="flex max-w-full items-center gap-2 rounded-full bg-line/50 py-1 pl-1 pr-3 text-left text-xs leading-tight"
                style={poppins}
                initial={{ scale: 0.3, opacity: 0, rotate: -8 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ delay: 0.4 + i * 0.2, type: 'spring', stiffness: 380, damping: 16 }}
              >
                <MiniGlyph id={event.card} />
                <span>
                  <span className="opacity-75">{event.side === 'player' ? c.common.you : opponentName} · {c.cards[event.card].name}:</span> {cardEventLine(c, event, state)}
                </span>
                {event.against && (
                  <span className="relative shrink-0 opacity-70 grayscale" title={fill(c.stage.cardBeaten, { card: c.cards[event.against.card].name })}>
                    <MiniGlyph id={event.against.card} />
                    <span className="absolute inset-x-[-2px] top-1/2 h-0.5 -rotate-45 rounded bg-tictactoe" />
                  </span>
                )}
              </motion.div>
            ))}
          </div>
        ) : (
          note && (
            <div className="mx-auto mb-2 w-fit rounded-full bg-line/50 px-3 py-1 text-xs" style={poppins}>
              {c.notes[note] ?? note}
            </div>
          )
        )}
        <ZoneTrack from={from} outcome={outcome} last={last} />
        {skip && <SkipButton skip={skip} name={opponentName} className="mx-auto mt-2.5" />}
      </motion.div>
    </>
  );
}
