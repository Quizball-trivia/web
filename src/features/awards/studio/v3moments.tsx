'use client';

/**
 * Reward Studio: the v3 proposal's unlock moments. Same structure as today's completion moment (last notch → the
 * hero's own beat → tag sewn → one summary), with each v3 hero's own beat and a summary that lists the v3 hero.
 * Used through CompletionMoment's `respec`; today's moments are untouched.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive } from 'lucide-react';
import type { AwardDef } from '../catalog';
import type { Phase, Spec } from '../ceremony/completion';
import { YouFigure, type You } from '../ceremony/figure';
import { EQUIP } from '../profile/store';
import { GAME_COLOR } from '../profile/data';
import { KitCheck, RewardFigure } from '../art/rewards/figure';
import { FinishedGroundArt } from '../art/rewards/ground';
import { BadgeEndQuilt, FinishTapeBall, FinishTapeOnTurf, GoldenMark, LastSpaceFrame, LastSticker, MarkGlyph, MatchdayTape, NoZeroZero, RollCallLabel } from '../art/rewards/marks';
import { heroOf, type HeroArt } from '../rewards/proposal';
import { DEMO_TREBLE } from '../rewards/stage';

const TREBLE_COLORS = [GAME_COLOR[DEMO_TREBLE[0]], GAME_COLOR[DEMO_TREBLE[1]], GAME_COLOR[DEMO_TREBLE[2]]] as const;
const EASE = [0.2, 0.8, 0.2, 1] as const;
const WIDE = new Set<HeroArt>(['badge-end', 'finished-ground', 'finish-tape', 'roll-call', 'matchday-tape', 'kit-check']);

/** The beat's stage: the art in the middle, one line under it. */
export function Stage({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-5">
      {children}
      <motion.p className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-white/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        {caption}
      </motion.p>
    </div>
  );
}

/** At `ms` after mount, true. */
function useAfter(ms: number) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setOn(true), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return on;
}

/* ── the cards and stills ─────────────────────────────────────────────── */

