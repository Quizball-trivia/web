'use client';

/**
 * What a match sounds like, online and against the practice opponent alike, read off the state on screen: the whistle,
 * the ball and the net, the other player's moves, the last seconds, and a crowd that gets louder near a goal. (Your
 * own answer's right or wrong is the question panel's; the soundtrack is the room's.)
 */

import { useCallback, useEffect, useRef } from 'react';
import { playSfx, preloadSfx, type SoundName } from '@/lib/sounds/gameSounds';
import { setStadiumCrowd } from '@/lib/sounds/stadiumCrowd';
import type { MatchState } from './zoneMatch.machine';
import type { ZoneCue } from './zoneMatch3d.script';
import { useWebGL } from './zoneMatch3d.webgl';
import { useZoneTime } from './zoneMatch.clock';

const LAST_SECONDS = 3;
/** Without the 3D scene nothing says when the ball is struck and when it is in: about when it would be. */
const FLAT_KICK_MS = 150;
const FLAT_END_MS = 900;

/** `key` changing to another value plays `name`; what was already there when the screen opened stays quiet. */
export function useSoundOn(key: string | number | null, name: SoundName) {
  const last = useRef(key);
  useEffect(() => {
    if (key === last.current) return;
    last.current = key;
    if (key !== null) playSfx(name);
  }, [key, name]);
}

/** How loud the crowd is: always there, more of it the closer the ball is to either goal, all of it for a shot. */
export function crowdLevel(state: Pick<MatchState, 'stage' | 'battleStep' | 'possession' | 'shootout'>): number | null {
  if (state.stage === 'shootout') return state.shootout?.step === 'kick' ? 1 : 0.8;
  if (state.stage !== 'play') return null;
  const near = state.possession.zone === 'opponent' ? 0.8 : state.possession.zone === 'centre' ? 0.45 : 0.3;
  return state.battleStep === 'outcome' ? Math.min(1, near + 0.2) : near;
}

/** The sound of one moment of a result, from this player's seat. */
export function cueSound(cue: ZoneCue, outcome: MatchState['outcome']): SoundName {
  if (cue === 'goal') return outcome?.kind === 'goal' && outcome.scorer === 'opponent' ? 'kickoffConceded' : 'kickoffGoal';
  return ({ kick: 'kick', save: 'kickoffSave', miss: 'kickoffMiss', tackle: 'kickoffTackle' } as const)[cue];
}

export function useZoneSounds(state: MatchState, { now, opponentAnswered, opponentGuessed, opponentTouch = null }: {
  now?: number;
  opponentAnswered: boolean;
  opponentGuessed: boolean;
  /** The category tile the other player has a finger on. */
  opponentTouch?: string | null;
}): { onCue: (cue: ZoneCue) => void } {
  const flat = useWebGL() === false;
  useEffect(() => {
    preloadSfx('whistle', 'kick', 'pass', 'kickoffRivalIn', 'kickoffTick', 'kickoffLock', 'kickoffGoal', 'kickoffConceded', 'kickoffSave', 'kickoffMiss', 'kickoffTackle');
    return () => setStadiumCrowd(null);
  }, []);
  const level = crowdLevel(state);
  useEffect(() => setStadiumCrowd(level), [level]);

  const mcq = state.battleStep === 'mcq' ? state.mcq : null;
  const numeric = state.battleStep === 'numeric' ? state.numeric : null;

  // The other player's moves, as they make them.
  const theirsIn = mcq && (opponentAnswered || mcq.answers.opponent !== null) ? `a${mcq.key}` : numeric && (opponentGuessed || numeric.guesses.opponent.value !== null) ? `g${numeric.key}` : null;
  useSoundOn(theirsIn, 'kickoffRivalIn');
  useSoundOn(numeric && numeric.guesses.player.value !== null ? numeric.key : null, 'kickoffLock');
  useSoundOn(opponentTouch, 'kickoffTick');

  // The last seconds tick while your answer is still out.
  const open = mcq && mcq.answers.player === null ? { at: mcq.deadline - (mcq.squeeze?.player ?? 0), from: mcq.startedAt } : numeric && numeric.guesses.player.value === null ? { at: numeric.deadline, from: numeric.startedAt } : null;
  const left = useZoneTime((t) => {
    if (!open || t < open.from) return null;
    const s = Math.ceil((open.at - t) / 1000);
    return s >= 1 && s <= LAST_SECONDS ? s : null;
  }, now);
  useSoundOn(left, 'kickoffTick');

  // (Refs: every update from the server is a new object, and must not restart a sound that is waiting its turn.)
  const outcomeKey = state.battleStep === 'outcome' && state.outcome ? `${state.stage}-${state.duelNo}` : null;
  const outcomeRef = useRef({ key: outcomeKey, outcome: state.outcome, from: state.outcomeFrom });
  useEffect(() => { outcomeRef.current = { key: outcomeKey, outcome: state.outcome, from: state.outcomeFrom }; }, [outcomeKey, state.outcome, state.outcomeFrom]);
  /** What this result has already sounded. */
  const played = useRef<{ key: string | null; cues: Set<ZoneCue> }>({ key: null, cues: new Set() });
  const onCue = useCallback((cue: ZoneCue) => {
    const { key, outcome } = outcomeRef.current;
    if (played.current.key !== key) played.current = { key, cues: new Set() };
    played.current.cues.add(cue);
    playSfx(cueSound(cue, outcome));
  }, []);

  // On the 2D pitch: the same, by the clock.
  const seen = useRef(outcomeKey);
  useEffect(() => {
    if (outcomeKey === seen.current) return;
    // (While the 3D scene plays it, it is not done here yet: the scene may give up halfway.)
    if (!flat && outcomeKey) return;
    seen.current = outcomeKey;
    const { outcome, from } = outcomeRef.current;
    if (!outcomeKey || !outcome) return;
    const shot = outcome.kind === 'goal' || from?.zone === 'opponent';
    const end: ZoneCue | null = outcome.kind === 'goal' ? 'goal' : shot ? (outcome.kind === 'bothWrong' ? 'miss' : 'save') : outcome.kind === 'turnover' ? 'tackle' : null;
    // (Only what the 3D scene had not sounded yet when it gave up.)
    const missing = (cue: ZoneCue) => played.current.key !== outcomeKey || !played.current.cues.has(cue);
    const timers = [
      ...(shot && missing('kick') ? [window.setTimeout(() => onCue('kick'), FLAT_KICK_MS)] : []),
      ...(end && missing(end) ? [window.setTimeout(() => onCue(end), end === 'tackle' ? FLAT_KICK_MS : FLAT_END_MS)] : []),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [outcomeKey, flat, onCue]);
  return { onCue };
}
