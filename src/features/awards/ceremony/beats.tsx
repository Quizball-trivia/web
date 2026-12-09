'use client';

/**
 * Each completion award's own beat (COMPLETION-AWARDS-DESIGN §3, 0.6–3.5 s of the unlock): it plays inside the stage
 * and ends where the card will be sewn. The album's beats (Page Complete, Collector, Holo Me) are in album.tsx: they
 * read the real sticker art at runtime. Flat colour, no glows.
 */

import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type TargetAndTransition, type Transition } from 'motion/react';
import { DEMO_PROGRESS, GOAT_GAMES, type GoatGame } from '@/features/awards/catalog';
import { DayBandOnSleeve, FRAME_WINDOW, ItemIcon, LockerDoor, LockerSwing, Seal100, StatueAtGate, WovenTitleLabel, TAG_FAMILIES } from '@/features/awards/art/completion';
import { SASH_C } from '@/features/awards/art/completion/frames';
import { MarbleSeal } from '@/features/awards/art/completion/marks';
import { STADIUM_BY_ID } from '@/features/stadiums/catalog';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { cn } from '@/lib/utils';
import { LOCKER_SLOTS } from '../profile/data';
import { GameItem, GoatStamp } from './art';
import { YouFigure, type You } from './figure';
import { DEMO_PINS, DEMO_SASH, MomentCard, Pin, STAGE_CARD_W, Slam, useSteps } from './kit';

const gameOf = (g: GoatGame) => GOAT_GAMES.find((x) => x.id === g)!;

/** A centred column in the stage. */
function Center({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('absolute inset-0 flex flex-col items-center justify-center px-4', className)}>{children}</div>;
}

function Caption({ top, bottom, color = '#FFFFFF' }: { top: string; bottom?: string; color?: string }) {
  return (
    <motion.div className="mt-4 text-center" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
      <p className="text-[18px] font-extrabold uppercase leading-tight" style={{ color }}>
        {top}
      </p>
      {bottom && <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">{bottom}</p>}
    </motion.div>
  );
}

/** The stage card's box (card units: 1 unit = 0.5 cqw). */
function CardBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('@container relative aspect-[200/320]', className)} style={{ width: STAGE_CARD_W }}>
      {children}
    </div>
  );
}

const u = (x: number, of: number) => `${((x / of) * 100).toFixed(3)}%`;

/* ── GOAT: the item lands on the game's own board, then the GOAT stamp hits the tile ─────────────────────────── */

type Action = 'stick' | 'click' | 'slide' | 'place' | 'plant' | 'drop' | 'press' | 'join' | 'glide' | 'snap';
/** Where each game's item lands on its board (% of the board) and how it gets there. */
const LANDING: Record<GoatGame, { x: number; y: number; s: number; action: Action }> = {
  'darts-501': { x: 50, y: 50, s: 46, action: 'stick' },
  'tic-tac-toe': { x: 50, y: 50, s: 28, action: 'place' },
  tenable: { x: 50, y: 84, s: 24, action: 'slide' },
  'what-minute': { x: 50, y: 50, s: 40, action: 'click' },
  minesweeper: { x: 62, y: 38, s: 28, action: 'plant' },
  'quiz-match': { x: 80, y: 61, s: 20, action: 'press' },
  'football-draft': { x: 50, y: 24, s: 22, action: 'drop' },
  'played-for-both': { x: 50, y: 45, s: 22, action: 'join' },
  'closest-wins': { x: 58, y: 50, s: 20, action: 'glide' },
  'name-chain': { x: 75, y: 75, s: 22, action: 'snap' },
};

const ACTION: Record<Action, { initial: TargetAndTransition; animate: TargetAndTransition; transition: Transition }> = {
  stick: { initial: { x: '160%', y: '-90%', rotate: -30, opacity: 0 }, animate: { x: 0, y: 0, rotate: [-30, 0, 7, -4, 2, 0], opacity: 1 }, transition: { duration: 0.8, times: [0, 0.38, 0.55, 0.7, 0.85, 1], ease: 'easeOut', opacity: { duration: 0.05 } } },
  click: { initial: { y: '-140%', opacity: 0 }, animate: { y: 0, opacity: 1, scale: [1, 1, 0.9, 1.06, 1] }, transition: { duration: 0.9, times: [0, 0.4, 0.6, 0.8, 1], y: { type: 'spring', stiffness: 420, damping: 22 }, opacity: { duration: 0.05 } } },
  slide: { initial: { x: '-260%', opacity: 0 }, animate: { x: 0, opacity: 1 }, transition: { type: 'spring', stiffness: 300, damping: 24, opacity: { duration: 0.05 } } },
  place: { initial: { scale: 2.2, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: 'spring', stiffness: 520, damping: 24 } },
  plant: { initial: { y: '-160%', rotate: -40, opacity: 0 }, animate: { y: 0, rotate: [-40, 8, 0], opacity: 1 }, transition: { duration: 0.55, ease: 'easeOut', opacity: { duration: 0.05 } } },
  drop: { initial: { y: '-160%', opacity: 0 }, animate: { y: 0, opacity: 1, scaleY: [1, 1, 0.82, 1], scaleX: [1, 1, 1.12, 1] }, transition: { duration: 0.6, times: [0, 0.55, 0.75, 1], y: { type: 'spring', stiffness: 360, damping: 18 }, opacity: { duration: 0.05 } } },
  press: { initial: { scale: 1.8, y: '-60%', opacity: 0 }, animate: { scale: [1.8, 1, 0.78, 1], y: 0, opacity: 1 }, transition: { duration: 0.6, times: [0, 0.5, 0.7, 1], ease: 'easeOut', opacity: { duration: 0.05 } } },
  join: { initial: { scale: 0, rotate: -120, opacity: 0 }, animate: { scale: [0, 1.25, 1], rotate: 0, opacity: 1 }, transition: { duration: 0.55, times: [0, 0.7, 1], ease: 'easeOut', opacity: { duration: 0.05 } } },
  glide: { initial: { x: '-320%', opacity: 0 }, animate: { x: ['-320%', '22%', '0%'], opacity: 1 }, transition: { duration: 0.85, times: [0, 0.7, 1], ease: [0.2, 0.7, 0.3, 1], opacity: { duration: 0.05 } } },
  snap: { initial: { x: '220%', rotate: 40, opacity: 0 }, animate: { x: ['220%', '-10%', '0%'], rotate: [40, -8, 0], opacity: 1 }, transition: { duration: 0.55, times: [0, 0.7, 1], ease: 'easeOut', opacity: { duration: 0.05 } } },
};