/** The Last Space card: the frame, you in its window, and the last sticker (or `sticker`: drawn over the window). */
export function LastSpaceCard({ you, sticker, className }: { you: You; sticker?: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[200/320] ${className ?? 'w-full'}`} data-last-space-card>
      <LastSpaceFrame sticker={false} />
      <div className="absolute overflow-hidden" style={{ left: '7%', top: '4.375%', width: '86%', height: '54.375%' }}>
        <YouFigure look={you.look} className="absolute left-1/2 top-[6%] w-[64%] -translate-x-1/2" style={{ aspectRatio: '496 / 840' }} />
      </div>
      <svg viewBox="0 0 200 320" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
        {sticker ?? <LastSticker />}
      </svg>
    </div>
  );
}

function NamePlate({ you, mark }: { you: You; mark: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-[#13234F] px-5 py-4 ring-1 ring-white/15">
      <span className="text-[28px] font-extrabold uppercase leading-none">{you.nick}</span>
      <span className="relative grid size-[52px] place-items-center">{mark}</span>
    </div>
  );
}

/* ── the beats (0.6–3.5 s: about 2.9 s each) ──────────────────────────── */

export function LastSpaceBeat({ you }: { you: You }) {
  return (
    <Stage caption="The last space · 108 / 108">
      <LastSpaceCard
        you={you}
        className="w-[200px]"
        sticker={
          <>
            <motion.g initial={{ x: 150, y: -330, rotate: 50, scale: 2 }} animate={{ x: 0, y: 0, rotate: 0, scale: 1 }} transition={{ delay: 0.15, duration: 0.8, ease: [0.3, 0.9, 0.35, 1.08] }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <LastSticker count={false} />
            </motion.g>
            <motion.g initial={{ opacity: 0, scale: 1.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.35, duration: 0.22, ease: 'easeOut' }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <LastSticker only="count" />
            </motion.g>
          </>
        }
      />
    </Stage>
  );
}

function NoZeroZeroBeat({ you }: { you: You }) {
  return (
    <Stage caption="No. 00 · your own sticker">
      <div className="w-[180px]" style={{ perspective: 900 }}>
        <motion.div className="relative" style={{ transformStyle: 'preserve-3d' }} initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: 1.2, duration: 0.75, ease: EASE }}>
          <div style={{ backfaceVisibility: 'hidden' }}>
            <NoZeroZero look={you.look} name={you.nick} className="!w-full" />
          </div>
          <div className="absolute inset-0 overflow-hidden rounded-[6%] bg-[#F3EBD6]" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <div className="absolute inset-[8%] flex flex-col items-center justify-center gap-2 rounded-[4%] border-2 border-dashed border-[#C9C2B0] text-[#13234F]">
              <span className="text-[13px] font-black tracking-[0.2em]">SHMANINI</span>
              <span className="text-[40px] font-black leading-none">00</span>
            </div>
            <motion.svg viewBox="0 0 40 40" className="absolute right-0 top-0 w-[44%]" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25, duration: 0.8, ease: EASE }} style={{ transformOrigin: '100% 0%' }}>
              <path d="M0 0 H40 V40 Z" fill="#070D1F" />
              <path d="M0 0 L40 40 L6 34 Z" fill="#FFFFFF" stroke="#C9C2B0" strokeWidth="1" />
            </motion.svg>
          </div>
        </motion.div>
      </div>
    </Stage>
  );
}

function GoldenMarkBeat({ you, award }: { you: You; award: AwardDef }) {
  const game = award.game ?? 'darts-501';
  return (
    <Stage caption="Golden mark · stitched beside your name">
      <NamePlate
        you={you}
        mark={
          <>
            <svg viewBox="0 0 52 52" className="absolute inset-0 size-full -rotate-90 overflow-visible" aria-hidden>
              <motion.circle cx="26" cy="26" r="24" fill="none" stroke="#C9962E" strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }} transition={{ duration: 1.2, delay: 0.2, ease: 'linear', opacity: { duration: 1.9, delay: 0.2, times: [0, 0.8, 1] } }} />
            </svg>
            <motion.span className="block size-[44px]" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.35, type: 'spring', stiffness: 320, damping: 15 }}>
              <GoldenMark game={game} className="!size-full" />
            </motion.span>
          </>
        }
      />
    </Stage>
  );
}

function ThreeEndsBeat({ you }: { you: You }) {
  const raised = useAfter(1600);
  return (
    <Stage caption="Three Ends · your three games, held high">
      <div className="relative grid h-[300px] w-[300px] place-items-center">
        <AnimatePresence>
          {!raised ? (
            <motion.div key="scarf" className="flex h-[74px] w-[280px] origin-left items-stretch" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ opacity: 0, y: -60, scale: 0.7 }} transition={{ duration: 0.55, ease: EASE }}>
              <span className="w-3 bg-[repeating-linear-gradient(90deg,#F1E6CF_0_2px,transparent_2px_4px)]" />
              <span className="flex flex-1 bg-[#F1E6CF] p-[3px]">
                {DEMO_TREBLE.map((g, i) => (
                  <motion.span key={g} className="grid flex-1 place-items-center" style={{ backgroundColor: TREBLE_COLORS[i] }} initial={{ y: -70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 + i * 0.2, type: 'spring', stiffness: 300, damping: 18 }}>
                    <svg viewBox="0 0 24 24" className="size-9" aria-hidden><MarkGlyph game={g} color="#F1E6CF" /></svg>
                  </motion.span>
                ))}
              </span>
              <span className="w-3 bg-[repeating-linear-gradient(90deg,#F1E6CF_0_2px,transparent_2px_4px)]" />
            </motion.div>
          ) : (
            <motion.div key="fig" initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease: EASE }}>
              <RewardFigure look={you.look} threeEnds={{ games: DEMO_TREBLE, colors: TREBLE_COLORS }} className="h-[300px]" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Stage>
  );
}

function AllTenBeat({ you }: { you: You }) {
  return (
    <Stage caption="All Ten · ten games, one shirt">
      <RewardFigure look={you.look} allTen stitchAllTen className="h-[310px]" />
    </Stage>
  );
}

function BadgeEndBeat() {
  return (
    <Stage caption="The Badge End · your set on the stand">
      <div className="w-[340px] max-w-full rounded-[12px] bg-[#0E1B3D] p-3">
        <BadgeEndQuilt animate className="w-full" />
      </div>
    </Stage>
  );
}

function RollCallBeat() {
  return (
    <Stage caption="Roll Call · every title on one tape">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3 }}>
        <RollCallLabel text="Name on the Shirt" animate={0.45} className="text-[20px]" />
      </motion.div>
    </Stage>
  );
}

function MatchdayTapeBeat() {
  return (
    <Stage caption="Matchday Tape · sewn shut">
      <MatchdayTape animate className="w-[260px]" />
    </Stage>
  );
}

function KitCheckBeat({ you }: { you: You }) {
  return (
    <Stage caption="Kit Check · everything in its place">
      <KitCheck name={you.nick} animate fill className="!w-[250px]" />
    </Stage>
  );
}

function FinishTapeBeat() {
  return (
    <Stage caption="Finish Tape · over the line">
      <div className="relative w-[280px]">
        <FinishTapeOnTurf ball={false} className="block w-full" />
        <div className="absolute" style={{ left: '23.75%', top: 0, width: '52.5%', height: '76.4%' }}>
          <motion.svg viewBox="0 0 100 100" className="absolute inset-0 size-full" initial={{ x: '-150%', rotate: -540 }} animate={{ x: '0%', rotate: 0 }} transition={{ delay: 0.15, duration: 1.1, ease: [0.2, 0.7, 0.3, 1] }} aria-hidden>
            <circle cx="50" cy="50" r="46" fill="#F7F4EC" stroke="#0E1B3D" strokeWidth="2.6" />
            <circle cx="50" cy="50" r="15" fill="#0E1B3D" />
          </motion.svg>
          <motion.div className="absolute inset-0" initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ delay: 1.35, duration: 0.55, ease: 'easeInOut' }}>
            <FinishTapeBall className="block size-full" />
          </motion.div>
        </div>
      </div>
    </Stage>
  );
}

function FinishedGroundBeat() {
  return (
    <Stage caption="The Finished Ground · your stadium, finished">
      <div className="relative aspect-[5/3] w-[340px] max-w-full overflow-hidden rounded-[12px]">
        <FinishedGroundArt animate />
      </div>
    </Stage>
  );
}

function beatOf(k: HeroArt, award: AwardDef, you: You): ReactNode | null {
  switch (k) {
    case 'last-space': return <LastSpaceBeat you={you} />;
    case 'no-00': return <NoZeroZeroBeat you={you} />;
    case 'golden-marks': return <GoldenMarkBeat you={you} award={award} />;
    case 'three-ends': return <ThreeEndsBeat you={you} />;
    case 'all-ten': return <AllTenBeat you={you} />;
    case 'badge-end': return <BadgeEndBeat />;
    case 'roll-call': return <RollCallBeat />;
    case 'matchday-tape': return <MatchdayTapeBeat />;
    case 'kit-check': return <KitCheckBeat you={you} />;
    case 'finish-tape': return <FinishTapeBeat />;
    case 'finished-ground': return <FinishedGroundBeat />;
    default: return null;
  }
}

/* ── the summary ──────────────────────────────────────────────────────── */

function summaryArt(k: HeroArt, award: AwardDef, you: You): ReactNode {
  switch (k) {
    case 'last-space': return <LastSpaceCard you={you} />;
    case 'no-00': return <NoZeroZero look={you.look} name={you.nick} className="!w-full" />;
    case 'golden-marks': return <div className="flex justify-center"><NamePlate you={you} mark={<GoldenMark game={award.game ?? 'darts-501'} className="!size-[44px]" />} /></div>;
    case 'three-ends': return <RewardFigure look={you.look} threeEnds={{ games: DEMO_TREBLE, colors: TREBLE_COLORS }} className="w-full" />;
    case 'all-ten': return <RewardFigure look={you.look} allTen className="w-full" />;
    case 'badge-end': return <BadgeEndQuilt className="w-full" />;
    case 'roll-call': return <div className="flex justify-center"><RollCallLabel text="Name on the Shirt" className="text-[16px]" /></div>;
    case 'matchday-tape': return <MatchdayTape className="w-full" />;
    case 'kit-check': return <KitCheck name={you.nick} className="!w-full" />;
    case 'finish-tape': return <FinishTapeOnTurf className="w-full" />;
    case 'finished-ground': return <div className="relative aspect-[5/3] w-full overflow-hidden rounded-[10px]"><FinishedGroundArt /></div>;
    default: return null;
  }
}

function iconOf(k: HeroArt, award: AwardDef, you: You): ReactNode {
  switch (k) {
    case 'last-space': return <span className="relative block h-11 w-7"><LastSpaceFrame /></span>;
    case 'no-00': return <NoZeroZero look={you.look} name={you.nick} className="!w-8" />;
    case 'golden-marks': return <GoldenMark game={award.game ?? 'darts-501'} className="!size-9" />;
    case 'three-ends': return <RewardFigure look={you.look} threeEnds={{ games: DEMO_TREBLE, colors: TREBLE_COLORS }} className="h-11" />;
    case 'all-ten': return <RewardFigure look={you.look} allTen className="h-11" />;
    case 'badge-end': return <BadgeEndQuilt rows={2} className="w-12" />;
    case 'roll-call': return <RollCallLabel text="RC" className="text-[8px]" />;
    case 'matchday-tape': return <MatchdayTape className="w-11" />;
    case 'kit-check': return <Archive className="size-7 text-[#C08552]" />;
    case 'finish-tape': return <FinishTapeBall className="size-9" />;
    case 'finished-ground': return <span className="relative block h-8 w-12 overflow-hidden rounded-[4px]"><FinishedGroundArt align="xMidYMid" /></span>;
    default: return null;
  }
}

/** The v3 moment for `award`: its hero's beat, a plain rank card sewn, a summary with the hero. Base when no hero. */
export function v3Spec(award: AwardDef, you: You, base: Spec): Spec {
  const key = award.game ? 'goat' : award.id;
  const h = heroOf(key);
  if (!h || base.short) return base;
  const beat = beatOf(h.art, award, you);
  if (!beat) return base;
  const art = summaryArt(h.art, award, you);
  return {
    ...base,
    card: 'tier',
    cardProps: undefined,
    beat,
    hero: (card: ReactNode, phase: Phase) => (phase === 'summary' ? art : card),
    heroClass: WIDE.has(h.art) ? 'w-[min(86vw,320px)] @3xl:w-[340px]' : 'w-[180px] @3xl:w-[220px]',
    rewards: [{ icon: iconOf(h.art, award, you), name: h.name, where: h.where, action: 'wear', equip: EQUIP.item(`v3:${key}`) }],
  };
}
