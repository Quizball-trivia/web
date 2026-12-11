'use client';

/**
 * The results' Awards Night that leads into the shared unlock card, skippable by a tap: every result and the era award
 * are received, then lifted. (During-season awards play the completion unlock: completion.tsx.) Flat light only: a
 * spotlight is a pale flat cone, gold is flat colour (owner rule).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { AvatarPreview } from '@/components/AvatarPreview';
import { RIVAL_SEATS } from '@/features/stage-games/fixtures';
import { StadiumPicture } from '@/features/stadiums/StadiumPicture';
import type { AwardDef } from '@/features/awards/catalog';
import type { BallMetal } from '@/features/awards/art/GoldenBall';
import { HoldingTrophy } from '@/features/awards/art/HoldingTrophy';
import { TROPHIES, XI_SPOTS } from '@/features/awards/art/trophies';
import { GOLD } from './art';
import { NATION, NationFlag, TEAM_SPOT, YouFigure, trophyHold, type You } from './figure';

const NAVY = '#070D1F';
type SceneKind = 'night';
/** How long the Awards Night runs before the card (ms). */
const SCENE_MS: Record<SceneKind, number> = { night: 4800 };

export const honourLength = (a: AwardDef): number => {
  const s = sceneOf(a);
  return s ? SCENE_MS[s] : 0;
};

export function sceneOf(a: AwardDef): SceneKind | null {
  // Every result (and the era award) is handed over on stage; during-season awards play the completion unlock instead.
  return a.when === 'season' ? null : 'night';
}

/** Steps at the given times (ms); reduced motion: the last step at once (everything in place). */
function useSteps(at: number[]): number {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(reduce ? at.length : 0);
  const key = at.join(',');
  useEffect(() => {
    if (reduce) return;
    const ids = key.split(',').map((ms, i) => window.setTimeout(() => setStep(i + 1), Number(ms)));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [key, reduce]);
  return step;
}

/** The full-screen honour: the scene, a Skip, and the end after its length (reduced motion: a short still). */
export function HonourStage({ award, you, onDone }: { award: AwardDef; you: You; onDone: () => void }) {
  const reduce = useReducedMotion();
  const kind = sceneOf(award)!;
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  useEffect(() => {
    const id = window.setTimeout(() => done.current(), reduce ? 2200 : honourLength(award));
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') done.current();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', key);
    };
  }, [award, reduce]);
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="fixed inset-0 z-[90] overflow-hidden font-poppins text-white"
        style={{ backgroundColor: NAVY }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onDone}
        role="dialog"
        aria-modal="true"
        aria-label={award.name}
        data-honour={kind}
        data-honour-award={award.id}
      >
        <Scene kind={kind} award={award} you={you} />
        <button type="button" autoFocus onClick={(e) => (e.stopPropagation(), onDone())} className="absolute bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 h-10 -translate-x-1/2 rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/45 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/60" data-honour-skip>
          Tap to skip
        </button>
      </motion.div>
    </MotionConfig>
  );
}

function Scene({ award, you }: { kind: SceneKind; award: AwardDef; you: You }) {
  return <AwardsNight award={award} you={you} />;
}

/* ── shared bits ─────────────────────────────────────────────────────── */

