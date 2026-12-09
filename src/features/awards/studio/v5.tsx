'use client';

/**
 * Reward Studio: the v5 set (docs/season3/COMPLETION-REWARDS-V5.md, owner 8 Dec): rare balls, boots, a stance, a
 * celebration, a tifo, a title animation, a card animation, a victory moment and a stadium; only 2 frames (The Last
 * Space and the white Perfect Season frame). Its rewards, their unlock beats (through CompletionMoment's `respec`), a
 * result-screen mock and the profile cabinet shelf.
 */

import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import type { FullBodyColors } from '@/features/zone-match/zoneMatch.fullBody';
import { cn } from '@/lib/utils';
import type { AwardDef } from '../catalog';
import type { Phase, Spec } from '../ceremony/completion';
import type { You } from '../ceremony/figure';
import { EQUIP } from '../profile/store';
import { completionFrame } from '../profile/completion';
import { FinishedGroundArt } from '../art/rewards/ground';
import { LastSpaceFrame } from '../art/rewards/marks';
import {
  AllTenBall, BadgeScarves, CLOCK_IN, ClockInFigure, FLAP_TITLES, FinishLineBall, FinishLineRoll, NoZeroZeroMove, PlacardPortrait, RigPlayer, STUD_BOOTS,
  SplitFlapTitle, StudBoot, StudPrints, TAKE_A_BOW_LENGTH, ThreeTouches, ThreeTouchesStill, V5Figure, takeABowShot,
} from '../art/rewards/v5';
import { DEMO_TREBLE } from '../rewards/stage';
import { LastSpaceBeat, LastSpaceCard, Stage } from './v3moments';
import { TREBLE_COLORS, ballOf, type Worn } from './worn';

export interface V5Reward {
  id: string;
  name: string;
  slot: string;
  why: string;
  /** Where it shows (the summary row). */
  where: string;
  worn: Partial<Worn> | null;
  art: (you: You) => ReactNode;
  icon: (you: You) => ReactNode;
}

/** The scarves' stand: three navy tiers in a 400 × 240 box. */
function StandBox({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn('relative aspect-[5/3] overflow-hidden rounded-[10px] bg-[#0E1B3D]', className)}>
      <svg viewBox="0 0 400 240" className="absolute inset-0 size-full" aria-hidden>
        {[0, 1, 2].map((i) => <rect key={i} x="0" y={92 + i * 40} width="400" height="34" fill={i % 2 ? '#1B2B55' : '#22346A'} />)}
        <rect x="0" y="212" width="400" height="28" fill="#3F9A4E" />
      </svg>
      {children}
    </div>
  );
}

function WhiteFrameCard({ className }: { className?: string }) {
  return <span className={cn('relative block aspect-[200/320]', className)}>{completionFrame('perfect-season', { date: '14 FEB 2027' })}</span>;
}

const NAME_ON_SHIRT = 'Name on the Shirt';
const SCARF_XS = [130, 200, 270] as const;

