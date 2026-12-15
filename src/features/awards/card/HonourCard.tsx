'use client';

/**
 * The honour card: one rank card for every awards view (ceremony, profile, in games, the showcase).
 *
 * ```tsx
 * <HonourCard
 *   frame={{ kind: 'tier', tier: 'GOAT' }}  // or an earned / store frame (FrameRef, drawn by FlairFrame)
 *   look={customization}                      // the avatar, drawn whole body
 *   tierLabel="GOAT" rpLabel="3410RP"
 *   country="AR"                              // round flag top left
 *   club={authUser.favorite_club}             // crest top right (leaderboard's BoardBadge); null or unknown: none
 *   hold={heldFromAward(award)}               // trophy in hand (+ a badge top left when there is no flag); null: none
 *   boots="gold" gloves armband kit           // what the figure wears
 *   frameOverride={<MyFrame />}              // optional: a custom frame drawn instead of the frame art
 *   className="w-[150px]"                     // any width: everything scales with it (cqw)
 * />
 * ```
 *
 * The full-body figure stands inside the frame's opening: clear of the band and its stars, feet above the tier name,
 * the tier name and RP above the earned frames' name plate. Season frames carry "S3" on their own medallion; every
 * other frame gets the season badge at the foot. The card is 200:320 and never draws outside its box.
 */

import type { ReactNode } from 'react';
import { HoldingTrophy } from '@/features/awards/art/HoldingTrophy';
import type { BallMetal } from '@/features/awards/art/GoldenBall';
import { TROPHIES, type TrophyId } from '@/features/awards/art/trophies';
import type { AwardDef } from '@/features/awards/catalog';
import { HeldWear, METAL_BOOTS, YouFigure, trophyHold, type Motion } from '@/features/awards/ceremony/figure';
import { Armband } from '@/features/awards/profile/art';
import { FlairFrame, isEarned, type FrameRef } from '@/features/flair/FlairFrame';
import { seasonMetal } from '@/features/flair/catalog';
import { METAL as FRAME_METAL } from '@/features/flair/art/flatFrames';
import { insetTransform } from '@/features/flair/art/band';
import { CARD_PATH } from '@/features/flair/cardShape';
import { frameWindow } from '@/features/flair/FrameWindowFigure';
import { CountryFlag } from '@/components/CountryFlag';
import { BoardBadge } from '@/features/leaderboard/components/BoardBadge';
import { clubOf } from '@/features/leaderboard/boards';
import { FULL_H, FULL_W } from '@/features/zone-match/zoneMatch.fullBody';
import { normalizeCountryCode } from '@/lib/geo/countryCode';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';

/** A results trophy in the figure's hands. */
export interface HeldTrophy {
  trophy: TrophyId;
  metal?: BallMetal;
  /** The plate's engraving ("S3", a game's name, "S3–S6"). */
  plate?: string;
  /** Team of the Season: your place in the XI. */
  spot?: number;
  /** Accessible name ("Golden Boot"). */
  label?: string;
}

/** A catalog result as the trophy you hold (its trophy, metal, plate and XI spot). */
export function heldFromAward(a: AwardDef): HeldTrophy | null {
  if (!a.trophy) return null;
  const t = trophyHold(a);
  return { trophy: t.trophy, metal: t.metal, plate: t.plate ?? a.plate ?? (a.when === 'era' ? 'S3–S6' : 'S3'), spot: t.spot, label: a.name };
}

