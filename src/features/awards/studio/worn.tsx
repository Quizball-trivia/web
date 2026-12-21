'use client';

/**
 * Reward Studio: what a player wears, as one value (`Worn`), and how each surface draws it. The current set (the
 * catalogue) and the v3 proposal both map their rewards to it, so every surface shows either set the same way.
 */

import type { ReactNode } from 'react';
import { FlairFrame } from '@/features/flair/FlairFrame';
import { FrameWindowFigure } from '@/features/flair/FrameWindowFigure';
import { FRAME_WINDOW, HoloSticker, LockerSwing, StatueAtGate, WovenTitleLabel } from '@/features/awards/art/completion';
import { MarbleSeal } from '@/features/awards/art/completion/marks';
import type { ShowdownLoadout } from '@/features/showdown/loadout';
import { cn } from '@/lib/utils';
import type { GoatGame } from '../catalog';
import { PageCrestFor, useCompletedPage } from '../ceremony/album';
import { BandFigure } from '../ceremony/beats';
import { YouFigure, type You } from '../ceremony/figure';
import { MomentCard } from '../ceremony/kit';
import { choiceById, refOf } from '../moments/frames';
import { COMPLETION_ART, completionFrame } from '../profile/completion';
import { GAME_COLOR } from '../profile/data';
import { ALL_TEN_JERSEY, ALL_TEN_LOWER, AllTenUpper, KitCheckDrawer, RewardFigure, THREE_ENDS, ThreeEndsScarf } from '../art/rewards/figure';
import { FinishedGroundArt } from '../art/rewards/ground';
import { BadgeEndQuilt, FinishTapeBall, GoldenMark, LAST_SPACE_WINDOW, LastSpaceFrame, MatchdayTapeOnSleeve, NoZeroZero, RollCallLabel } from '../art/rewards/marks';
import { DEMO_TREBLE } from '../rewards/stage';
import { AllTenBall, BadgeScarves, CLOCK_IN, CLOCK_IN_LENGTH, FLAP_TITLES, FinishLineBall, FinishLinePaint, NoZeroZeroMove, STUD_BOOTS, SplitFlapTitle, StudPrints, V5Figure, clockInPose } from '../art/rewards/v5';

export interface Title {
  text: string;
  kind: 'plain' | 'woven' | 'roll' | 'marble' | 'flap';
}

export interface Worn {
  /** A cloth frame (its completion award id) or v3's 'last-space'. */
  frame?: string;
  title?: Title;
  /** v3: a GOAT golden mark beside the name. */
  mark?: GoatGame;
  /** Today: the award chip (a GOAT's golden item). */
  special?: string;
  goldKit?: boolean;
  allTen?: boolean;
  threeEnds?: boolean;
  dayBand?: boolean;
  tape?: boolean;
  ball?: 'finish' | 'all-ten' | 'finish-line';
  /** v5 No. 00: the card animation (you lean out of the sticker). */
  sticker?: 'holo' | 'no00' | 'no00-move';
  /** v5 Stud Check. */
  boots?: 'stud';
  /** v5 Clock In. */
  stance?: 'clock-in';
  /** v5 Three Touches (the result screen when you win). */
  celebration?: 'three-touches';
  /** v5 Take a Bow (the result screen when you win). */
  victory?: 'bow';
  /** v5 The Badge End: three scarves on the stand. */
  scarves?: boolean;
  /** Today: Full Locker's Locker door. v3: Kit Check's drawer. */
  locker?: boolean;
  drawer?: boolean;
  quilt?: boolean;
  ground?: 'finished';
  crest?: boolean;
  statue?: boolean;
}

export const merge = (list: Partial<Worn>[]): Worn => Object.assign({}, ...list);
export const TREBLE_COLORS = [GAME_COLOR[DEMO_TREBLE[0]], GAME_COLOR[DEMO_TREBLE[1]], GAME_COLOR[DEMO_TREBLE[2]]] as const;
const TIER = choiceById('tier:Legend')!;
export const RP = 2840;

/* ── the card: frame + figure ─────────────────────────────────────────── */

/** The frame's art (fills a 200:320 box). */
export function FrameOf({ w, nick, backdrop = true }: { w: Worn; nick: string; backdrop?: boolean }) {
  if (w.frame === 'last-space') return <LastSpaceFrame backdrop={backdrop} />;
  if (w.frame && w.frame in COMPLETION_ART) return <>{completionFrame(w.frame, { date: '14 FEB 2027', backdrop })}</>;
  return <FlairFrame frame={refOf(TIER, nick)} size="card" />;
}