export const V5: Record<string, V5Reward[]> = {
  collector: [{
    id: 'last-space', name: 'The Last Space', slot: 'Frame · 1 of 2', why: 'A cream album frame: the last sticker slides under a red photo corner, “108/108”.', where: 'Your card, everywhere · the showdown panel',
    worn: { frame: 'last-space' }, art: (you) => <LastSpaceCard you={you} className="w-[132px]" />, icon: () => <span className="relative block h-11 w-7"><LastSpaceFrame /></span>,
  }],
  'all-extras': [{
    id: 'no-00', name: 'No. 00', slot: 'Card animation', why: 'Your avatar leans out of its own sticker and slips back as foil bands sweep.', where: 'Your profile card · the showdown card beat',
    worn: { sticker: 'no00-move' }, art: (you) => <NoZeroZeroMove look={you.look} name={you.nick} className="!w-[120px]" />, icon: (you) => <NoZeroZeroMove look={you.look} name={you.nick} className="!w-8" />,
  }],
  treble: [{
    id: 'three-touches', name: 'Three Touches', slot: 'Celebration', why: 'Left knee, right knee, the ball on the neck; a pennant for each of your three GOAT games snaps open.', where: 'When you win · the result screen',
    worn: { celebration: 'three-touches' }, art: (you) => <ThreeTouchesStill look={you.look} games={DEMO_TREBLE} colors={TREBLE_COLORS} className="h-[180px] w-[150px]" />,
    icon: (you) => <ThreeTouchesStill look={you.look} games={DEMO_TREBLE} colors={TREBLE_COLORS} className="h-11 w-9" />,
  }],
  'grand-slam': [{
    id: 'all-ten', name: 'All Ten', slot: 'Rare ball', why: 'A gold ball of ten panels, one game’s mark on each.', where: 'The showdown · every game that draws a ball',
    worn: { ball: 'all-ten' }, art: () => <AllTenBall className="size-[150px]" />, icon: () => <AllTenBall className="size-9" />,
  }],
  'complete-cabinet': [{
    id: 'badge-end', name: 'The Badge End', slot: 'Tifo animation', why: 'Your stand lifts three scarves with your pinned badges as you step onto the ball.', where: 'The showdown walkout',
    worn: { scarves: true }, art: () => <StandBox className="w-[220px]"><BadgeScarves delay={0.2} xs={SCARF_XS} base={214} size={1.9} /></StandBox>, icon: () => <StandBox className="w-16 !rounded-[4px]"><BadgeScarves delay={0} xs={SCARF_XS} base={214} size={1.9} /></StandBox>,
  }],
  'every-title': [{
    id: 'roll-call', name: 'Roll Call', slot: 'Title animation', why: 'A split-flap sign flips through your season’s titles and lands on the one you wear.', where: 'Your profile · the showdown name line',
    worn: { title: { text: NAME_ON_SHIRT, kind: 'flap' } }, art: () => <SplitFlapTitle titles={FLAP_TITLES} final={NAME_ON_SHIRT} className="text-[15px]" />,
    icon: () => <SplitFlapTitle titles={[]} final="Roll Call" className="text-[9px]" />,
  }],
  'ever-present': [{
    id: 'clock-in', name: 'Clock In', slot: 'Stance', why: 'Tap the wrist twice, roll the shoulders, settle with a foot on the ball.', where: 'The showdown',
    worn: { stance: 'clock-in' }, art: (you) => <V5Figure look={you.look} stance={CLOCK_IN} className="h-[180px]" />, icon: (you) => <V5Figure look={you.look} stance={CLOCK_IN} className="h-11" />,
  }],
  'full-locker': [{
    id: 'stud-check', name: 'Stud Check', slot: 'Boots', why: 'Cream boots with claret soles; in the walkout they leave two stud prints on the turf.', where: 'Your avatar everywhere · prints in the walkout',
    worn: { boots: 'stud' }, art: () => <StudBoot className="w-[150px]" />, icon: () => <StudBoot className="w-10" />,
  }],
  'road-complete': [{
    id: 'finish-line', name: 'Finish Line', slot: 'Rare ball', why: 'A checker-stripe ball with a big “50” that paints a finish line as it rolls.', where: 'The showdown · the result screen',
    worn: { ball: 'finish-line' }, art: () => <FinishLineBall className="size-[150px]" />, icon: () => <FinishLineBall className="size-9" />,
  }],
  'perfect-season': [
    {
      id: 'finished-ground', name: 'The Finished Ground', slot: 'Stadium', why: 'Your stadium, finished: canopies, the boards and “PERFECT SEASON · S3”.', where: 'The showdown backdrop · the result screen',
      worn: { ground: 'finished' }, art: () => <span className="relative block aspect-[5/3] w-[220px] overflow-hidden rounded-[10px]"><FinishedGroundArt /></span>,
      icon: () => <span className="relative block h-8 w-12 overflow-hidden rounded-[4px]"><FinishedGroundArt align="xMidYMid" /></span>,
    },
    {
      id: 'take-a-bow', name: 'Take a Bow', slot: 'Victory moment', why: 'You trap the ball and bow; the home stand flips its placards into your portrait, “PERFECT SEASON · S3”.', where: 'The result screen when you win',
      worn: { victory: 'bow' }, art: (you) => <PlacardPortrait look={you.look} name={you.nick} delay={0.2} className="w-[220px]" />,
      icon: (you) => <PlacardPortrait look={you.look} name={you.nick} delay={0} className="w-12 !rounded-[3px]" />,
    },
    {
      id: 'white-frame', name: 'Perfect Season frame', slot: 'Frame · 2 of 2', why: 'The white frame, every family’s tag sewn on.', where: 'Your card, everywhere',
      worn: { frame: 'perfect-season' }, art: () => <WhiteFrameCard className="w-[112px]" />, icon: () => <WhiteFrameCard className="w-7" />,
    },
  ],
};

/** v5 keys that keep today's rewards (page crest + pack; a GOAT's golden game item). */
export const V5_KEEPS_CURRENT = new Set(['album-page', 'goat']);

/* ── the beats ────────────────────────────────────────────────────────── */

function NoZeroZeroBeat({ you }: { you: You }) {
  return (
    <Stage caption="No. 00 · you lean out of your sticker">
      <NoZeroZeroMove look={you.look} name={you.nick} delay={0.5} className="!w-[190px]" />
    </Stage>
  );
}

function AllTenBeat() {
  return (
    <Stage caption="All Ten · ten games, one ball">
      <motion.div initial={{ x: -160, rotate: -540, scale: 0.4 }} animate={{ x: 0, rotate: 0, scale: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.3, 1] }}>
        <AllTenBall reveal={0.8} className="size-[220px]" />
      </motion.div>
    </Stage>
  );
}