export interface HonourCardProps {
  /** The frame; also picks the layout (figure window, text line, S3 badge). With `frameOverride` no S3 badge is drawn. */
  frame: FrameRef;
  /** A custom frame (new completion frames), filling the 200:320 box behind the figure in place of the frame art. */
  frameOverride?: ReactNode;
  look: AvatarCustomization;
  tierLabel: string;
  rpLabel?: string;
  /** ISO country: the round flag top left. */
  country?: string | null;
  /** Favourite club: catalogue id or stored name (`authUser.favorite_club`). */
  club?: string | null;
  /** The season on the foot badge (season frames show their own). */
  season?: number;
  hold?: HeldTrophy | null;
  /** Boots in a metal (the Boot results). */
  boots?: BallMetal | null;
  gloves?: boolean;
  /** The Ever-present armband. */
  armband?: boolean;
  /** The Grand Slam's golden kit. */
  kit?: boolean;
  /** Drawn over the figure in its upper-canvas units (496 × 543), like the armband: the Ever-present day band. */
  sleeve?: ReactNode;
  /**
   * A scene behind the figure, filling the frame's opening down to the figure's feet (the VS card: stadium, pitch,
   * ball). The figure stands in front of it; the frame's marks stay on the frame.
   */
  scene?: ReactNode;
  /** The opening for `scene` in card units (completion frames, whose art has no FlairFrame opening). */
  sceneWindow?: { x: number; y: number; w: number; h: number; r?: number };
  mirror?: boolean;
  className?: string;
}

/**
 * Where things stand, in card units (200 × 320). `top`/`h`: the figure's box (AvatarFullBody, 496:840, hair a little
 * under the box top, soles at 830/840). `text`: the tier name's top line. `badge`: the S3 badge's centre and size, for
 * frames without a medallion of their own (store and Season Pass frames keep their foot art clear: it sits above it).
 */
type Layout = { top: number; h: number; text: number; name: number; rp: number; badge: { cy: number; d: number } };
const LAYOUT: Record<'tier' | 'earned' | 'store' | 'road', Layout> = {
  // No band: the opening is the whole card above the badge at the foot.
  tier: { top: 28, h: 156, text: 190, name: 12, rp: 9, badge: { cy: 282, d: 32 } },
  // Stars on the band, the name plate at 224, the S3 medallion at the tip.
  earned: { top: 33, h: 135, text: 170, name: 10.5, rp: 8, badge: { cy: 284, d: 30 } },
  // A 21-unit band; pennants, balls and suns at the foot from about 250.
  store: { top: 36, h: 134, text: 172, name: 10.5, rp: 8, badge: { cy: 232, d: 26 } },
  // A wider band and the Season Pass plate at 273.
  road: { top: 38, h: 132, text: 172, name: 10.5, rp: 8, badge: { cy: 234, d: 26 } },
};
const layoutOf = (frame: FrameRef) => (frame.kind === 'tier' ? LAYOUT.tier : frame.kind === 'road' ? LAYOUT.road : frame.kind === 'store' ? LAYOUT.store : LAYOUT.earned);

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

const openingMasks = new Map<number, string>();
/** The card outline scaled in by the frame's band, as a CSS mask (FrameWindowFigure's opening). */
function openingMask(inset: number) {
  let v = openingMasks.get(inset);
  if (!v) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 320" preserveAspectRatio="none"><path d="${CARD_PATH}" transform="${insetTransform(inset)}" fill="#fff"/></svg>`;
    v = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
    openingMasks.set(inset, v);
  }
  return v;
}

/** The scene in the frame's opening: a given rectangle, else the frame's own opening cut at the feet line. */
function SceneLayer({ frame, layout, win, children }: { frame: FrameRef; layout: Layout; win?: HonourCardProps['sceneWindow']; children: ReactNode }) {
  const feet = layout.top + layout.h * (830 / 840) + 1.5;
  const inset = frameWindow(frame).inset;
  const box = win ?? { x: inset, y: inset, w: 200 - 2 * inset, h: feet - inset };
  const inner = (
    <div className="absolute overflow-hidden" style={{ left: pct(box.x, 200), top: pct(box.y, 320), width: pct(box.w, 200), height: pct(box.h, 320), borderRadius: win ? `${((win.r ?? 4) / 2).toFixed(2)}cqw` : undefined }}>
      {children}
    </div>
  );
  if (win) return <div className="absolute inset-0" data-card-scene="rect">{inner}</div>;
  const mask = openingMask(inset);
  return (
    <div className="absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }} data-card-scene="opening">
      {inner}
    </div>
  );
}

