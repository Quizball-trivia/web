'use client';

/**
 * Runs the warm-up rally (rallyPlays) on the search screen's two cards: each side's part on its cue, the next play
 * once this one has landed, and the ball's flights across the gap on an overlay over the pair.
 */

import { useEffect, useState } from 'react';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { FutReaction } from '../ZoneMatchFutCard';
import { FUT_CUTOUT_AREA, Prop, duetAnchorPoint, duetArtScale, toReaction } from '../duets/DuetStage';
import type { DuetAnchor } from '../zoneMatch.duets';
import { RALLY, rallyPlayLength, type RallyPlay } from './rallyPlays';

/** A breath between plays (s). */
const PAUSE = 0.45;
const IDLE: Record<DuelSide, FutReaction | null> = { player: null, opponent: null };

export type LivePlay = RallyPlay & { key: number };

/** The rally while `active`: what each card plays now, and the play in progress (for its flights). */
export function useRally(active: boolean): { reactions: Record<DuelSide, FutReaction | null>; play: LivePlay | null } {
  const [step, setStep] = useState(0);
  const [reactions, setReactions] = useState(IDLE);
  useEffect(() => {
    if (!active) return;
    const play = RALLY[step % RALLY.length];
    const rival: DuelSide = play.owner === 'player' ? 'opponent' : 'player';
    const parts: [DuelSide, (typeof play.duet)['owner']][] = [
      [play.owner, play.duet.owner],
      [rival, play.duet.rival],
    ];
    const timers = parts.map(([side, actor], i) =>
      window.setTimeout(() => setReactions((r) => ({ ...r, [side]: toReaction(actor, step * 10 + i + 1, true) })), 20 + actor.at * 1000),
    );
    timers.push(window.setTimeout(() => setStep((s) => s + 1), (rallyPlayLength(play) + PAUSE) * 1000));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [active, step]);
  return active ? { reactions, play: { ...RALLY[step % RALLY.length], key: step + 1 } } : { reactions: IDLE, play: null };
}

/** The ball's flights between two cards `width` wide, `gap` apart (laid over them, same box). */
export function RallyFlights({ play, width, gap }: { play: LivePlay | null; width: number; gap: number }) {
  if (!play) return null;
  const point = (a: DuetAnchor) => duetAnchorPoint(a, play.owner, width, gap, FUT_CUTOUT_AREA);
  const scale = duetArtScale(width);
  return (
    <div key={play.key} className="pointer-events-none absolute inset-0" style={{ zIndex: 20 }}>
      {play.duet.props.map((prop, i) => (
        <Prop key={i} prop={prop} point={point} scale={scale} />
      ))}
    </div>
  );
}