const BEAT: Record<string, (you: You) => ReactNode> = {
  'last-space': (you) => <LastSpaceBeat you={you} />,
  'no-00': (you) => <NoZeroZeroBeat you={you} />,
  'three-touches': (you) => (
    <Stage caption="Three Touches · your three games">
      <ThreeTouches look={you.look} games={DEMO_TREBLE} colors={TREBLE_COLORS} className="h-[330px] w-[300px]" />
    </Stage>
  ),
  'all-ten': () => <AllTenBeat />,
  'badge-end': () => (
    <Stage caption="The Badge End · your stand lifts your badges">
      <StandBox className="w-[340px] max-w-full"><BadgeScarves delay={0.3} xs={SCARF_XS} base={214} size={1.9} /></StandBox>
    </Stage>
  ),
  'roll-call': () => (
    <Stage caption="Roll Call · every title, then yours">
      <SplitFlapTitle titles={FLAP_TITLES} final={NAME_ON_SHIRT} delay={0.3} step={0.24} className="text-[22px]" />
    </Stage>
  ),
  'clock-in': (you) => (
    <Stage caption="Clock In · on time, every day">
      <ClockInFigure look={you.look} className="h-[330px]" />
    </Stage>
  ),
  'stud-check': (you) => (
    <Stage caption="Stud Check · cream and claret">
      <V5Figure look={you.look} boots={STUD_BOOTS} ground={<StudPrints delay={0.4} />} className="h-[330px]" />
    </Stage>
  ),
  'finish-line': () => (
    <Stage caption="Finish Line · over the line at 50">
      <FinishLineRoll className="w-[320px]" />
    </Stage>
  ),
  'finished-ground': (you) => (
    <Stage caption="Take a Bow · The Finished Ground">
      <BowOnGround you={you} className="w-[350px]" />
    </Stage>
  ),
};

/** Take a Bow on The Finished Ground: the placards flip in the home stand, you bow in front (key it to replay). */
export function BowOnGround({ you, ball, boots, className }: { you: You; ball?: ReactNode; boots?: Partial<FullBodyColors>; className?: string }) {
  return (
    <div className={cn('relative aspect-[5/4.4] overflow-hidden rounded-[12px] bg-[#0B2210]', className)} data-bow-on-ground>
      <div className="absolute inset-x-0 top-0 aspect-[5/3]"><FinishedGroundArt night /></div>
      <PlacardPortrait look={you.look} name={you.nick} className="absolute left-[10%] top-[19%] w-[80%]" />
      <div className="absolute bottom-[2%] left-1/2 w-[22%] -translate-x-1/2">
        <RigPlayer look={you.look} shot={takeABowShot} length={TAKE_A_BOW_LENGTH} still={1.7} ball={ball ?? <FinishLineBall className="block size-full" />} bootColors={boots} className="w-full" />
      </div>
    </div>
  );
}

/** The summary hero for `id` (settled). */
function summaryOf(id: string, you: You): ReactNode {
  switch (id) {
    case 'last-space': return <LastSpaceCard you={you} />;
    case 'no-00': return <NoZeroZeroMove look={you.look} name={you.nick} delay={0.2} className="!w-full" />;
    case 'three-touches': return <ThreeTouchesStill look={you.look} games={DEMO_TREBLE} colors={TREBLE_COLORS} className="h-[300px] w-full" />;
    case 'all-ten': return <div className="flex justify-center"><AllTenBall className="w-[80%]" /></div>;
    case 'badge-end': return <StandBox className="w-full"><BadgeScarves delay={0} xs={SCARF_XS} base={214} size={1.9} /></StandBox>;
    case 'roll-call': return <div className="flex justify-center"><SplitFlapTitle titles={[]} final={NAME_ON_SHIRT} className="text-[18px]" /></div>;
    case 'clock-in': return <V5Figure look={you.look} stance={CLOCK_IN} className="mx-auto h-[300px]" />;
    case 'stud-check': return <div className="flex justify-center"><StudBoot className="w-[80%]" /></div>;
    case 'finish-line': return <FinishLineRoll delay={0} className="w-full" />;
    default: return null;
  }
}

const WIDE = new Set(['badge-end', 'finish-line', 'roll-call', 'stud-check']);

