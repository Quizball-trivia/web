'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { SIDE_COLOR, other, useSceneLoop, type PropPoint, type Side } from '../stageApi';

/**
 * Games: who hits the buzzer first on each row, and what the late one does about it (throws his hands out at the dead
 * button, or gives up without kicking). The winner alternates: 2–1 you, then 2–1 the opponent.
 */
type Row = { first: Side; late?: 'sulk' | 'giveup' };
const GAMES: Row[][] = [
  [{ first: 'me' }, { first: 'rival', late: 'sulk' }, { first: 'me' }],
  [{ first: 'rival' }, { first: 'me', late: 'giveup' }, { first: 'rival', late: 'sulk' }],
];
const ROWS = 3;
const ROW_H = 0.11;
const rowY = (row: number) => 0.25 + row * 0.14;
/** Hidden answers: two blanks a row, of different lengths so the stack doesn't look ruled. */
const BLANKS: [number, number][] = [[38, 22], [26, 34], [44, 16]];
const BUZZER: PropPoint = { x: 0.5, y: 0.8 };

/**
 * Countdown: a stack of hidden answers over a big buzzer. A row lights up, one of you gets the idea and you both kick
 * at the buzzer from your spots; the first ball on it claims the row in his colour, the late one bounces off a dead
 * button (or he doesn't even try). Whoever claimed more celebrates.
 */
