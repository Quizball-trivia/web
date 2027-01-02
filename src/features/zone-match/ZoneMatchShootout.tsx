'use client';

/**
 * A drawn match's penalty shootout (zoneMatch.shootout), all at one goal picked at random: the 3D stadium plays every
 * kick — the shooter's strike, the keeper's dive, the net — under Ranked 1.0's penalty HUD. Each kick plays like a
 * Ranked 1.0 penalty: both answer the same question, your +points fly from your answer onto your
 * player as you tap, the opponent's when the answers are revealed (the quicker right answer has more), then the kick.
 */

import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PenaltyHUD } from '@/features/possession/components/PenaltyHUD';
import { cn } from '@/lib/utils';
import { useSideways } from '@/hooks/useSideways';
import { useDesktop } from './ZoneMatchCards';
import { drawEveryFrame } from './zoneMatch.motion';
import { FLAT_PITCH_SHARE, ZoneMatchFlatPitch } from './ZoneMatchFlatPitch';
import { useGraphicsView } from '@/lib/graphics/graphicsView';
import { useWebGL } from './zoneMatch3d.webgl';
import { ZoneMatch3D } from './ZoneMatch3D';
import { PointsFlight, useAnswerPoints } from './ZoneMatchPointsFlight';
import { hudSeatAvatars } from './ZoneMatchSeatBadge';
import { FitHeight, McqPanel, penaltyRound, PHONE_PLAYER_BAND, SIDEWAYS_CARD, SPLIT_GAP, STEP_CARD_BG, stepSecondsLeft, useBoxHeight, useBoxSize, type ZoneMatchSeat } from './ZoneMatchStage';
import { hasSkipped, SHOOTOUT_BATTLE_MS, skippable, type MatchState } from './zoneMatch.machine';
import { isSuddenDeath, shootoutGoals } from './zoneMatch.shootout';
import { phoneCardMax, shootoutMirrored } from './emotePlace';
import { otherZoneSide, type BattleOutcome, type Possession, type ZoneSide as DuelSide } from './zoneMatch.rules';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import { useZoneTime, ZoneNow } from './zoneMatch.clock';
import { useDuelLife } from './useDuelLife';
import { RivalResultPop } from './RivalResultPop';
import type { AnswerResult } from './zoneMatch.view';
import { useZoneSounds } from './useZoneSounds';
import { SkipButton } from './ZoneMatchStatus';

/** Between the HUD and the question's space: the "You shoot" line, over the stand behind the players. */
const ROLE_BAND = 40;
const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const swapSide = (side: DuelSide) => otherZoneSide(side);

/** What the open question (four long answers stacked) takes below the 2D pitch, leaving a short screen a strip of it. */
const flatQuestionPx = () => Math.min(530, window.innerHeight - 270);

/**
 * The match state as the 3D scene must see it: the shooter in the slot that attacks the shootout's goal. The countdown
 * still carries the match's last result: the scene waits at the spot for the first kick instead of playing it again.
 */
export function sceneState(full: MatchState, swap: boolean): MatchState {
  const state: MatchState = full.shootout?.step === 'intro'
    ? { ...full, battleStep: 'category', outcome: null, outcomeFrom: null, outcomeNote: null, possession: { attacker: full.shootout.opener, zone: 'opponent' } }
    : full;
  if (!swap) return state;
  const pos = (p: Possession): Possession => ({ ...p, attacker: swapSide(p.attacker) });
  const out = (o: BattleOutcome | null): BattleOutcome | null =>
    !o ? null : o.kind === 'goal' ? { ...o, scorer: swapSide(o.scorer), next: pos(o.next) } : { ...o, next: pos(o.next) } as BattleOutcome;
  return { ...state, possession: pos(state.possession), outcomeFrom: state.outcomeFrom ? pos(state.outcomeFrom) : null, outcome: out(state.outcome) };
}