/** Long tier names step down so they stay on one line ("WORLD-CLASS", "STARTING 11"). */
function nameSize(label: string, base: number) {
  const k = label.length <= 7 ? 1 : label.length <= 10 ? 0.86 : label.length <= 12 ? 0.76 : 0.66;
  return `${(base * k).toFixed(2)}cqw`;
}

/** The figure in its honour gear: holding a trophy at the chest, or standing (or celebrating) with nothing in hand. */
export function HonourFigure({ look, hold, boots, gloves, armband, kit, motion = 'stand', statue, className }: {
  look: AvatarCustomization;
  hold?: HeldTrophy | null;
  boots?: BallMetal | null;
  gloves?: boolean;
  armband?: boolean;
  kit?: boolean;
  motion?: Motion;
  /** Drawn in stone (the Perfect Season statue). */
  statue?: boolean;
  className?: string;
}) {
  if (hold) {
    const held = kit ? { ...look, jersey: 'jersey_gold_champion' } : look;
    const wear: ReactNode = (
      <>
        {armband && <Armband held />}
        {(gloves || hold.trophy === 'glove') && <HeldWear trophy={hold.trophy} mode="chest" gloves />}
        {hold.trophy === 'nations-globe' && <HeldWear trophy={hold.trophy} mode="chest" captain />}
      </>
    );
    const bootColors = boots ? METAL_BOOTS[boots] : kit ? METAL_BOOTS.gold : hold.trophy === 'boot' ? METAL_BOOTS[hold.metal ?? 'gold'] : undefined;
    return (
      <div className={className} style={statue ? { filter: 'grayscale(1) brightness(1.18) contrast(0.78)' } : undefined}>
        <HoldingTrophy look={held} trophy={hold.trophy} metal={hold.metal} plate={hold.plate} spot={hold.spot} mode="chest" bootColors={bootColors} wear={wear} className="w-full" />
      </div>
    );
  }
  return <YouFigure look={look} motion={motion} boots={boots ?? undefined} goldKit={kit} goldGloves={gloves} armband={armband} statue={statue} className={className} />;
}

/** The season badge at the foot: the season frames' medallion, for frames that have none. */
function SeasonBadge({ season, metal, at }: { season: number; metal: keyof typeof FRAME_METAL; at: Layout['badge'] }) {
  const m = FRAME_METAL[metal];
  const d = at.d / 2;
  return (
    <div className="absolute flex items-center justify-center rounded-full font-poppins font-black leading-none"
      style={{ left: `${50 - d / 2}%`, width: `${d}%`, top: `calc(${pct(at.cy, 320)} - ${d / 2}cqw)`, height: `${d}cqw`, background: '#0F1E36', border: `${(d * 0.1).toFixed(2)}cqw solid ${m.base}`, color: m.light, fontSize: `${(d * 0.39).toFixed(2)}cqw` }}
      aria-label={`Season ${season}`} role="img" data-card-season>
      S{season}
    </div>
  );
}

/** A round slot on the card's shoulder (the club crest on the right, the held trophy on the left). */
function Shoulder({ side, children, label, data }: { side: 'left' | 'right'; children: ReactNode; label: string; data: string }) {
  return (
    <div className={cn('absolute flex items-center justify-center rounded-full', side === 'right' ? 'right-[5%]' : 'left-[5%]')}
      style={{ top: '9.5%', width: '19%', height: '19cqw', background: '#0F1E36', border: '0.9cqw solid rgba(255,255,255,0.85)' }}
      role="img" aria-label={label} {...{ [data]: '' }}>
      {children}
    </div>
  );
}