/** The figure as the reward dresses it (496:840). */
export function FigureOf({ w, you, className }: { w: Worn; you: You; className?: string }) {
  if (w.boots || w.stance || w.ball === 'all-ten' || w.ball === 'finish-line') {
    return <V5Figure look={you.look} ball={ballOf(w)} boots={w.boots ? STUD_BOOTS : undefined} stance={w.stance ? CLOCK_IN : undefined} className={className} />;
  }
  if (w.allTen || w.threeEnds || w.tape || w.ball) {
    return <RewardFigure look={you.look} allTen={w.allTen} threeEnds={w.threeEnds ? { games: DEMO_TREBLE, colors: TREBLE_COLORS } : undefined} tape={w.tape} ball={w.ball ?? 'plain'} className={className} />;
  }
  if (w.dayBand) return <div className={className}><BandFigure you={you} /></div>;
  return <YouFigure look={you.look} goldKit={w.goldKit} className={className} style={{ aspectRatio: '496 / 840' }} />;
}

/** A small framed avatar (rows, seats), `width` px. */
export function MiniCard({ w, you, width }: { w: Worn; you: You; width: number }) {
  return (
    <span className="relative block shrink-0" style={{ width, height: Math.round((width * 320) / 200) }} data-mini-card={w.frame ?? 'tier'}>
      <span className="absolute inset-0"><FrameOf w={w} nick={you.nick} /></span>
      <FrameWindowFigure frame={refOf(TIER, you.nick)} customization={w.allTen ? { ...you.look, jersey: ALL_TEN_JERSEY } : w.goldKit ? { ...you.look, jersey: 'jersey_gold_champion' } : you.look} cardWidth={width} />
    </span>
  );
}

export function TitleOf({ t, size = 11 }: { t: Title; size?: number }) {
  if (t.kind === 'woven') return <WovenTitleLabel text={t.text} className="text-[1em]" />;
  if (t.kind === 'roll') return <RollCallLabel text={t.text} className="text-[1em]" />;
  if (t.kind === 'flap') return <SplitFlapTitle titles={FLAP_TITLES} final={t.text} className="text-[0.8em]" />;
  if (t.kind === 'marble') return <MarbleSeal text={t.text} className="text-[0.8em]" />;
  return <span className="inline-flex rounded-[4px] bg-[#F3EBD6] px-1.5 py-0.5 font-extrabold uppercase leading-none tracking-[0.06em] text-[#13234F]" style={{ fontSize: size * 0.8 }}>{t.text}</span>;
}

/** The name with what sits beside and under it. */
export function NameLine({ w, you, size = 15 }: { w: Worn; you: You; size?: number }) {
  const page = useCompletedPage();
  return (
    <span className="block min-w-0">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 truncate font-extrabold uppercase leading-none" style={{ fontSize: size }}>{you.nick}</span>
        {w.mark && <GoldenMark game={w.mark} className="!size-[1.3em] shrink-0" />}
        {w.crest && <span className="shrink-0" style={{ width: Math.max(18, size * 1.3) }} data-pinned-crest><PageCrestFor page={page} compact className="w-full" /></span>}
      </span>
      {w.title && <span className="mt-1 block max-w-full overflow-hidden" style={{ fontSize: size * 0.72 }}><TitleOf t={w.title} size={size * 0.72} /></span>}
    </span>
  );
}

/* ── the showdown ─────────────────────────────────────────────────────── */