export function ZoneMatchShootout({
  state,
  now,
  player,
  opponent,
  onAnswer,
  onQuit,
  opponentAnswered = false,
  opponentResult = null,
  onSkip,
}: {
  state: MatchState;
  /** Omitted: the room's clock (ZoneClockContext), read only by the parts that count down. */
  now?: number;
  player: ZoneMatchSeat;
  opponent: ZoneMatchSeat;
  onAnswer: (index: number, questionId: string) => void;
  onQuit: () => void;
  /** Online: the other side has locked this kick's answer (the answer itself stays hidden until the reveal). */
  opponentAnswered?: boolean;
  /** How that answer went, before the reveal (never which option). */
  opponentResult?: AnswerResult | null;
  /** Seen enough of a kick (given only where the match can move on early). */
  onSkip?: () => void;
}) {
  const { c } = useZoneCopy();
  const so = state.shootout!;
  const hudAvatars = useMemo(() => hudSeatAvatars({ player, opponent }), [player, opponent]);
  const mcq = state.mcq;
  const shooter = so.step === 'intro' ? so.opener : state.possession.attacker;
  const goals = shootoutGoals(so.kicks);
  const attempts = (side: DuelSide) => so.kicks.filter((k) => k.shooter === side).map((k) => (k.result === 'goal' ? ('goal' as const) : ('miss' as const)));
  const secondsLeft = (t: number) => stepSecondsLeft(state, t) ?? 0;
  const swap = shootoutMirrored(state);
  const { onCue } = useZoneSounds(state, { now, opponentAnswered, opponentGuessed: false });
  const { moods, said } = useDuelLife(state, { now, opponentAnswered, opponentResult, opponentGuessed: false });
  const seats = useMemo(() => ({ player, opponent }), [player, opponent]);
  const skip = onSkip && skippable(state) ? { you: hasSkipped(state, 'player'), them: hasSkipped(state, 'opponent'), onSkip } : null;
  // The first question waits for the countdown before it to be gone.
  const entersAfter = so.kicks.length === 0 ? 0.2 : 0;
  const scene = useMemo(() => sceneState(state, swap), [state, swap]);

  const kickKey = mcq?.key ?? 0;
  const revealAt = so.step === 'kick' || so.step === 'done' ? 0 : so.step === 'battle' && state.advanceAt !== null ? state.advanceAt - SHOOTOUT_BATTLE_MS : null;
  const earned = useAnswerPoints(mcq, opponentAnswered, revealAt, now);

  const lastKick = so.step === 'kick' || so.step === 'done' ? so.kicks[so.kicks.length - 1] : null;
  // The question stays through the battle of the points with its answers shown: the right one, what you tapped and
  // what your opponent tapped.
  const showQuestion = (so.step === 'mcq' || so.step === 'battle') && mcq;
  // As in the match: on a desktop the players stand either side of the question card, on a phone above it.
  const desktop = useDesktop();
  const sideways = useSideways();
  const [hudRef, hudHeight] = useBoxHeight<HTMLDivElement>();
  const [areaRef, areaHeight, areaWidth] = useBoxSize<HTMLDivElement>();
  const [cardRef, cardHeight, cardWidth] = useBoxSize<HTMLDivElement>();
  const insets = useMemo(
    () => ({
      top: sideways ? hudHeight : 96,
      bottom: showQuestion && !desktop && !sideways ? (cardHeight ? cardHeight + 16 : 300) : 0,
      left: 0,
      right: showQuestion && sideways ? cardWidth + 16 : 0,
      split: showQuestion && desktop && cardWidth ? cardWidth / 2 + SPLIT_GAP : 0,
    }),
    [showQuestion, desktop, sideways, hudHeight, cardHeight, cardWidth],
  );
  const youShoot = shooter === 'player';
  // Devices without 3D take the kicks on the ranked quiz's 2D pitch (beside the question on a desktop, above it on a phone).
  const flat = useWebGL() === false;
  useGraphicsView('zone_match');
  const kickResult = lastKick ? (lastKick.result === 'missed' ? 'miss' : lastKick.result) : 'pending';
  const flatPitch = useMemo(() => ({
    playerPosition: 50,
    playerAvatarUrl: '',
    opponentAvatarUrl: '',
    playerAvatarCustomization: player.avatarCustomization,
    opponentAvatarCustomization: opponent.avatarCustomization,
    playerName: player.name,
    opponentName: opponent.name,
    targetGoal: so.goal,
    penaltyMode: { isPlayerShooter: youShoot, result: kickResult, phase: kickResult === 'pending' ? 'playing' : 'result' } as const,
  }), [player, opponent, so.goal, youShoot, kickResult]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-surface-page text-white" data-zm-shootout={so.step}>
      <div className="absolute inset-0">
        <ZoneMatch3D
          state={scene}
          player={player}
          opponent={opponent}
          insets={insets}
          moment={null}
          swapSides={swap}
          moods={moods}
          said={said}
          onCue={onCue}
          fallback={<ZoneMatchFlatPitch pitch={flatPitch} top={insets.top} bottom={showQuestion && !desktop && !sideways ? flatQuestionPx() : 0} beside={desktop || sideways} />}
        />
      </div>

      <div ref={hudRef} data-score-header className="absolute inset-x-0 top-0 z-20 mx-auto max-w-3xl pt-2">
          <PenaltyHUD
            penaltyPlayerScore={goals.player}
            penaltyOpponentScore={goals.opponent}
            penaltyPlayerAttempts={attempts('player')}
            penaltyOpponentAttempts={attempts('opponent')}
            playerPoints={earned.player?.points ?? 0}
            opponentPoints={earned.opponent?.points ?? 0}
            penaltyRound={penaltyRound(so)}
            isPenaltySuddenDeath={isSuddenDeath(so.kicks)}
            isPlayerShooter={youShoot}
            playerName={player.name}
            opponentName={opponent.name}
            playerAvatarUrl=""
            opponentAvatarUrl=""
            playerAvatarCustomization={player.avatarCustomization}
            opponentAvatarCustomization={opponent.avatarCustomization}
            playerRankPoints={player.rankPoints}
            opponentRankPoints={opponent.rankPoints}
            // The question's own card has the clock.
            timeRemaining={null}
            phase={so.step === 'mcq' ? 'penalty-playing' : 'penalty-result'}
            onQuit={onQuit}
            renderAvatar={hudAvatars}
          />
      </div>

      {/* Who's shooting this kick. */}
      <AnimatePresence>
        {so.step === 'mcq' && (
          <motion.div key={`role-${kickKey}`} className={cn('absolute z-20 flex', sideways ? 'left-16' : 'inset-x-0 top-[104px] justify-center')} style={sideways ? { top: hudHeight + 4 } : undefined} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0, transition: { delay: entersAfter } }} exit={{ opacity: 0 }}>
            <span data-under-score className={cn('px-4 py-1.5 shadow-lg', sideways ? 'max-w-[calc(48vw-5.5rem)] rounded-2xl text-xs leading-tight' : 'rounded-full text-xs ', youShoot ? 'bg-brand-blue' : 'bg-tictactoe')} style={poppins}>
              {youShoot ? c.shootout.youShoot : fill(c.shootout.themShoot, { name: opponent.name })}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The question, then its answers revealed while the opponent's points fly. */}
      {showQuestion && (
        <div
          ref={areaRef}
          className={cn('pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col', sideways ? 'px-2 pb-2 pt-1' : 'top-[136px] px-3 pb-4', desktop || sideways ? 'justify-center' : 'justify-end')}
          style={{ ...(flat && desktop ? { left: FLAT_PITCH_SHARE } : {}), ...(sideways ? { top: hudHeight } : {}) }}
        >
          {/* The match's own question card, so the answers read the same over the grass. */}
          <motion.div
            key={kickKey}
            ref={cardRef}
            className={cn(
              'pointer-events-auto max-h-full w-full overflow-y-auto overscroll-contain rounded-xl border border-line backdrop-blur-md',
              sideways ? SIDEWAYS_CARD : desktop && !flat ? 'mx-auto max-w-[min(576px,calc(100vw-480px))]' : 'mx-auto max-w-xl',
            )}
            style={{ background: STEP_CARD_BG }}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.25, delay: entersAfter, ease: 'easeOut' }}
            data-zm-step-card
          >
            <FitHeight max={Math.max(0, desktop || sideways ? areaHeight - 16 : Math.min(areaHeight - 16 - (PHONE_PLAYER_BAND - ROLE_BAND), phoneCardMax(areaWidth, 18)))}>
              <div className="px-1 py-2 sm:px-4">
                <ZoneNow now={now}>
                  {(t) => <McqPanel state={state} mcq={mcq} now={t} revealed={so.step !== 'mcq'} timeLeft={secondsLeft(t)} onAnswer={onAnswer} opponentName={opponent.name} opponentAnswered={opponentAnswered} opponentResult={opponentResult} seats={seats} />}
                </ZoneNow>
              </div>
            </FitHeight>
          </motion.div>
        </div>
      )}

      <RivalResultPop result={opponentResult} questionKey={mcq?.key ?? null} />

      {/* Who was faster: each side's points fly from its answer onto its player. */}
      <PointsFlight points={earned} />

      {/* The kick's result, over the 3D shot; the deciding one stays up until the full-time screen. */}
      <AnimatePresence>
        {lastKick && (
          <motion.div
            key={`kick-${so.kicks.length}`}
            className="pointer-events-none absolute inset-x-0 top-[22%] z-20 flex justify-center"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: [0, 0, 1, 1], scale: [0.6, 0.6, 1.15, 1] }}
            transition={{ duration: 1.6, times: [0, 0.55, 0.75, 1] }}
            // Its own quick fade: on the entrance's timing it would hang over the next question.
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
          >
            <span data-under-score className={cn('text-5xl italic drop-shadow-[0_4px_0_rgba(0,0,0,0.35)] sm:text-7xl', lastKick.result === 'goal' ? 'text-brand-yellow' : 'text-white')} style={poppins}>
              {lastKick.result === 'goal' ? c.shootout.goal : lastKick.result === 'saved' ? c.shootout.saved : c.shootout.missed}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {skip && (
        <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] z-20 flex justify-center">
          <SkipButton skip={skip} name={opponent.name} />
        </div>
      )}

      <AnimatePresence>
        {so.step === 'intro' && <ShootoutIntro key="intro" opponent={opponent} score={state.score.player} opener={so.opener} secondsLeft={secondsLeft} now={now} />}
      </AnimatePresence>
    </div>
  );
}