/** Flat paper bits thrown once (as the unlock card's shards). */
function Burst({ color = GOLD.base, n = 18, spread = 150 }: { color?: string; n?: number; spread?: number }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + (i % 3) * 0.2;
        const d = spread * (0.7 + ((i * 37) % 30) / 100);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, r: ((i * 53) % 180) - 90, w: 5 + (i % 3) * 3, light: i % 4 === 0 };
      }),
    [n, spread],
  );
  if (reduce) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-0">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block h-2 rounded-[2px]"
          style={{ width: b.w, backgroundColor: b.light ? '#FFFFFF' : color }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: b.x, y: b.y + 40, rotate: b.r * 3, opacity: 0 }}
          transition={{ duration: 1, ease: [0.15, 0.7, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

/* ── Awards Night: every result, and the era ──────────────────────────────────── */

const BURST_OF: Record<BallMetal, string> = { gold: GOLD.base, silver: '#C9CED6', bronze: '#C98B4E' };

/**
 * Each trophy's box at the chest, as HoldingTrophy draws it (its spec isn't exported: chest scale, box width and the
 * plinth top the hands grip, copied), so the handed-in trophy lands where the hands then take it.
 */
const CHEST: Partial<Record<string, { k: number; w: number; top: number }>> = { 'season-cup': { k: 1.8, w: 100, top: 99 }, 'super-golden-ball': { k: 1.45, w: 120, top: 142 } };
function chestBox(trophy: string) {
  const { k, w, top } = CHEST[trophy] ?? { k: 1.7, w: 100, top: 99 };
  return { left: `${((248 - (w / 2) * k) / 496) * 100}%`, top: `${((410 - (top + 3.5) * k) / 840) * 100}%`, width: `${((w * k) / 496) * 100}%` };
}

function nightKicker(award: AwardDef) {
  if (award.labels?.night) return award.labels.night;
  return award.when === 'era' ? 'Season 3–6 · the era' : `Season ${award.seasonNo ?? 3} · Awards Night`;
}

function AwardsNight({ award, you }: { award: AwardDef; you: You }) {
  const reduce = useReducedMotion();
  // 0 intro in · 1 · 2 · 3 the reveal · 4 walk · 5 at the mark · 6 the trophy carried in · 7 held at the chest ·
  // 8 lifted overhead
  const step = useSteps([350, 650, 1000, 1500, 2700, 2900, 3450, 3950]);
  const metal = award.metal ?? 'gold';
  const { wear, ...hold } = trophyHold(award);
  const walking = step === 4;
  const onStage = step >= 4;
  const intro = hold.trophy === 'team-of-season' ? 'team' : hold.trophy === 'nations-globe' ? 'nations' : 'envelope';
  return (
    <>
      <div className="absolute inset-0 opacity-40">
        <StadiumPicture id={you.stadium} night align="xMidYMax" />
      </div>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(7,13,31,0.55), rgba(7,13,31,0.85) 70%, #070D1F)' }} />
      {/* The spotlight: a flat pale cone and its pool on the floor. */}
      <AnimatePresence>
        {onStage && (
          <motion.svg key="spot" className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} aria-hidden data-spotlight>
            <polygon points="44,0 56,0 76,86 24,86" fill="#FFFFFF" opacity="0.09" />
            <ellipse cx="50" cy="86" rx="27" ry="4" fill="#FFFFFF" opacity="0.14" />
          </motion.svg>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!onStage && (
          <motion.div key="intro" className="absolute inset-0 flex flex-col items-center justify-center" exit={{ opacity: 0, y: -40, scale: 0.85 }} transition={{ duration: 0.3 }}>
            <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#E9C85B]">{nightKicker(award)}</p>
            {intro === 'team' ? <TeamIntro you={you} step={step} label={award.labels?.team} /> : intro === 'nations' ? <NationsIntro step={step} /> : <Envelope award={award} nick={you.nick} step={step} />}
          </motion.div>
        )}
      </AnimatePresence>
      {onStage && (
        <motion.div className="absolute inset-x-0 top-[max(56px,8vh)] z-10 px-4 text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E9C85B]">{intro === 'nations' ? `${award.name} · ${NATION.name}` : award.when === 'era' ? `${award.name} · Seasons 3–6` : award.name}</p>
          <p className="mt-1 truncate text-[28px] font-extrabold uppercase leading-tight">{intro === 'nations' ? `Captain ${you.nick}` : you.nick}</p>
        </motion.div>
      )}

      {onStage && (
        <div className="absolute inset-x-0 bottom-[14%] flex justify-center">
          <motion.div className="relative" initial={reduce ? false : { x: '-62vw' }} animate={{ x: 0 }} transition={{ duration: 1.2, ease: [0.25, 0.6, 0.35, 1] }}>
            <div className="relative h-[min(44vh,300px)]" style={{ aspectRatio: '496 / 840' }}>
              {step >= 7 ? (
                <HoldingTrophy look={you.look} {...hold} mode={step >= 8 ? 'lift' : 'chest'} wear={wear(step >= 8 ? 'lift' : 'chest')} className="absolute inset-x-0 bottom-0" />
              ) : (
                <YouFigure look={you.look} motion={walking ? 'walk' : 'stand'} boots={hold.trophy === 'boot' && step >= 6 ? metal : undefined} goldGloves={hold.trophy === 'glove' && step >= 6} armband={hold.trophy === 'nations-globe'} className="size-full" />
              )}
              {step >= 8 && <Burst color={BURST_OF[metal]} n={22} spread={170} />}
              {step === 6 && (
                // Handed in from the side of the stage at chest height; the figure then takes it.
                <motion.div className="absolute z-10" style={chestBox(hold.trophy)} initial={{ x: '320%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.5, ease: [0.25, 0.7, 0.3, 1] }} data-received={hold.trophy}>
                  <ReceivedTrophy award={award} />
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}

function ReceivedTrophy({ award }: { award: AwardDef }) {
  const { trophy, metal, plate, spot } = trophyHold(award);
  const { Component } = TROPHIES[trophy];
  return <Component metal={metal} plate={plate} spot={spot} className="block w-full" />;
}

function Envelope({ award, nick, step }: { award: AwardDef; nick: string; step: number }) {
  const open = step >= 1;
  return (
    <motion.div className="relative mt-[120px] h-[140px] w-[220px] [perspective:600px]" initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35 }} data-envelope={open ? 'open' : 'shut'}>
      <div className="absolute inset-0 rounded-[8px]" style={{ backgroundColor: '#13224D' }} />
      <motion.div className="absolute inset-x-3 top-2 flex h-[124px] flex-col items-center justify-center rounded-[6px] bg-[#FBF7EC] text-center" style={{ zIndex: step >= 3 ? 4 : 1 }} initial={false} animate={{ y: step >= 2 ? -128 : 0, opacity: open ? 1 : 0 }} transition={{ type: 'spring', stiffness: 220, damping: 22, opacity: { duration: 0.1 } }}>
        <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#0E1B3D]/60">{award.labels?.seasonLine ?? (award.when === 'era' ? 'Seasons 3–6' : `${award.name} · Season ${award.seasonNo ?? 3}`)}</p>
        <p className="mt-1 text-[10px] font-semibold text-[#0E1B3D]/70">{award.labels?.goesTo ?? 'goes to'}</p>
        <motion.p className="mt-1 max-w-[180px] truncate text-[22px] font-extrabold uppercase leading-none text-[#0E1B3D]" initial={false} animate={{ opacity: step >= 3 ? 1 : 0, scale: step >= 3 ? 1 : 0.8 }}>
          {nick}
        </motion.p>
      </motion.div>
      {/* The front pocket over the card's foot. */}
      <svg className="absolute inset-0 size-full" viewBox="0 0 220 140" style={{ zIndex: 2 }} aria-hidden>
        <path d="M0 40 L110 98 L220 40 L220 132 Q220 140 212 140 L8 140 Q0 140 0 132 Z" fill="#1B2D60" />
        <path d="M0 140 L96 84 M220 140 L124 84" stroke="#0E1B3D" strokeWidth="2" />
        <circle cx="110" cy="104" r="9" fill={GOLD.base} />
      </svg>
      <motion.svg className="absolute inset-x-0 top-0 h-[80px] w-full origin-top" viewBox="0 0 220 80" style={{ zIndex: open ? 0 : 3 }} initial={false} animate={{ rotateX: open ? 180 : 0, opacity: open ? 0 : 1 }} transition={{ duration: 0.3, opacity: { delay: 0.2, duration: 0.1 } }} aria-hidden>
        <path d="M0 8 Q0 0 8 0 L212 0 Q220 0 220 8 L110 76 Z" fill="#233A78" />
      </motion.svg>
    </motion.div>
  );
}

/** Team of the Season: the 4-3-3 fills, your place last (the plaque's spots, from its pitch box to this one). */
function TeamIntro({ you, step, label }: { you: You; step: number; label?: string }) {
  const order = XI_SPOTS.map((_, i) => i).filter((i) => i !== TEAM_SPOT);
  const shown = step >= 3 ? order.length + 1 : Math.round((step / 3) * order.length);
  return (
    <div className="relative h-[min(46vh,320px)] w-[min(76vw,260px)] rounded-[16px] border-2 border-white/15" style={{ backgroundColor: '#13351F' }} data-team-intro>
      <div className="absolute inset-x-0 top-1/2 h-0.5 bg-white/15" />
      <div className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/15" />
      {XI_SPOTS.map(([x, y], i) => {
        const mine = i === TEAM_SPOT;
        const on = mine ? shown > order.length : order.indexOf(i) < shown;
        return (
          <div key={i} className="absolute size-[min(12vw,46px)] -translate-x-1/2 -translate-y-1/2" style={{ left: `${((x - 23) / 54) * 84 + 8}%`, top: `${((y - 15) / 66) * 84 + 8}%` }}>
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/20" />
            {on && (
              <motion.div className="absolute inset-0 overflow-hidden rounded-full" style={{ backgroundColor: mine ? GOLD.base : '#24476A', boxShadow: mine ? `0 0 0 3px ${GOLD.light}` : undefined }} initial={{ scale: mine ? 1.8 : 0.4, opacity: 0 }} animate={{ scale: 1, opacity: mine ? 1 : 0.75 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }} data-team-spot={mine ? 'you' : 'mate'}>
                <div className="absolute left-1/2 top-[8%] w-[120%] -translate-x-1/2">
                  <AvatarPreview customization={mine ? you.look : RIVAL_SEATS[i % RIVAL_SEATS.length]!.look} width="100%" />
                </div>
              </motion.div>
            )}
          </div>
        );
      })}
      <p className="absolute inset-x-0 -bottom-9 text-center text-[13px] font-extrabold uppercase">{label ?? 'Team of the Season'}</p>
    </div>
  );
}

/** Nations Globe: your country are champions; a gold star lands on the flag. */
function NationsIntro({ step }: { step: number }) {
  return (
    <div className="flex flex-col items-center" data-nations-intro>
      <div className="relative w-[min(60vw,220px)]">
        <NationFlag className="block w-full rounded-[6px]" />
        {step >= 2 && (
          <motion.svg viewBox="0 0 24 23" className="absolute -right-[7%] -top-[16%] w-[26%]" initial={{ y: -120, rotate: -40, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 360, damping: 20 }} aria-hidden data-flag-star>
            <path d="M12 0 L15 8 L24 8 L17 13 L20 22 L12 17 L4 22 L7 13 L0 8 L9 8 Z" fill={GOLD.base} stroke={GOLD.dark} strokeWidth="1" />
          </motion.svg>
        )}
      </div>
      <motion.p className="mt-5 text-center text-[22px] font-extrabold uppercase leading-tight" initial={false} animate={{ opacity: step >= 3 ? 1 : 0.0001, y: step >= 3 ? 0 : 8 }}>
        {NATION.name} are
        <br />
        <span style={{ color: GOLD.base }}>Nations champions</span>
      </motion.p>
    </div>
  );
}