/** The v5 moment for `award`: its reward's own beat, then one summary with v5's rewards. Today's for page/GOAT. */
export function v5Spec(award: AwardDef, you: You, base: Spec): Spec {
  const key = award.game ? 'goat' : award.id;
  const list = V5[key];
  if (!list || base.short || V5_KEEPS_CURRENT.has(key)) return base;
  const first = list[0]!;
  const rewards = list.map((r) => ({ icon: r.icon(you), name: r.name, where: r.where, action: 'wear' as const, equip: EQUIP.item(`v5:${r.id}`) }));
  const beat = BEAT[first.id]?.(you);
  if (key === 'perfect-season') return { ...base, beat, rewards, statueStrip: false };
  const art = summaryOf(first.id, you);
  return {
    ...base,
    card: 'tier',
    cardProps: undefined,
    beat,
    hero: (card: ReactNode, phase: Phase) => (phase === 'summary' ? art : card),
    heroClass: WIDE.has(first.id) ? 'w-[min(86vw,320px)] @3xl:w-[340px]' : 'w-[180px] @3xl:w-[220px]',
    rewards,
  };
}

/* ── the result screen (mock) ─────────────────────────────────────────── */

function ResultPhone({ title, children, k }: { title: string; children: ReactNode; k: number }) {
  return (
    <div className="flex size-full flex-col bg-[#070D1F] font-poppins" data-result-mock={title}>
      <div className="px-6 pt-14 text-center">
        <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-white/50">Full time · Quiz Match</p>
        <p className="mt-2 text-[44px] font-black uppercase leading-none text-brand-yellow">You win</p>
        <p className="mt-2 text-[30px] font-extrabold tabular-nums leading-none">7 – 4</p>
      </div>
      <div key={k} className="relative mt-6 flex min-h-0 flex-1 items-center justify-center px-4">{children}</div>
      <div className="space-y-2 px-6 pb-10">
        <div className="flex items-center justify-between rounded-[14px] bg-white/[0.06] px-4 py-3 text-[15px] font-bold"><span>Ranked points</span><span className="text-[#7BE08F]">+24 RP</span></div>
        <div className="grid grid-cols-2 gap-2">
          <span className="grid h-12 place-items-center rounded-full bg-white/10 text-[13px] font-extrabold uppercase">Home</span>
          <span className="grid h-12 place-items-center rounded-full bg-brand-yellow text-[13px] font-extrabold uppercase text-[#0E1B3D]">Play again</span>
        </div>
      </div>
    </div>
  );
}

export function ResultScreens({ w, you, Phone }: { w: Worn; you: You; Phone: (p: { children: ReactNode }) => ReactNode }) {
  const [k, setK] = useState(0);
  const ball = ballOf(w);
  const boots = w.boots ? STUD_BOOTS : undefined;
  if (!w.victory && !w.celebration) return <p className="text-[12px] text-white/50">Nothing on the result screen: wear Take a Bow (Perfect Season) or Three Touches (Treble).</p>;
  return (
    <div className="space-y-3" data-studio-results>
      <button type="button" onClick={() => setK((x) => x + 1)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11px] font-bold uppercase hover:bg-white/15" data-studio-replay-result>
        <RotateCcw className="size-3" /> Replay result
      </button>
      <div className="flex flex-wrap gap-4">
        {w.victory && (
          <div className="w-full max-w-[300px]">
            <Phone>
              <ResultPhone title="take-a-bow" k={k}>
                <BowOnGround key={k} you={you} ball={ball} boots={boots} className="w-full" />
              </ResultPhone>
            </Phone>
            <p className="mt-1.5 text-[11px] text-white/50">Take a Bow · Perfect Season</p>
          </div>
        )}
        {w.celebration && (
          <div className="w-full max-w-[300px]">
            <Phone>
              <ResultPhone title="three-touches" k={k}>
                <ThreeTouches key={k} look={you.look} games={DEMO_TREBLE} colors={TREBLE_COLORS} ball={ball} bootColors={boots} className="h-[360px] w-[350px]" />
              </ResultPhone>
            </Phone>
            <p className="mt-1.5 text-[11px] text-white/50">Three Touches · Treble</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── the profile cabinet shelf: what the worn v5 rewards are ─────────── */

export function V5Shelf({ w, you }: { w: Worn; you: You }) {
  const all = Object.values(V5).flat();
  const has = (r: V5Reward) => !!r.worn && Object.entries(r.worn).every(([key, v]) => JSON.stringify(w[key as keyof Worn]) === JSON.stringify(v));
  const items = all.filter(has);
  if (items.length === 0) return null;
  return (
    <div className="mt-3" data-studio-v5-shelf>
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Completion rewards · {items.length}</p>
      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
        {items.map((r) => (
          <li key={r.id} className="flex min-w-0 flex-col items-center gap-1.5 rounded-[12px] bg-white/[0.06] p-2" data-shelf-item={r.id}>
            <span className="grid h-14 w-full place-items-center overflow-hidden">{r.icon(you)}</span>
            <span className="line-clamp-2 w-full text-center text-[10.5px] font-bold leading-tight">{r.name}</span>
            <span className="text-[9px] font-bold uppercase text-white/45">{r.slot}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