/** Penalties begin: over the stadium, the title, how it works, who shoots first, a short countdown. */
function ShootoutIntro({ opponent, score, opener, secondsLeft, now }: { opponent: ZoneMatchSeat; score: number; opener: DuelSide; secondsLeft: (now: number) => number; now?: number }) {
  const { c } = useZoneCopy();
  const count = useZoneTime((t) => Math.max(1, secondsLeft(t)), now);
  const [rulesBefore, rulesAfter = ''] = c.shootout.rules.split('{faster}');
  const pips = (
    <div className="flex gap-1.5">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className="size-2.5 rounded-full bg-line/80" />
      ))}
    </div>
  );
  return (
    <motion.div className="absolute inset-0 z-30 flex items-center justify-center bg-surface-page/85 px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} onUpdate={drawEveryFrame}>
      <motion.div className="w-full max-w-md text-center" initial={{ y: 16, scale: 0.96 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
        <div className="text-xs font-black text-white/70">{fill(c.shootout.afterFullTime, { a: score, b: score })}</div>
        <h1 className="mt-1 text-5xl italic text-white sm:text-6xl" style={poppins}>
          {c.shootout.penalties}
        </h1>
        <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-brand-yellow" />
        <div className="mt-6 grid grid-cols-2 gap-3">
          {(['player', 'opponent'] as const).map((side) => (
            <div key={side} className={cn('flex flex-col items-center gap-2 rounded-2xl px-3 py-3', side === 'player' ? 'bg-brand-blue' : 'bg-tictactoe')}>
              <span className="max-w-full truncate text-sm text-white" style={poppins}>
                {side === 'player' ? c.common.you : opponent.name}
              </span>
              {pips}
              {opener === side && <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-xs font-black text-surface-page">{c.shootout.shootsFirst}</span>}
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm text-white">
          {rulesBefore}<span className="text-brand-yellow">{c.shootout.rulesFaster}</span>{rulesAfter}
        </p>
        <motion.div key={count} className="mt-5 text-4xl text-brand-yellow" style={poppins} initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          {count}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
