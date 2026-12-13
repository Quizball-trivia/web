'use client';

/**
 * Full time opens on the winning goal, replayed: the same goal the match played (same scene, celebration, crowd), from
 * another camera and slow through the shot, then the result. Skippable; without WebGL, with reduced motion, or when the
 * goal wasn't seen here, the result shows at once.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { MatchState } from './zoneMatch.machine';
import { ZoneMatch3D, type ZoneMatch3DSeat } from './ZoneMatch3D';
import { ZONE_3D_PAINTED } from './zoneMatch3d.clock';
import { useWebGL } from './zoneMatch3d.webgl';
import { decisiveGoal, prerollState, recordGoal, slowMoClock, type GoalMoment } from './zoneMatch.replay';
import { useZoneCopy } from './useZoneCopy';

/** The scene shows the moment before the goal this long once it has drawn, then the goal starts. */
const PREROLL_MS = 450;
/** A scene that hasn't drawn by now is given up on: the result shows. */
const PAINT_TIMEOUT_MS = 4500;
/** The goal never started its slow motion (no beats): the replay still ends. */
const UNARMED_MS = 5200;
const FADE_MS = 350;
/** The broadcast bars, as shares of the screen's height; the camera frames the play between them. */
const BAR_TOP = 0.09;
const BAR_BOTTOM = 0.11;
const barInsets = () => {
  const h = typeof window === 'undefined' ? 0 : window.innerHeight;
  return { top: Math.round(h * BAR_TOP), bottom: Math.round(h * BAR_BOTTOM), left: 0, right: 0 };
};
const LIVE_RED = '#FF3B30';

/** Every goal of the match as it is played, for the full-time replay. */
export function useGoalLog(state: MatchState): GoalMoment[] {
  const [log, setLog] = useState<GoalMoment[]>([]);
  const next = recordGoal(log, state);
  if (next !== log) setLog(next);
  return next;
}

/** The goal to replay at full time (see `decisiveGoal`). */
export function winningGoal(log: GoalMoment[], state: MatchState, winner: DuelSide | null, decidedOnScore = true): GoalMoment | null {
  if (!decidedOnScore || state.shootout) return null;
  return decisiveGoal(log, state.score, winner);
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Shows the replay of `moment` (when there is one and it can play), then `children`. */
export function GoalReplayGate({ moment, player, opponent, children }: { moment: GoalMoment | null; player: ZoneMatch3DSeat; opponent: ZoneMatch3DSeat; children: ReactNode }) {
  const webgl = useWebGL();
  const [done, setDone] = useState(false);
  const [skipMotion] = useState(reducedMotion);
  const finish = useCallback(() => setDone(true), []);
  if (!moment || done || webgl === false || skipMotion) return <>{children}</>;
  // Still finding out whether the browser can draw it (a page that opens on full time): nothing yet, not the result.
  if (webgl === null) return null;
  return <GoalReplay moment={moment} player={player} opponent={opponent} onDone={finish} />;
}

function GoalReplay({ moment, player, opponent, onDone }: { moment: GoalMoment; player: ZoneMatch3DSeat; opponent: ZoneMatch3DSeat; onDone: () => void }) {
  const { c } = useZoneCopy();
  const [phase, setPhase] = useState<'load' | 'preroll' | 'goal' | 'out'>('load');
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const leave = useCallback(() => {
    setPhase('out');
    later(onDone, FADE_MS);
  }, [later, onDone]);
  const [clock] = useState(() => slowMoClock());
  const [insets] = useState(barInsets);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  // The scene has drawn: a beat on the moment before, then the goal.
  useEffect(() => {
    let painted = false;
    // The goal has started: the replay ends when its slow motion and the celebration have played.
    let armed = false;
    clock.listen((seconds) => {
      armed = true;
      later(leave, seconds * 1000);
    });
    const on = () => {
      if (painted) return;
      painted = true;
      // Only from loading: a replay skipped before the scene drew stays on its way out.
      setPhase((p) => (p === 'load' ? 'preroll' : p));
      later(() => {
        setPhase((p) => (p === 'preroll' ? 'goal' : p));
        later(() => { if (!armed) leave(); }, UNARMED_MS);
      }, PREROLL_MS);
    };
    window.addEventListener(ZONE_3D_PAINTED, on);
    later(() => { if (!painted) onDone(); }, PAINT_TIMEOUT_MS);
    return () => window.removeEventListener(ZONE_3D_PAINTED, on);
  }, [clock, later, leave, onDone]);

  const before = useMemo(() => prerollState(moment), [moment]);
  const state = phase === 'goal' || phase === 'out' ? moment.state : before;
  const scorer = moment.scorer === 'player' ? player : opponent;
  const visible = phase === 'preroll' || phase === 'goal';

  return (
    <motion.div
      className="fixed inset-0 z-[80] overflow-hidden bg-black text-white"
      animate={{ opacity: phase === 'out' ? 0 : 1 }}
      transition={{ duration: FADE_MS / 1000 }}
      data-zm-goal-replay={phase}
    >
      <motion.div className="absolute inset-0" initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={{ duration: 0.3 }}>
        <ZoneMatch3D state={state} player={player} opponent={opponent} insets={insets} moment={null} fallback={null} replay={clock} />
      </motion.div>

      {/* Broadcast bars: this is a replay, not the match. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-black" style={{ height: `${BAR_TOP * 100}dvh` }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-black" style={{ height: `${BAR_BOTTOM * 100}dvh` }} />

      <div className="absolute left-4 top-[calc(env(safe-area-inset-top,0px)+2.2dvh)] z-30 flex items-center gap-2 rounded-md bg-white/10 px-2.5 py-1 text-xs font-black uppercase tracking-[0.18em] backdrop-blur">
        <motion.span className="size-2 rounded-full" style={{ background: LIVE_RED }} animate={{ opacity: [1, 0.25, 1] }} transition={{ duration: 1.1, repeat: Infinity }} />
        {c.fullTime.replay}
      </div>
      <button
        type="button"
        onClick={leave}
        className="absolute right-4 top-[calc(env(safe-area-inset-top,0px)+1.6dvh)] z-30 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider backdrop-blur transition-colors hover:bg-white/20"
      >
        {c.fullTime.skipReplay}
      </button>

      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+2.4dvh)] z-30 flex flex-col items-center gap-0.5 px-4 text-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 8 }}
        transition={{ duration: 0.35, delay: visible ? 0.15 : 0 }}
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">{c.fullTime.winningGoal}</span>
        <span className="max-w-full truncate text-base font-black uppercase tracking-wide sm:text-lg">
          {scorer.name} · {moment.score.player}–{moment.score.opponent}
        </span>
      </motion.div>
    </motion.div>
  );
}
