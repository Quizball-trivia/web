'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, SIDES, other, useSceneLoop, type Side } from '../stageApi';

const RUNGS = 10;
const LIVES = 3;

/** A header at the ladder: who heads it (the other one feeds him), and whether it goes in. */
interface Turn {
  by: Side;
  ok: boolean;
}
const hit = (by: Side): Turn => ({ by, ok: true });
const bad = (by: Side): Turn => ({ by, ok: false });
/**
 * Games in two halves (one loop pass each), the scorers taking turns: each half lights five rungs. You win the first
 * 6–4 (he heads two wide), he wins the second 6–4.
 */
const GAMES: Turn[][][] = [
  [
    [hit('me'), hit('rival'), hit('me'), bad('rival'), hit('me'), hit('rival')],
    [hit('me'), bad('rival'), hit('me'), hit('rival'), hit('me'), hit('rival')],
  ],
  [
    [hit('rival'), hit('me'), hit('rival'), bad('me'), hit('rival'), hit('me')],
    [hit('rival'), hit('me'), hit('rival'), bad('me'), hit('rival'), hit('me')],
  ],
];

/** Rung k counts from the bottom (k 0 is the number 10), as shares of the prop. */
const TOP = 0.045;
const STEP = 0.091;
const RUNG_H = 0.074;
const rungTop = (k: number) => TOP + (RUNGS - 1 - k) * STEP;
const rungPoint = (k: number) => ({ x: 0.5, y: rungTop(k) + RUNG_H / 2 });
/** A bad header flies wide of the ladder, past the far rail. */
const missPoint = (k: number, side: Side) => ({ x: side === 'me' ? 0.87 : 0.13, y: rungTop(k) });

type Lit = (Side | null)[];
const EMPTY: Lit = Array<Side | null>(RUNGS).fill(null);
const FULL_LIVES: Record<Side, number> = { me: LIVES, rival: LIVES };

/**
 * Tenable: a top-10 ladder, 10 at the bottom to 1 at the top. One of you flicks the ball up and heads it across, the
 * other heads it at the next rung, which lights in his colour; a bad header flies wide, he holds his head, and it
 * costs a life light. Ladder full: the winner's own celebration, the loser's facepalm, and the ladder goes dark.
 */
