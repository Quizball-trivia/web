'use client';

/**
 * The old ranked's "+7": it pops on the answer you tapped, then flies to its player (the ranked quiz's own
 * flight, comet trail included) and rests on them a moment. A wrong answer's "+0" drops off the screen on the way.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarBattleFlightOverlay, FAILED_FLIGHT_TOTAL_MS, FLIGHT_TOTAL_MS, SOURCE_HOLD_S, type FlightSpec } from '@/features/possession/components/BarBattleFlightOverlay';
import { useZoneTime } from './zoneMatch.clock';
import type { Mcq } from './zoneMatch.machine';
import { pointsAtReveal, pointsAtTap } from './zoneMatch.points';
import type { ZoneSide } from './zoneMatch.rules';

export interface FlyingPoints {
  /** One flight per question and side. */
  key: string;
  points: number;
}

const SIDES = ['player', 'opponent'] as const;
/** The answers show, then the opponent's points leave theirs (ms). */
const THEIRS_AT = 200;
/** The number stays on the player this long after landing (ms). */
const REST_MS = 350;
/** The flight is placed by its text's top-left corner: half of a "+7" at the flight's own font size. */
const halfText = () => {
  const font = Math.min(64, Math.max(40, window.innerWidth * 0.07));
  return { x: font * 0.62, y: font * 0.5 };
};

const playerAt = (side: ZoneSide) => document.querySelector(`[data-pitch-avatar="${side}"]`)?.getBoundingClientRect() ?? null;

function flightOf(id: number, side: ZoneSide, points: number): FlightSpec | null {
  const panel = document.querySelector(`[data-zm-option-${side}]`);
  const index = panel?.getAttribute(`data-zm-option-${side}`);
  const from = panel?.querySelector(`[data-mcq-option-index="${index}"]`)?.getBoundingClientRect();
  const to = playerAt(side);
  if (!from || !to) return null;
  const half = halfText();
  return {
    id,
    side,
    points,
    failed: points === 0,
    source: { x: from.left + from.width / 2 - half.x, y: from.top + from.height / 2 - half.y },
    target: { x: to.left + to.width / 2 - half.x, y: to.top + to.height / 2 - half.y },
  };
}

/**
 * One flight. It is aimed as it leaves, while the camera may still be moving to the kick: what the player has moved by
 * since is added on the way, so the number always arrives on them.
 */
function Flight({ flight, onArrive }: { flight: FlightSpec; onArrive: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const flights = useMemo(() => [flight], [flight]);
  useEffect(() => {
    const aimed = playerAt(flight.side);
    if (!aimed) return;
    const [leaves, lands] = flight.failed ? [FAILED_FLIGHT_TOTAL_MS * 0.28, FAILED_FLIGHT_TOTAL_MS * 0.52] : [SOURCE_HOLD_S * 1000, FLIGHT_TOTAL_MS];
    const start = performance.now();
    let raf = 0;
    const follow = () => {
      raf = requestAnimationFrame(follow);
      const now = playerAt(flight.side);
      if (!now || !ref.current) return;
      const way = Math.min(1, Math.max(0, (performance.now() - start - leaves) / (lands - leaves)));
      ref.current.style.transform = `translate(${(now.left - aimed.left) * way}px, ${(now.top - aimed.top) * way}px)`;
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [flight]);
  return (
    <div ref={ref} className="pointer-events-none fixed inset-0 z-[60]">
      <BarBattleFlightOverlay flights={flights} onArrive={onArrive} />
    </div>
  );
}

/**
 * Each side's points for the question: yours settle with your tap, as its green or red does; theirs come once the answers
 * show (`revealAt`; null while they are hidden).
 */
export function useAnswerPoints(mcq: Mcq | null, opponentAnswered: boolean, revealAt: number | null, now?: number): Record<ZoneSide, FlyingPoints | null> {
  const key = mcq ? `${mcq.key}-${mcq.question.id}` : '';
  // Per tapped answer: a tap the server never got, or refused, takes its number back.
  const answer = mcq?.answers.player ?? null;
  const mineKey = `${key}-${answer}`;
  const tapped = mcq ? pointsAtTap(mcq, opponentAnswered) : null;
  const [settled, setSettled] = useState(tapped === null ? null : { key: mineKey, points: tapped });
  if (tapped !== null && settled?.key !== mineKey) setSettled({ key: mineKey, points: tapped });
  const flown = answer !== null && settled?.key === mineKey ? settled.points : null;
  const revealed = useZoneTime((t) => revealAt !== null && t >= revealAt + THEIRS_AT, now);
  const final = mcq && revealed ? pointsAtReveal(mcq, flown) : null;
  const mine = final ? final.player : flown;
  const theirs = final ? final.opponent : null;
  return useMemo(() => ({
    player: mine === null ? null : { key: mineKey, points: mine },
    opponent: theirs === null ? null : { key, points: theirs },
  }), [mine, theirs, key, mineKey]);
}

export function PointsFlight({ points }: { points: Record<ZoneSide, FlyingPoints | null> }) {
  const [flights, setFlights] = useState<FlightSpec[]>([]);
  // Only points arriving now fly: a screen that opens on them (a reconnect) stays quiet.
  const seen = useRef({ player: points.player?.key, opponent: points.opponent?.key });
  const nextId = useRef(1);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const launched: FlightSpec[] = [];
    for (const side of SIDES) {
      const at = points[side];
      if (!at || at.key === seen.current[side]) continue;
      seen.current[side] = at.key;
      const flight = flightOf(nextId.current, side, at.points);
      nextId.current += 1;
      if (flight) launched.push(flight);
    }
    if (launched.length > 0) queueMicrotask(() => setFlights((now) => [...now, ...launched]));
  }, [points]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  const land = useCallback((id: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      setFlights((now) => now.filter((f) => f.id !== id));
    }, REST_MS);
    timers.current.add(t);
  }, []);

  return flights.map((flight) => <Flight key={flight.id} flight={flight} onArrive={land} />);
}