function CountdownProp({ api, running, reduced }: SceneProps) {
  const [claims, setClaims] = useState<Side[]>(reduced ? ['me', 'rival'] : []);
  const [active, setActive] = useState<number | null>(reduced ? 2 : null);
  const [press, setPress] = useState<{ side: Side | null; id: number } | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);
  const game = useRef(0);
  const presses = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const rows = GAMES[game.current % GAMES.length]!;
    setClaims([]);
    setWinner(null);
    const hit = (side: Side, live: boolean) => {
      presses.current += 1;
      setPress({ side: live ? side : null, id: presses.current });
    };
    for (let row = 0; row < ROWS; row += 1) {
      const { first, late: gag } = rows[row]!;
      const late = other(first);
      setActive(row);
      setPress(null);
      await a.wait(row === 0 ? 500 : 400);
      a.emote(first, '💡', 800);
      const firstShot = a.kick(first, BUZZER, { flightS: 0.55, arc: 0.3, shrink: 0.5 });
      await a.wait(gag === 'giveup' ? 300 : 180);
      const lateShot = gag === 'giveup' ? null : a.kick(late, BUZZER, { flightS: 0.65, arc: 0.35, shrink: 0.4, after: 'drop' });
      lateShot?.catch(() => {});
      await firstShot;
      hit(first, true);
      setClaims((c) => [...c, first]);
      setActive(null);
      a.emote(first, '!', 900);
      if (lateShot) {
        await lateShot;
        hit(late, false);
        a.emote(late, '?!', 900);
        if (gag === 'sulk') a.sulk(late, 900);
        await a.wait(550);
      } else {
        a.emote(late, '…', 1000);
        await a.act(late, 'facepalm', { ms: 900 });
      }
      a.ball(first, 'feet');
      a.ball(late, 'feet');
      await a.wait(200);
    }
    const mine = rows.filter((r) => r.first === 'me').length;
    const win: Side = mine * 2 > ROWS ? 'me' : 'rival';
    setWinner(win);
    void a.act(other(win), 'facepalm', { ms: 1500 });
    await a.celebrate(win);
    await a.wait(400);
    game.current += 1;
  });

  const score = (side: Side) => claims.filter((s) => s === side).length;
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[7%] border border-white/15 bg-stage-ink">
      {/* Score: yours, a stopwatch, theirs. */}
      <div className="absolute inset-x-[5%] top-[3.5%] flex h-[12%] items-center justify-between">
        {(['me', 'rival'] as const).map((side) => (
          <motion.span
            key={side}
            className={`grid h-full min-w-[22%] place-items-center rounded-full font-poppins text-[min(4.4cqw,1.3rem)] font-black tabular-nums text-white ${side === 'rival' ? 'order-3' : ''}`}
            style={{ background: SIDE_COLOR[side] }}
            animate={{ scale: winner === side ? [1, 1.25, 1.1] : 1, opacity: winner && winner !== side ? 0.45 : 1 }}
            transition={{ duration: 0.45 }}
          >
            <motion.span key={score(side)} initial={{ y: -6, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
              {score(side)}
            </motion.span>
          </motion.span>
        ))}
        <svg viewBox="-12 -13 24 26" className="order-2 h-[80%]" aria-hidden>
          <rect x={-3} y={-13} width={6} height={3} rx={1} fill="rgba(255,255,255,0.6)" />
          <circle r={10} cy={2} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} />
          {/* The clear circle centres the hand's box on the hub, so it turns about it. */}
          <motion.g
            animate={running ? { rotate: 360 } : { rotate: 0 }}
            transition={running ? { repeat: Infinity, duration: 2, ease: 'linear' } : { duration: 0 }}
          >
            <circle cy={2} r={10} fill="none" />
            <line x1={0} y1={2} x2={0} y2={-5} stroke="#FFE500" strokeWidth={2.5} strokeLinecap="round" />
          </motion.g>
        </svg>
      </div>
      {Array.from({ length: ROWS }, (_, row) => {
        const owner = claims[row];
        const lit = active === row;
        return (
          <motion.div
            key={row}
            className="absolute inset-x-[5%] flex items-center gap-[4%] overflow-hidden rounded-[0.6rem] border-2 bg-stage-panel px-[4%]"
            style={{ top: `${(rowY(row) - ROW_H / 2) * 100}%`, height: `${ROW_H * 100}%` }}
            initial={false}
            animate={{ borderColor: lit ? '#FFE500' : owner ? SIDE_COLOR[owner] : 'rgba(255,255,255,0.12)' }}
            transition={{ duration: 0.3 }}
          >
            <AnimatePresence>
              {owner && (
                <motion.div
                  key="fill"
                  className="absolute inset-0"
                  style={{ background: SIDE_COLOR[owner], originX: owner === 'me' ? 0 : 1 }}
                  initial={{ scaleX: 0, opacity: 1 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>
            {lit && running && (
              <motion.div
                className="absolute inset-0 bg-brand-yellow"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.05, 0.22, 0.05] }}
                transition={{ repeat: Infinity, duration: 0.7 }}
              />
            )}
            <span className="relative font-poppins text-[min(3.2cqw,0.95rem)] font-black tabular-nums text-white/70">{row + 1}</span>
            {BLANKS[row]!.map((w, i) => (
              <span key={i} className={`relative h-[22%] rounded-full ${owner ? 'bg-white/85' : 'bg-white/15'}`} style={{ width: `${w}%` }} />
            ))}
            <AnimatePresence>
              {owner && (
                <motion.span
                  key="tick"
                  className="relative ml-auto font-poppins text-[min(3.8cqw,1.1rem)] font-black leading-none text-white"
                  initial={{ scale: 0, rotate: -40, opacity: 1 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 16, delay: 0.12 }}
                >
                  ✓
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
      {/* The buzzer: a dome on a plinth; a slap squashes it and, if it still counts, rings it in the slapper's colour. */}
      <div
        className="absolute aspect-[2/1] w-[34%] -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${BUZZER.x * 100}%`, top: `${BUZZER.y * 100}%` }}
      >
        <AnimatePresence>
          {press?.side && (
            <motion.span
              key={press.id}
              className="absolute left-1/2 top-[38%] aspect-square w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px]"
              style={{ borderColor: SIDE_COLOR[press.side] }}
              initial={{ scale: 0.4, opacity: 1 }}
              animate={{ scale: 1.4, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          )}
        </AnimatePresence>
        <motion.div
          key={press?.id ?? 0}
          className="absolute inset-x-[14%] bottom-[34%] top-0 rounded-t-full border-2 border-white/25"
          style={{ originY: 1, background: press?.side ? SIDE_COLOR[press.side] : '#E9ECF3', boxShadow: press?.side ? `0 0 18px ${SIDE_COLOR[press.side]}` : undefined }}
          initial={press ? { scaleY: 0.55 } : false}
          animate={{ scaleY: 1 }}
          transition={{ type: 'spring', stiffness: 520, damping: 14 }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[40%] rounded-[40%] border border-white/15 bg-stage-panel shadow-[0_6px_14px_rgba(0,0,0,.5)]" />
      </div>
    </div>
  );
}

export const countdownScene: SearchScene = { Prop: CountdownProp };