function TenableProp({ api, running, reduced }: SceneProps) {
  const [lit, setLit] = useState<Lit>(() => (reduced ? ['me', 'rival', 'me', 'me', 'rival', null, null, null, null, null] : EMPTY));
  const [lives, setLives] = useState<Record<Side, number>>(() => (reduced ? { me: 3, rival: 2 } : FULL_LIVES));
  const [miss, setMiss] = useState<{ id: number; k: number; side: Side } | null>(null);
  // Only ever counts up: each change replays the shake (keyframes differ by parity).
  const [shake, setShake] = useState<Record<Side, number>>({ me: 0, rival: 0 });
  const [winner, setWinner] = useState<Side | 'both' | null>(null);
  const at = useRef({ game: 0, half: 0, next: 0, hits: { me: 0, rival: 0 } });

  useSceneLoop(api, running, async (a) => {
    const now = at.current;
    const halves = GAMES[now.game % GAMES.length]!;
    if (now.half === 0) {
      now.next = 0;
      now.hits = { me: 0, rival: 0 };
      setLit(EMPTY);
      setLives(FULL_LIVES);
      setWinner(null);
    }
    setMiss(null);
    const turns = halves[now.half]!;
    for (let i = 0; i < turns.length && now.next < RUNGS; i += 1) {
      const { by, ok } = turns[i]!;
      const feeder = other(by);
      await a.wait(i === 0 ? 550 : 480);
      await a.kick(feeder, { head: by }, { style: 'header', flightS: 0.72, arc: 0.55, shrink: 0 });
      const k = now.next;
      if (ok) {
        await a.kick(by, rungPoint(k), { style: 'header', fromHead: true, flightS: 0.62, shrink: 0.45 });
        now.next += 1;
        now.hits[by] += 1;
        setLit((l) => l.map((s, j) => (j === k ? by : s)));
        if (k === RUNGS - 1) a.emote(by, '★', 1000);
        else if (k === 4) a.emote(by, '!!', 800);
      } else {
        const header = a.kick(by, missPoint(k, by), { style: 'header', fromHead: true, flightS: 0.62, shrink: 0.3, after: 'drop' });
        header.catch(() => {});
        // Off his head wrong and wide: hands to his head as it flies off.
        await a.wait(260);
        a.emote(by, '✕', 1100);
        const down = a.act(by, 'facepalm', { ms: 1300 });
        down.catch(() => {});
        await header;
        setMiss({ id: now.game * 100 + now.half * 10 + i, k, side: by });
        setLives((l) => ({ ...l, [by]: l[by] - 1 }));
        setShake((s) => ({ ...s, [by]: s[by] + 1 }));
        void a.act(feeder, 'clap', { ms: 900 });
        await down;
      }
    }
    await a.wait(300);
    now.half += 1;
    if (now.half < halves.length) return;
    // Advance before the cancellable ending so a restart always has a valid half.
    now.game += 1;
    now.half = 0;
    const top: Side | 'both' = now.hits.me === now.hits.rival ? 'both' : now.hits.me > now.hits.rival ? 'me' : 'rival';
    setWinner(top);
    if (top === 'both') a.cheer('both', 1500);
    else {
      void a.act(other(top), 'facepalm', { ms: 1500 });
      await a.celebrate(top);
    }
    await a.wait(500);
    setLit(EMPTY);
    setLives(FULL_LIVES);
    setWinner(null);
    await a.wait(450);
  });

  const count = (side: Side) => lit.filter((s) => s === side).length;
  const nextRung = running && !winner ? lit.indexOf(null) : -1;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[6%] border border-white/10 bg-stage-ink">
      {/* The rails. */}
      {['left-[22%]', 'right-[22%]'].map((pos) => (
        <div key={pos} className={`absolute ${pos} top-[2.5%] bottom-[2.5%] w-[1.6%] rounded-full bg-white/15`} />
      ))}
      {lit.map((side, k) => {
        const dim = winner && winner !== 'both' && side && side !== winner;
        return (
          <motion.div
            key={k}
            className="absolute left-[24.5%] right-[24.5%] flex items-center overflow-hidden rounded-full border bg-stage-panel"
            style={{ top: `${rungTop(k) * 100}%`, height: `${RUNG_H * 100}%` }}
            initial={false}
            animate={{
              scale: side ? [1, 1.14, 1] : 1,
              borderColor: side ? SIDE_COLOR[side] : k === nextRung ? 'rgba(255,229,0,0.55)' : 'rgba(255,255,255,0.15)',
            }}
            transition={{ duration: 0.35 }}
          >
            <AnimatePresence>
              {side && (
                <motion.div
                  key={side}
                  className="absolute inset-0"
                  style={{ background: SIDE_COLOR[side], originX: 0 }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1, opacity: dim ? 0.35 : 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.25, delay: (RUNGS - k) * 0.025 } }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>
            <span
              className={`relative w-full text-center font-poppins text-[min(2.6cqw,0.75rem)] font-black leading-none tabular-nums ${side ? 'text-white' : 'text-white/45'}`}
            >
              {RUNGS - k}
            </span>
          </motion.div>
        );
      })}
      {/* The rung that just lit sends a ring out. */}
      {!reduced &&
        lit.map((side, k) =>
          side ? (
            <motion.div
              key={`${k}-${side}`}
              className="pointer-events-none absolute left-[24.5%] right-[24.5%] rounded-full border-2"
              style={{ top: `${rungTop(k) * 100}%`, height: `${RUNG_H * 100}%`, borderColor: SIDE_COLOR[side] }}
              initial={{ opacity: 0.9, scale: 1 }}
              animate={{ opacity: 0, scale: 1.25 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
          ) : null,
        )}
      <AnimatePresence>
        {miss && (
          <motion.span
            key={miss.id}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-poppins text-[min(5cqw,1.4rem)] font-black leading-none"
            style={{ left: '50%', top: `${(rungTop(miss.k) + RUNG_H / 2) * 100}%`, color: SIDE_COLOR[miss.side] }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.2, 1, 1] }}
            transition={{ duration: 0.9, times: [0, 0.2, 0.7, 1] }}
          >
            ✕
          </motion.span>
        )}
      </AnimatePresence>
      {SIDES.map((side) => (
        <motion.div
          key={side}
          className={`absolute bottom-[4%] ${side === 'me' ? 'left-[3%]' : 'right-[3%]'} flex w-[16%] flex-col items-center gap-[min(1.2cqw,0.35rem)]`}
          initial={false}
          animate={{ x: shake[side] % 2 ? [0, -5, 5, -3, 3, 0] : [0, 5, -5, 3, -3, 0] }}
          transition={{ duration: 0.4 }}
        >
          {/* Rungs won so far. */}
          <motion.span
            key={count(side)}
            className="mb-[min(1cqw,0.3rem)] font-poppins text-[min(4.4cqw,1.25rem)] font-black leading-none tabular-nums"
            style={{ color: SIDE_COLOR[side] }}
            initial={{ scale: 1.5, opacity: 0.4 }}
            animate={{ scale: winner === side || winner === 'both' ? 1.3 : 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 14 }}
          >
            {count(side)}
          </motion.span>
          {Array.from({ length: LIVES }, (_, i) => {
            const on = i >= LIVES - lives[side];
            return (
              <motion.span
                key={i}
                className="size-[min(2.8cqw,0.8rem)] rounded-full border-2"
                style={{ borderColor: SIDE_COLOR[side] }}
                initial={false}
                animate={{
                  backgroundColor: on ? SIDE_COLOR[side] : 'rgba(0,0,0,0)',
                  boxShadow: on ? `0 0 8px ${SIDE_COLOR[side]}` : '0 0 0px rgba(0,0,0,0)',
                  opacity: on ? 1 : 0.35,
                  scale: on ? 1 : [1.6, 0.8],
                }}
                transition={{ duration: 0.3 }}
              />
            );
          })}
        </motion.div>
      ))}
    </div>
  );
}

export const tenableScene: SearchScene = { Prop: TenableProp };