export function GoatBeat({ game }: { game: GoatGame }) {
  const step = useSteps([120, 1400, 1750]);
  const g = gameOf(game);
  const land = LANDING[game];
  const a = ACTION[land.action];
  return (
    <Center>
      <div className="relative aspect-square" style={{ width: 'min(64vw, 260px, calc(100dvh - 420px))' }} data-goat-board={game}>
        <div className="absolute inset-0 overflow-hidden rounded-[18px]">
          <GameBoard game={game} ticking={step >= 1} />
        </div>
        {step >= 1 && (
          <motion.div className="absolute" style={{ left: `${land.x - land.s / 2}%`, top: `${land.y - land.s / 2}%`, width: `${land.s}%`, aspectRatio: '1' }} initial={a.initial} animate={a.animate} transition={a.transition} data-goat-item-landed>
            <GameItem game={game} />
          </motion.div>
        )}
        {step >= 2 && (
          <Slam className="absolute -bottom-[9%] -right-[9%] aspect-square w-[42%] text-[14px]" rotate={-12}>
            <GoatStamp bottom={g.name} className="size-full rounded-full bg-[#070D1F]" />
          </Slam>
        )}
      </div>
      <div className="h-16">{step >= 3 && <Caption top={g.item} bottom={`${g.name} · GOAT · S3`} color="#F1CB70" />}</div>
    </Center>
  );
}

function wedge(r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
}