/** The real showdown's side for what is worn (unset fields leave it as it is). */
export function loadoutOf(w: Worn, you: You): ShowdownLoadout {
  const l: ShowdownLoadout = { stadium: 'floodlit', night: true, stance: 'thumbs', badgeCount: 48 };
  if (w.frame === 'last-space') {
    Object.assign(l, { frame: refOf(TIER, you.nick), frameOverride: <LastSpaceFrame backdrop={false} />, frameId: 'last-space', sceneWindow: LAST_SPACE_WINDOW });
  } else if (w.frame && w.frame in COMPLETION_ART) {
    const id = w.frame as keyof typeof COMPLETION_ART;
    Object.assign(l, { frame: refOf(TIER, you.nick), frameOverride: completionFrame(id, { date: '14 FEB 2027', backdrop: false }), frameId: id, sceneWindow: FRAME_WINDOW[COMPLETION_ART[id]], marksInWindow: id === 'grand-slam' || id === 'collector' });
  }
  if (w.title) l.title = { text: w.title.text, seal: 'gold', woven: w.title.kind === 'woven' || w.title.kind === 'roll' };
  if (w.special) l.special = w.special;
  if (w.goldKit) l.kit = true;
  if (w.dayBand) l.dayBand = true;
  if (w.allTen) l.kitArt = { jersey: ALL_TEN_JERSEY, overlay: <AllTenUpper />, lower: ALL_TEN_LOWER };
  if (w.threeEnds) l.stanceArt = { stance: THREE_ENDS, overlay: <ThreeEndsScarf games={DEMO_TREBLE} colors={TREBLE_COLORS} /> };
  if (w.tape) l.armbandArt = <MatchdayTapeOnSleeve />;
  if (w.ball === 'finish') l.ballSkin = <FinishTapeBall className="block size-full" />;
  if (w.ball === 'all-ten' || w.ball === 'finish-line') l.ballSkin = ballOf(w);
  if (w.title?.kind === 'flap') l.titleArt = <SplitFlapTitle titles={FLAP_TITLES} final={w.title.text} delay={1.2} className="text-[0.8em]" />;
  if (w.boots) l.bootArt = STUD_BOOTS;
  if (w.stance === 'clock-in') l.stanceArt = { stance: CLOCK_IN, beat: CLOCK_IN_BEAT };
  if (w.boots || w.ball === 'finish-line') {
    l.groundArt = (
      <>
        {w.ball === 'finish-line' && <FinishLinePaint delay={0.4} />}
        {w.boots && <StudPrints delay={0.3} />}
      </>
    );
  }
  if (w.sticker === 'no00-move') l.featuredSticker = <NoZeroZeroMove look={you.look} name={you.nick} delay={1.4} className="!w-full" />;
  // Left of the figure, clear of it in both the wide (figure centred) and phone (figure left) crops.
  if (w.scarves) l.tifo = <BadgeScarves delay={1.1} xs={SCARVES_AT} />;
  if (w.mark) l.goldenMark = <GoldenMark game={w.mark} className="!size-full" />;
  if (w.sticker === 'no00') l.featuredSticker = <NoZeroZero look={you.look} name={you.nick} className="!w-full" />;
  if (w.sticker === 'holo') l.featuredSticker = <HoloSticker look={you.look} name={you.nick} className="!w-full" />;
  if (w.drawer) l.cardAnimation = <KitCheckDrawer />;
  if (w.quilt) l.tifo = <QuiltTifo />;
  if (w.ground === 'finished') l.stadiumScene = <FinishedGroundArt night />;
  return l;
}

const SCARVES_AT = [106, 130, 154] as const;
const CLOCK_IN_BEAT = { length: CLOCK_IN_LENGTH, pose: clockInPose };

/** The worn rare ball's art (fills its box). */
export function ballOf(w: Worn) {
  if (w.ball === 'all-ten') return <AllTenBall className="block size-full" />;
  if (w.ball === 'finish-line') return <FinishLineBall className="block size-full" />;
  if (w.ball === 'finish') return <FinishTapeBall className="block size-full" />;
  return undefined;
}

/** The Badge End on the lowest tier only (scene units: a thin strip just above the ground line). */
const QUILT_AT = { x: 60, y: 202, w: 280 };
function QuiltTifo() {
  return (
    <div className="absolute" style={{ left: `${(QUILT_AT.x / 400) * 100}%`, top: `${(QUILT_AT.y / 240) * 100}%`, width: `${(QUILT_AT.w / 400) * 100}%` }}>
      <BadgeEndQuilt rows={2} className="w-full" />
    </div>
  );
}

/* ── extras shown on the profile ─────────────────────────────────────── */

export function ProfileExtras({ w, you, className }: { w: Worn; you: You; className?: string }): ReactNode {
  const page = useCompletedPage();
  const bits: ReactNode[] = [];
  if (w.crest) bits.push(<PageCrestFor key="c" page={page} className="w-[52px]" />);
  if (w.sticker === 'holo') bits.push(<HoloSticker key="h" look={you.look} name={you.nick} className="!w-[78px]" />);
  if (w.sticker === 'no00-move') bits.push(<NoZeroZeroMove key="m" look={you.look} name={you.nick} className="!w-[84px]" />);
  if (w.sticker === 'no00') bits.push(<NoZeroZero key="n" look={you.look} name={you.nick} className="!w-[84px]" />);
  if (w.statue) bits.push(<StatueAtGate key="s" look={you.look} className="!w-[96px] !rounded-[6px]" />);
  if (w.locker) bits.push(<LockerSwing key="l" name={you.nick.slice(0, 7)} replay={false} className="!w-[86px]"><MomentCard kind="tier" you={you} family="locker" /></LockerSwing>);
  if (bits.length === 0) return null;
  return <div className={cn('flex flex-wrap items-end gap-3', className)}>{bits}</div>;
}