export function HonourCard({ frame, frameOverride, look, tierLabel, rpLabel, country, club, season = 3, hold, boots, gloves, armband, kit, sleeve, scene, sceneWindow, mirror = false, className }: HonourCardProps) {
  // A bespoke completion frame supplies its own opening. All wearable frames use
  // the same full-size player, with only the engraving and medal moving below it.
  const base = layoutOf(frame);
  const L = frameOverride || frame.kind === 'tier' ? base : {
    ...base, h: LAYOUT.tier.h, top: 32,
    text: frame.kind === 'award' ? 207 : 191,
    name: 10, rp: 8,
    badge: { cy: 241, d: 20 },
  };
  const w = (L.h * FULL_W) / FULL_H;
  const crest = clubOf(club);
  const flag = normalizeCountryCode(country);
  // Completion frames (frameOverride) carry their own woven S3 tag; never add the metal medallion to them.
  const ownMedal = frame.kind === 'award' || frame.kind === 'season' || frame.kind === 'wl' || frameOverride != null;
  const badgeMetal = frame.kind === 'tier' ? seasonMetal(frame.tier) : 'gold';
  const Held = hold ? TROPHIES[hold.trophy].Component : null;
  return (
    <div className={cn('@container relative aspect-[200/320] w-[150px] shrink-0 select-none', className)} data-honour-card={frame.kind} data-earned={isEarned(frame) || undefined}>
      {frameOverride ? <div className="absolute inset-0" data-card-frame-override>{frameOverride}</div> : <FlairFrame playerCard frame={frame} words labelled />}
      {scene && <SceneLayer frame={frame} layout={L} win={sceneWindow}>{scene}</SceneLayer>}
      <div className="absolute" style={{ left: pct(100 - w / 2, 200), width: pct(w, 200), top: pct(L.top, 320) }} data-card-figure>
        <HonourFigure look={look} hold={hold} boots={boots} gloves={gloves} armband={armband} kit={kit} className={cn('w-full', mirror && '-scale-x-100')} />
        {sleeve && <div className={cn('absolute inset-0', mirror && '-scale-x-100')}>{sleeve}</div>}
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: pct(L.text, 320) }} data-card-rank>
        <div className="max-w-[78%] whitespace-nowrap font-poppins font-semibold uppercase leading-none text-white [text-shadow:0_1.2cqw_0_rgba(0,0,0,0.3)]" style={{ fontSize: nameSize(tierLabel, L.name) }}>
          {tierLabel}
        </div>
        {rpLabel && (
          <div className="mt-[1.6cqw] font-poppins font-semibold uppercase tabular-nums leading-none text-brand-yellow [text-shadow:0_1.2cqw_0_rgba(0,0,0,0.3)]" style={{ fontSize: `${L.rp}cqw` }}>
            {rpLabel}
          </div>
        )}
      </div>
      {crest && (
        <Shoulder side="right" label={crest.label} data="data-card-club">
          <BoardBadge kind="club" value={crest.id} className="size-[72%]" />
        </Shoulder>
      )}
      {flag && (
        <Shoulder side="left" label={flag.toUpperCase()} data="data-card-flag">
          <span className="block size-[84%] overflow-hidden rounded-full">
            <CountryFlag code={flag} shape="1x1" className="!block !size-full" style={{ backgroundSize: 'cover' }} />
          </span>
        </Shoulder>
      )}
      {!flag && hold && Held && (
        <Shoulder side="left" label={`Holding: ${hold.label ?? TROPHIES[hold.trophy].name}`} data="data-card-hold">
          <span className="flex h-[78%] items-end justify-center">
            <Held metal={hold.metal ?? TROPHIES[hold.trophy].metals[0]} plate={hold.plate} spot={hold.spot} className="h-full w-auto" />
          </span>
        </Shoulder>
      )}
      {!ownMedal && <SeasonBadge season={season} metal={badgeMetal} at={L.badge} />}
    </div>
  );
}