/** Each game's board, flat (200 × 200). */
function GameBoard({ game, ticking }: { game: GoatGame; ticking: boolean }) {
  const bg = <rect width="200" height="200" fill="#13224D" />;
  let art: ReactNode = null;
  switch (game) {
    case 'darts-501': {
      const n = 20;
      const step = (Math.PI * 2) / n;
      art = (
        <>
          <circle cx="100" cy="100" r="90" fill="#0D0F14" />
          {Array.from({ length: n }, (_, i) => {
            const [a0, a1] = [i * step - Math.PI / 2 - step / 2, (i + 1) * step - Math.PI / 2 - step / 2];
            const dark = i % 2 === 0;
            return (
              <g key={i}>
                <path d={wedge(10, 76, a0, a1)} fill={dark ? '#1C1F26' : '#EFE6CE'} />
                <path d={wedge(68, 76, a0, a1)} fill={dark ? '#C8312F' : '#2E8B4E'} />
                <path d={wedge(40, 46, a0, a1)} fill={dark ? '#C8312F' : '#2E8B4E'} />
              </g>
            );
          })}
          <circle cx="100" cy="100" r="10" fill="#2E8B4E" />
          <circle cx="100" cy="100" r="5" fill="#C8312F" />
        </>
      );
      break;
    }
    case 'tic-tac-toe':
      art = (
        <>
          <path d="M80 24 V176 M120 24 V176 M24 80 H176 M24 120 H176" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
          <path d="M38 38 L66 66 M66 38 L38 66 M134 134 L162 162 M162 134 L134 162" stroke="#1CB0F6" strokeWidth="7" strokeLinecap="round" />
          <circle cx="148" cy="52" r="15" fill="none" stroke="#FB3101" strokeWidth="7" />
          <circle cx="52" cy="148" r="15" fill="none" stroke="#FB3101" strokeWidth="7" />
        </>
      );
      break;
    case 'tenable':
      art = (
        <>
          {Array.from({ length: 10 }, (_, i) => (
            <g key={i}>
              <text x="30" y={29 + i * 15} textAnchor="end" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize="9" fill="#FFFFFF" fillOpacity="0.5">
                {i + 1}
              </text>
              {i < 9 ? <rect x="36" y={20 + i * 15} width="134" height="11" rx="3" fill="#24335F" /> : <rect x="36" y={20 + i * 15} width="134" height="11" rx="3" fill="none" stroke="#F1CB70" strokeWidth="1.4" strokeDasharray="4 3" />}
            </g>
          ))}
        </>
      );
      break;
    case 'what-minute':
      art = (
        <>
          <circle cx="100" cy="100" r="82" fill="#F3EBD6" />
          {Array.from({ length: 60 }, (_, i) => {
            const a = (i / 60) * Math.PI * 2;
            const r0 = i % 15 === 0 ? 66 : i % 5 === 0 ? 70 : 74;
            return <line key={i} x1={100 + Math.cos(a) * r0} y1={100 + Math.sin(a) * r0} x2={100 + Math.cos(a) * 78} y2={100 + Math.sin(a) * 78} stroke="#13224D" strokeWidth={i % 5 === 0 ? 2.4 : 1} />;
          })}
          <motion.line x1="100" y1="100" x2="100" y2="30" stroke="#D93A3A" strokeWidth="3" strokeLinecap="round" style={{ transformOrigin: '100px 100px', transformBox: 'view-box' }} initial={{ rotate: 0 }} animate={ticking ? { rotate: 306 } : { rotate: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.3, 1] }} />
        </>
      );
      break;
    case 'minesweeper':
      art = (
        <>
          {Array.from({ length: 36 }, (_, i) => {
            const [c, r] = [i % 6, Math.floor(i / 6)];
            const open = (c + r * 2) % 3 !== 0;
            return <rect key={i} x={22 + c * 26.5} y={22 + r * 26.5} width="24" height="24" rx="3" fill={open ? '#1B2D60' : '#3A5BA8'} />;
          })}
          {[
            [1, 2, '1'],
            [2, 4, '2'],
            [4, 1, '1'],
            [3, 3, '3'],
          ].map(([c, r, t]) => (
            <text key={`${c}${r}`} x={22 + Number(c) * 26.5 + 12} y={22 + Number(r) * 26.5 + 17} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="13" fill="#F1CB70">
              {t}
            </text>
          ))}
        </>
      );
      break;
    case 'quiz-match':
      // A question card and four answers; yours lights up as the item presses it.
      art = (
        <>
          <rect x="24" y="20" width="152" height="52" rx="8" fill="#F3EBD6" />
          <rect x="38" y="36" width="112" height="6" rx="3" fill="#13224D" fillOpacity="0.35" />
          <rect x="38" y="50" width="76" height="6" rx="3" fill="#13224D" fillOpacity="0.35" />
          {['A', 'B', 'C', 'D'].map((l, i) => (
            <g key={l}>
              <motion.rect x="24" y={84 + i * 26} width="152" height="20" rx="6" initial={false} animate={{ fill: ticking && i === 1 ? '#2E9E5B' : '#24335F' }} transition={{ delay: 0.35, duration: 0.15 }} />
              <text x="36" y={98 + i * 26} fontFamily="Poppins, sans-serif" fontWeight={900} fontSize="10" fill="#FFFFFF" fillOpacity="0.75">
                {l}
              </text>
              <rect x="52" y={91 + i * 26} width={[70, 84, 58, 76][i]} height="6" rx="3" fill="#FFFFFF" fillOpacity="0.22" />
            </g>
          ))}
        </>
      );
      break;
    case 'football-draft':
      // Your eleven on a half pitch; the last slot, up front, is empty until the item drops in.
      art = (
        <>
          <rect x="14" y="14" width="172" height="172" rx="8" fill="#2B7A3D" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="14" y={14 + i * 43} width="172" height="21.5" fill="#348B48" />
          ))}
          <path d="M60 186 V160 H140 V186" fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />
          {[[100, 172], [40, 140], [80, 144], [120, 144], [160, 140], [55, 102], [100, 96], [145, 102], [48, 62], [152, 62]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="9" fill="#F3EBD6" stroke="#13224D" strokeWidth="2" />
          ))}
          <circle cx="100" cy="48" r="11" fill="none" stroke="#F1CB70" strokeWidth="2" strokeDasharray="4 3" />
        </>
      );
      break;
    case 'played-for-both':
      // Two club shields, joined in the middle by the one player who wore both shirts.
      art = (
        <>
          {[
            { x: 22, fill: '#C8312F' },
            { x: 118, fill: '#1C6FD1' },
          ].map((c) => (
            <g key={c.x}>
              <path d={`M${c.x} 52 H${c.x + 60} V96 Q${c.x + 60} 124 ${c.x + 30} 138 Q${c.x} 124 ${c.x} 96 Z`} fill={c.fill} />
              <path d={`M${c.x + 14} 70 H${c.x + 46} M${c.x + 14} 84 H${c.x + 46}`} stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
            </g>
          ))}
          <motion.path d="M82 90 H118" stroke="#F1CB70" strokeWidth="3" strokeDasharray="5 4" initial={false} animate={{ pathLength: ticking ? 1 : 0.2 }} transition={{ delay: 0.3, duration: 0.3 }} />
          <rect x="40" y="156" width="120" height="10" rx="5" fill="#24335F" />
        </>
      );
      break;
    case 'closest-wins':
      // A number line with the hidden target; your guess glides in and stops right beside it.
      art = (
        <>
          <rect x="44" y="28" width="112" height="44" rx="8" fill="#24335F" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={56 + i * 32} y="38" width="24" height="24" rx="4" fill="#13224D" />
          ))}
          <path d="M20 124 H180" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${20 + i * 20} ${i % 2 === 0 ? 114 : 118} V130`} stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" />
          ))}
          <motion.path d="M124 142 L131 154 H117 Z" fill="#F1CB70" initial={false} animate={{ opacity: ticking ? 1 : 0 }} transition={{ delay: 0.75, duration: 0.15 }} />
        </>
      );
      break;
    case 'name-chain':
      // Linked pills, each one hooked to the last; the item snaps into the final open link.
      art = (
        <>
          {[[36, 52], [100, 52], [164, 52], [68, 108], [132, 108]].map(([x, y], i, all) => {
            const next = all[i + 1];
            return (
              <g key={`${x}-${y}`}>
                {next && <path d={`M${x} ${y} L${next[0]} ${next[1]}`} stroke="#F1CB70" strokeOpacity="0.6" strokeWidth="3" />}
                <rect x={x! - 24} y={y! - 12} width="48" height="24" rx="12" fill="#24335F" />
                <rect x={x! - 14} y={y! - 3} width="28" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.3" />
              </g>
            );
          })}
          <path d="M132 108 L150 150" stroke="#F1CB70" strokeOpacity="0.6" strokeWidth="3" />
          <rect x="126" y="138" width="48" height="24" rx="12" fill="none" stroke="#F1CB70" strokeWidth="2" strokeDasharray="5 4" />
        </>
      );
      break;
  }
  return (
    <svg viewBox="0 0 200 200" className="size-full" aria-hidden>
      {bg}
      {art}
    </svg>
  );
}

/* ── Treble: three game tiles slide in, weave into the sash, the sash wraps the card ─────────────────────────── */

/** SashFrame's band i fills between the lines x + y = SASH_C[i] and SASH_C[i + 1], running up at 45° to the right. */
const SASH_DEG = -45;
/** Band i's centre (the point of its middle line nearest the card's centre) and its width, in card units. */
function bandOf(i: number) {
  const c = (SASH_C[i]! + SASH_C[i + 1]!) / 2;
  const d = (c - 260) / 2;
  return { cx: 100 + d, cy: 160 + d, w: (SASH_C[i + 1]! - SASH_C[i]!) / Math.SQRT2 };
}

export function TrebleBeat({ you }: { you: You }) {
  const step = useSteps([950, 1550, 2500]);
  const woven = step >= 1;
  const wrapped = step >= 2;
  const from = [{ x: -420, y: 0 }, { x: 0, y: 420 }, { x: 420, y: 0 }];
  return (
    <Center>
      <CardBox>
        {wrapped && (
          <motion.div className="absolute inset-0" initial={{ clipPath: 'circle(0% at 88% 74%)' }} animate={{ clipPath: 'circle(130% at 88% 74%)' }} transition={{ duration: 0.65, ease: [0.3, 0, 0.2, 1] }}>
            <MomentCard kind="sash" you={you} tag={0} />
          </motion.div>
        )}
        <AnimatePresence>
          {!(wrapped && step >= 3) &&
            DEMO_SASH.map((b, i) => {
              const { cx, cy, w } = bandOf(i);
              const tile = { left: `${20 + i * 30}%`, top: '42%', width: '28%', height: '17.5%', rotate: 0, borderRadius: '14%' };
              const band = { left: u(cx, 200), top: u(cy, 320), width: '190%', height: u(w + 0.6, 320), rotate: SASH_DEG, borderRadius: '0%' };
              return (
                <motion.div key={b.game} className="absolute inset-0 overflow-hidden" initial={{ x: from[i]!.x, y: from[i]!.y, opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ delay: i * 0.16, type: 'spring', stiffness: 260, damping: 24, opacity: { delay: i * 0.16, duration: 0.05 } }} data-treble-tile={b.game}>
                  <motion.div className="absolute grid place-items-center overflow-hidden" style={{ x: '-50%', y: '-50%', backgroundColor: b.color }} initial={tile} animate={woven ? band : tile} transition={{ duration: 0.55, ease: [0.5, 0, 0.2, 1] }}>
                    <motion.span className="block w-[56%]" animate={{ opacity: woven ? 0 : 1 }} transition={{ duration: 0.2 }}>
                      <ItemIcon game={b.game} color="#0B1220" className="block w-full" />
                    </motion.span>
                  </motion.div>
                </motion.div>
              );
            })}
        </AnimatePresence>
      </CardBox>
      <div className="h-14">{woven && <Caption top="Three GOATs" bottom={DEMO_SASH.map((b) => gameOf(b.game).name).join(' · ')} />}</div>
    </Center>
  );
}

/* ── Grand Slam: the 10 items drop into the border, the kit fills down the figure, the date stamps on ─────────── */

const DROP_MS = 250;
const KIT_AT = 2350;
const DATE_AT = 2850;

/** Your figure with the golden kit filling top to bottom: shirt, shorts, socks, boots (clip steps tuned to the art). */
export function KitFill({ you, delay }: { you: You; delay: number }) {
  return (
    <div className="relative w-full">
      <YouFigure look={you.look} className="w-full" style={{ aspectRatio: '496 / 840' }} />
      <motion.div className="absolute inset-0" initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: ['inset(0% 0% 100% 0%)', 'inset(0% 0% 46% 0%)', 'inset(0% 0% 33% 0%)', 'inset(0% 0% 9% 0%)', 'inset(0% 0% 0% 0%)'] }} transition={{ delay: delay / 1000, duration: 0.6, times: [0, 0.25, 0.5, 0.75, 1], ease: 'easeOut' }}>
        <YouFigure look={you.look} goldKit className="w-full" style={{ aspectRatio: '496 / 840' }} />
      </motion.div>
    </div>
  );
}

export function GrandSlamBeat({ you }: { you: You }) {
  const at = GOAT_GAMES.map((_, i) => i * DROP_MS);
  const step = useSteps([...at, DATE_AT]);
  const dropped = Math.min(step, 10);
  const dated = step > 10;
  return (
    <Center>
      <CardBox>
        <MomentCard kind="ten" you={you} tag={0} scene filled={dropped} stamped={dated} figure={<KitFill you={you} delay={KIT_AT} />} />
      </CardBox>
      <p className="mt-3 text-[13px] font-extrabold uppercase tabular-nums tracking-[0.14em]" style={{ color: dropped === 10 ? '#F1CB70' : 'rgba(255,255,255,0.6)' }}>
        GOAT · {dropped} / 10
      </p>
    </Center>
  );
}

/* ── Full Cabinet: doors close on full shelves, the latch clicks, the outline becomes your frame, pins drop ───── */

const CAB = FRAME_WINDOW.cabinet;
const BADGES = DEMO_PROGRESS['complete-cabinet']?.of ?? 122;
const SHELF_BADGES = ['debut_match', 'hat_trick_hero', 'lightning_counter', 'clean_sheet', 'winning_streak', 'multiplayer_master', 'trophy_collector'] as const;

export function CabinetBeat({ you }: { you: You }) {
  const step = useSteps([820, 1350, 1950]);
  const latched = step >= 1;
  const framed = step >= 2;
  const pinned = step >= 3;
  const badges = pinned
    ? DEMO_PINS.map((id, i) => (
        <motion.div key={id} className="size-full" initial={{ y: '-320%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.18, type: 'spring', stiffness: 420, damping: 20, opacity: { delay: i * 0.18, duration: 0.05 } }}>
          <Pin id={id} />
        </motion.div>
      ))
    : [];
  return (
    <Center>
      <motion.div animate={latched && !framed ? { x: [0, -3, 3, -1, 0] } : { x: 0 }} transition={{ duration: 0.25 }}>
        <CardBox>
          <MomentCard kind="cabinet" you={you} tag={0} scene badges={badges} />
          <AnimatePresence>
            {!framed && (
              <motion.div key="inside" className="absolute inset-0 [perspective:700px]" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                {/* Full shelves. */}
                <div className="absolute grid grid-rows-3" style={{ left: u(CAB.x, 200), top: u(CAB.y, 320), width: u(CAB.w, 200), height: u(CAB.h, 320), backgroundColor: '#E8D6B4' }}>
                  {[0, 1, 2].map((r) => (
                    <div key={r} className="relative flex items-end justify-around px-[6%] pb-[7%]">
                      {[0, 1, 2, 3].map((c) => (
                        <div key={c} className="aspect-square w-[17%]">
                          <Pin id={SHELF_BADGES[(r * 4 + c) % SHELF_BADGES.length]!} />
                        </div>
                      ))}
                      <div className="absolute inset-x-0 bottom-0 h-[7%] bg-[#87573A]" />
                    </div>
                  ))}
                </div>
                {/* The two glass doors, closing. */}
                {[0, 1].map((side) => (
                  <motion.div
                    key={side}
                    className="absolute"
                    style={{ left: u(side ? CAB.x + CAB.w / 2 : CAB.x, 200), top: u(CAB.y, 320), width: u(CAB.w / 2, 200), height: u(CAB.h, 320), transformOrigin: side ? 'right center' : 'left center' }}
                    initial={{ rotateY: side ? 112 : -112 }}
                    animate={{ rotateY: 0 }}
                    transition={{ duration: 0.62, ease: [0.5, 0, 0.75, 0] }}
                  >
                    <svg viewBox="0 0 82 159" preserveAspectRatio="none" className="size-full" aria-hidden>
                      <rect x="1.5" y="1.5" width="79" height="156" fill="#FFFFFF" fillOpacity="0.12" stroke="#7B4C2F" strokeWidth="3" />
                      <path d={side ? 'M14 60 L66 8 M22 82 L74 30' : 'M8 60 L60 8 M8 82 L68 22'} stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                  </motion.div>
                ))}
                {/* The latch. */}
                <motion.div className="absolute rounded-[1cqw] bg-[#C9A15A]" style={{ left: u(96, 200), top: u(CAB.y + CAB.h / 2 - 8, 320), width: u(8, 200), height: u(16, 320), transformOrigin: '50% 20%' }} initial={{ rotate: 90, opacity: 0 }} animate={latched ? { rotate: 0, opacity: 1, scale: [1.4, 1] } : { rotate: 90, opacity: 1 }} transition={{ duration: 0.16 }} data-latch={latched ? 'shut' : 'open'} />
              </motion.div>
            )}
          </AnimatePresence>
        </CardBox>
      </motion.div>
      <div className="h-14">{latched && <Caption top={framed ? 'Your 3 pins' : 'Every badge'} bottom={framed ? 'on the cabinet shelf' : `Season 3 · ${BADGES} / ${BADGES}`} />}</div>
    </Center>
  );
}

/* ── Every Title: the last title joins the index, the strips stack, the woven label folds under your name ─────── */

/** Invented title names for the index (game flair, not quiz content). */
const TITLE_INDEX = ['Night Owl', 'Super Sub', 'Derby Day', 'Iron Man', 'Late Winner', 'Hat-trick Hero', 'Clean Sheet', 'Box to Box'];
const STRIP_COLORS = ['#1645FF', '#FB3101', '#38B60E', '#F2B705', '#0E9A97', '#B07A4E', '#CE82FF', '#D7262E'];

export function EveryTitleBeat({ you }: { you: You }) {
  const step = useSteps([250, 1050, 1750]);
  const joined = step >= 1;
  const stacked = step >= 2;
  const labelled = step >= 3;
  const n = TITLE_INDEX.length;
  const rowH = 34;
  return (
    <Center>
      <div className="relative w-[min(80vw,300px)]" style={{ height: n * rowH + 40 }}>
        <motion.p className="absolute inset-x-0 top-0 flex justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-white/55" animate={{ opacity: stacked ? 0 : 1 }}>
          <span>Title index · S3</span>
          <span className="tabular-nums text-white">{joined ? 29 : 28} / 29</span>
        </motion.p>
        {TITLE_INDEX.map((t, i) => {
          const last = i === n - 1;
          const listY = 24 + i * rowH;
          const stackY = (n * rowH) / 2 - 10 + (i - n / 2) * 3;
          if (last && !joined) return null;
          return (
            <motion.div
              key={t}
              className="absolute inset-x-0 flex h-[28px] items-center gap-2 rounded-[6px] bg-[#16244A] pr-3 text-[12px] font-extrabold uppercase"
              initial={last ? { x: '110%', top: listY, opacity: 0 } : { top: listY }}
              animate={labelled ? { top: stackY, opacity: 0, scale: 0.7 } : stacked ? { top: stackY, x: 0, opacity: 1, rotate: (i - n / 2) * 0.8 } : { top: listY, x: 0, opacity: 1 }}
              transition={stacked ? { delay: labelled ? 0 : (n - i) * 0.03, duration: 0.35, ease: [0.4, 0, 0.2, 1] } : { type: 'spring', stiffness: 320, damping: 26 }}
              style={{ zIndex: i }}
            >
              <span className="h-full w-1.5 rounded-l-[6px]" style={{ backgroundColor: STRIP_COLORS[i] }} />
              <span className="flex-1 truncate">{t}</span>
              {last ? <span className="text-[10px] text-[#F1CB70]">New</span> : <span className="text-[10px] text-white/40">S3</span>}
            </motion.div>
          );
        })}
        {labelled && (
          <div className="absolute inset-x-0 flex flex-col items-center [perspective:600px]" style={{ top: (n * rowH) / 2 - 30 }}>
            <motion.p className="text-[30px] font-extrabold uppercase leading-none" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
              {you.nick}
            </motion.p>
            <motion.div className="mt-2" style={{ transformOrigin: '50% 0%' }} initial={{ rotateX: -95, opacity: 0 }} animate={{ rotateX: [-95, 12, 0], opacity: 1 }} transition={{ delay: 0.2, duration: 0.6, times: [0, 0.7, 1], opacity: { delay: 0.2, duration: 0.05 } }} data-label-fold>
              <WovenTitleLabel text="Name on the Shirt" className="text-[19px]" />
            </motion.div>
          </div>
        )}
      </div>
    </Center>
  );
}

/* ── Ever-present: the calendar races to the last day, it ticks, the band pulls onto your sleeve ────────────── */

export const SEASON_DAYS = 120;
const DAY = 40;
const DAY_GAP = 6;

export function EverPresentBeat({ you }: { you: You }) {
  const reduce = useReducedMotion();
  const step = useSteps([1450, 1850, 2150]);
  const ticked = step >= 1;
  const figure = step >= 2;
  const banded = step >= 3;
  const run = (SEASON_DAYS - 1) * (DAY + DAY_GAP);
  const x = useMotionValue(reduce ? 0 : run);
  const day = useTransform(x, (v) => Math.max(1, Math.min(SEASON_DAYS - 1, Math.round(SEASON_DAYS - 1 - v / (DAY + DAY_GAP)))));
  useEffect(() => {
    if (reduce) return;
    const c = animate(x, 0, { duration: 1.35, ease: [0.55, 0, 0.25, 1] });
    return () => c.stop();
  }, [x, reduce]);
  return (
    <Center className="justify-start pt-[3vh]">
      <motion.div className="w-[min(88vw,560px)]" animate={figure ? { scale: 0.8, opacity: 0.85 } : { scale: 1, opacity: 1 }} transition={{ duration: 0.35 }}>
        <p className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
          <span>Season 3 calendar</span>
          <span className="tabular-nums text-white">
            {ticked ? SEASON_DAYS : <motion.span>{day}</motion.span>} / {SEASON_DAYS}
          </span>
        </p>
        <div className="relative h-[52px] overflow-hidden rounded-[10px] bg-white/[0.04]">
          <motion.div className="absolute right-[6px] top-[6px] flex" style={{ x, gap: DAY_GAP }}>
            {Array.from({ length: SEASON_DAYS }, (_, i) => {
              const last = i === SEASON_DAYS - 1;
              return (
                <div key={i} className="relative grid shrink-0 place-items-center rounded-[7px] text-[11px] font-extrabold" style={{ width: DAY, height: DAY, backgroundColor: last ? (ticked ? '#0E9A97' : 'transparent') : '#2D7A3E', color: '#FFFFFF', border: last && !ticked ? '1.5px dashed rgba(255,255,255,0.4)' : undefined }}>
                  {last ? (
                    ticked ? (
                      <svg viewBox="0 0 20 20" className="size-6" aria-hidden>
                        <motion.path d="M4 10.5 L8.5 15 L16 5.5" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
                      </svg>
                    ) : (
                      <span className="text-white/50">{i + 1}</span>
                    )
                  ) : (
                    i + 1
                  )}
                </div>
              );
            })}
          </motion.div>
        </div>
      </motion.div>
      <div className="relative mt-2 flex flex-1 flex-col items-center justify-center">
        {figure && (
          <motion.div className="relative aspect-[496/840]" style={{ height: 'min(46dvh, 330px)' }} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3 }}>
            <AvatarFullBody customization={you.look} className="w-full" />
            {banded && (
              <motion.div className="absolute inset-0" style={{ transformOrigin: '86% 40%' }} initial={{ scale: 2.4, x: '12%', opacity: 0 }} animate={{ scale: 1, x: 0, opacity: 1 }} transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }} data-band-on>
                <DayBandOnSleeve days={SEASON_DAYS} />
              </motion.div>
            )}
          </motion.div>
        )}
        <div className="h-14">{banded && <Caption top={`${SEASON_DAYS}-day band`} bottom="Worn on your sleeve" color="#5FD3CF" />}</div>
      </div>
    </Center>
  );
}

/** Your figure with the day band on the sleeve (the card's figure for Ever-present). */
export function BandFigure({ you }: { you: You }) {
  return (
    <div className="relative w-full">
      <AvatarFullBody customization={you.look} className="w-full" />
      <DayBandOnSleeve days={SEASON_DAYS} />
    </div>
  );
}

/* ── Full Locker: one locker per slot slams shut, then your card swings out of the last door ──────────────────── */

export function LockerBeat({ you }: { you: You }) {
  const step = useSteps([1400]);
  const swing = step >= 1;
  const doors = [...LOCKER_SLOTS, you.nick];
  return (
    <Center>
      <AnimatePresence mode="wait">
        {!swing ? (
          <motion.div key="row" className="flex max-w-[min(92vw,640px)] flex-wrap items-end justify-center gap-[6px] [perspective:700px]" exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }} data-locker-row={doors.length}>
            {doors.map((d, i) => {
              const mine = i === doors.length - 1;
              return (
                <div key={d} className="flex flex-col items-center gap-1.5" style={{ width: 'min(15vw, 64px)' }} data-locker-slot={mine ? 'you' : d}>
                  <div className="relative aspect-[100/180] w-full">
                    <div className="absolute inset-[3%] rounded-[3px] bg-[#0D1524]" />
                    <motion.div className="absolute inset-0" style={{ transformOrigin: 'left center' }} initial={{ rotateY: -105 }} animate={{ rotateY: [-105, 0, -9, 0] }} transition={{ delay: 0.12 + i * 0.1, duration: 0.42, times: [0, 0.55, 0.78, 1], ease: 'easeIn' }}>
                      <LockerDoor name={mine ? d.slice(0, 7) : d.toUpperCase()} className="size-full" />
                    </motion.div>
                  </div>
                  <span className="max-w-full truncate text-[8px] font-extrabold uppercase tracking-[0.06em] text-white/55">{mine ? 'You' : d}</span>
                </div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div key="swing" className="flex flex-col items-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}>
            <LockerSwing name={you.nick.slice(0, 7)} replay={false} className="w-[min(46vw,230px,calc((100dvh-260px)*0.55))]">
              <MomentCard kind="tier" you={you} family="locker" tag={0} />
            </LockerSwing>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="h-14">{swing && <Caption top="Every slot filled" bottom={`${LOCKER_SLOTS.length} slots · your card swings out`} />}</div>
    </Center>
  );
}

/* ── Road Complete: the marker reaches level 50, the finish line drops, the Finisher frame rises ────────────── */

export function RoadBeat({ you }: { you: You }) {
  const step = useSteps([780, 1350]);
  const finished = step >= 1;
  const card = step >= 2;
  const levels = [46, 47, 48, 49, 50];
  return (
    <Center>
      <AnimatePresence mode="wait">
        {!card ? (
          <motion.div key="road" className="w-[min(84vw,420px)]" exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.2 }}>
            <div className="relative h-[90px]">
              <div className="absolute inset-x-[8%] top-[44px] h-1.5 rounded-full bg-white/15" />
              <motion.div className="absolute left-[8%] top-[44px] h-1.5 rounded-full bg-[#2B9A4A]" initial={{ width: '63%' }} animate={{ width: '84%' }} transition={{ delay: 0.1, duration: 0.6, ease: [0.4, 0, 0.2, 1] }} />
              {levels.map((l, i) => {
                const end = l === 50;
                return (
                  <div key={l} className="absolute top-[30px] flex -translate-x-1/2 flex-col items-center" style={{ left: `${8 + i * 21}%` }}>
                    <div className="grid size-[34px] place-items-center overflow-hidden rounded-full text-[11px] font-extrabold" style={{ backgroundColor: end ? '#F4F1EA' : i < 4 ? '#2B9A4A' : '#24335F', color: end ? '#111317' : '#FFFFFF' }}>
                      {end ? (
                        <svg viewBox="0 0 12 12" className="size-full" aria-hidden>
                          {Array.from({ length: 16 }, (_, k) => ((k % 4) + Math.floor(k / 4)) % 2 === 0 ? <rect key={k} x={(k % 4) * 3} y={Math.floor(k / 4) * 3} width="3" height="3" fill="#111317" /> : null)}
                        </svg>
                      ) : (
                        l
                      )}
                    </div>
                    <span className="mt-1 text-[9px] font-bold text-white/50">{end ? 'LV 50' : ''}</span>
                  </div>
                );
              })}
              <motion.div className="absolute top-[22px] z-10 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#0E1B3D]" initial={{ left: '71%' }} animate={{ left: '92%' }} transition={{ delay: 0.1, duration: 0.6, ease: [0.4, 0, 0.2, 1] }}>
                You
              </motion.div>
            </div>
            {finished && <Caption top="Level 50" bottom="Season Road · finished" color="#7BE08F" />}
          </motion.div>
        ) : (
          <motion.div key="card" className="flex flex-col items-center" initial={{ opacity: 1 }}>
            <CardBox>
              <motion.div className="absolute inset-0" initial={{ clipPath: 'inset(100% 0% 0% 0%)', y: 24 }} animate={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0 }} transition={{ duration: 0.75, ease: [0.3, 0, 0.2, 1] }}>
                <MomentCard kind="finisher" you={you} tag={0} />
              </motion.div>
            </CardBox>
          </motion.div>
        )}
      </AnimatePresence>
    </Center>
  );
}

/* ── Hall of Famer: the "100" seal stamped on the badge checklist (about 1.5 s, no frame) ─────────────────────── */

export function BadgeChecklist({ stamped, live = true }: { stamped: boolean; live?: boolean }) {
  return (
    <div className="relative w-[min(78vw,300px)] rounded-[12px] bg-[#F3EBD6] p-3 text-[#0B1220]" data-badge-checklist>
      <p className="flex justify-between text-[10px] font-extrabold uppercase tracking-[0.14em]">
        <span>Badge checklist · S3</span>
        <span className="tabular-nums">100</span>
      </p>
      <div className="mt-2 grid grid-cols-10 gap-[3px]">
        {Array.from({ length: 100 }, (_, i) => {
          const last = i === 99;
          return (
            <div key={i} className="relative aspect-square rounded-[2px] bg-[#0B1220]/10">
              {(!last || stamped) && (
                <motion.svg viewBox="0 0 10 10" className="absolute inset-0 size-full" initial={last && live ? { scale: 1.8, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} aria-hidden>
                  <rect width="10" height="10" rx="1.5" fill="#2D7A3E" />
                  <path d="M2.4 5.3 L4.3 7.2 L7.8 3" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </motion.svg>
              )}
            </div>
          );
        })}
      </div>
      {stamped &&
        (live ? (
          <Slam className="absolute -right-[9%] -top-[12%] w-[44%]" rotate={-8} delay={0.18}>
            <Seal100 className="block w-full" />
          </Slam>
        ) : (
          <div className="absolute -right-[9%] -top-[12%] w-[44%] -rotate-[8deg]">
            <Seal100 className="block w-full" />
          </div>
        ))}
    </div>
  );
}

export function HallOfFamerBeat() {
  const step = useSteps([120]);
  return (
    <Center>
      <BadgeChecklist stamped={step >= 1} />
    </Center>
  );
}

/* ── Perfect Season: each family's tag flies in and is sewn on the White card, then the statue at your gate ───── */

/** The six family tags fly in 0.17 s apart, then the gate. */
const TAG_AT_MS = TAG_FAMILIES.map((_, i) => 100 + i * 170);

export function PerfectBeat({ you }: { you: You }) {
  const step = useSteps([...TAG_AT_MS, 1650, 2300]);
  const sewn = Math.min(step, TAG_FAMILIES.length);
  const gate = step > TAG_FAMILIES.length;
  const sealed = step > TAG_FAMILIES.length + 1;
  const ground = STADIUM_BY_ID[you.stadium]?.name ?? 'your stadium';
  return (
    <AnimatePresence mode="wait">
      {!gate ? (
        <motion.div key="card" className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
          <Center>
            <CardBox>
              <MomentCard kind="white" you={you} tag={0} scene sewn={sewn} />
            </CardBox>
            <Caption top="Every family" bottom="Album · Games · Cabinet · Every day · Locker · Road" />
          </Center>
        </motion.div>
      ) : (
        <motion.div key="gate" className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
          <Center>
            <StatueAtGate look={you.look} rise className="w-[min(92vw,560px,calc((100dvh-300px)*1.2))]" />
            <div className="h-16">
              {sealed && (
                <motion.div className="mt-4 flex flex-col items-center" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  <MarbleSeal />
                  <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Outside {ground}</p>
                </motion.div>
              )}
            </div>
          </Center>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
