'use client';

import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { AvatarFullBody, GLOVE_HANDS, type FullBodyEls, applyFullBodyPose } from '@/features/zone-match/AvatarFullBody';
import { ARM, ARMS_REST, STAND, celebratePose, reachArm, runPose, type ArmPose, type FullBodyColors } from '@/features/zone-match/zoneMatch.fullBody';
import type { BallMetal } from '@/features/awards/art/GoldenBall';
import type { HoldMode } from '@/features/awards/art/HoldingTrophy';
import type { TrophyId } from '@/features/awards/art/trophies';
import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { useMyLoadout } from '@/features/stage/myLoadout';
import type { HomeStadiumId } from '@/features/stadiums/catalog';
import { useAuthStore } from '@/stores/auth.store';
import type { AvatarCustomization } from '@/types/game';
import { GOAT_GAMES, type AwardDef } from '@/features/awards/catalog';
import { BRONZE, GOLD, SILVER, type Metal } from './art';

/** You: your avatar and home ground (the stage's loadout), and your nickname (signed out: the playground's "Vos"). */
export interface You {
  look: AvatarCustomization;
  nick: string;
  stadium: HomeStadiumId;
}

export function useYou(): You {
  const loadout = useMyLoadout(YOU_PRESET.look);
  const nickname = useAuthStore((s) => s.user?.nickname);
  return useMemo(() => ({ look: loadout.look, nick: (nickname || 'Vos').toUpperCase(), stadium: loadout.stadium ?? 'floodlit' }), [loadout.look, nickname, loadout.stadium]);
}

export const METAL: Record<BallMetal, Metal> = { gold: GOLD, silver: SILVER, bronze: BRONZE };
const bootOf = (m: Metal): Partial<FullBodyColors> => ({ boots: m.base, bootShade: m.dark, bootTrim: m.light, sole: m.ink, laces: m.pale });
const GOLD_BOOT = bootOf(GOLD);
/** Both boots in a metal (the Boots results), for AvatarFullBody's / HoldingTrophy's `bootColors`. */
export const METAL_BOOTS: Record<BallMetal, { L: Partial<FullBodyColors>; R: Partial<FullBodyColors> }> = {
  gold: { L: GOLD_BOOT, R: GOLD_BOOT },
  silver: { L: bootOf(SILVER), R: bootOf(SILVER) },
  bronze: { L: bootOf(BRONZE), R: bootOf(BRONZE) },
};
const GOLD_KIT: Partial<FullBodyColors> = { shorts: GOLD.base, shortsShade: GOLD.dark, socks: GOLD.base, sockShade: GOLD.dark, sockBand: GOLD.light, ...GOLD_BOOT };

const RAISED: ArmPose = {
  L: { upper: -150, fore: -172, hand: -178, shape: 'fist' },
  R: { upper: 150, fore: 172, hand: 178, shape: 'fist' },
};

export type Motion = 'stand' | 'walk' | 'celebrate';

/**
 * Your full figure for the ceremony: standing, walking (a slow stride in place; the caller moves it) or celebrating
 * (jumps with fists up). Metal boots, a golden kit, golden gloves and the armband are drawn on it.
 */
export function YouFigure({ look, motion = 'stand', boots, goldKit, goldGloves, armband, statue, className, style }: {
  look: AvatarCustomization;
  motion?: Motion;
  /** Boots in a metal (the Boots results). */
  boots?: BallMetal;
  goldKit?: boolean;
  goldGloves?: boolean;
  armband?: boolean;
  statue?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  const els = useRef<FullBodyEls | null>(null);
  const lift = useRef<HTMLDivElement>(null);
  const onEls = useCallback((e: FullBodyEls) => void (els.current = e), []);
  const live = !reduce && motion !== 'stand';

  useEffect(() => {
    if (!live) return;
    let raf = 0;
    const t0 = performance.now();
    const lifted = lift.current;
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const e = els.current;
      if (e) {
        if (motion === 'walk') applyFullBodyPose(e, runPose(t * 1.6, 0.3));
        else {
          applyFullBodyPose(e, { ...celebratePose(t), arms: RAISED });
          const c = (t % 0.85) / 0.85;
          const air = c > 0.25 && c < 0.8 ? Math.sin((Math.PI * (c - 0.25)) / 0.55) : 0;
          if (lifted) lifted.style.transform = `translateY(${(-9 * air).toFixed(2)}%)`;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (els.current) applyFullBodyPose(els.current, STAND);
      if (lifted) lifted.style.transform = '';
    };
  }, [live, motion]);

  const look2 = useMemo(() => (goldKit ? { ...look, jersey: 'jersey_yellow' } : look), [look, goldKit]);
  const pose = useMemo(() => (motion === 'celebrate' ? { ...STAND, arms: RAISED } : STAND), [motion]);
  const overlay = goldGloves || armband ? <Extras gloves={goldGloves} armband={armband} /> : undefined;
  return (
    <div ref={lift} className={className} style={{ ...style, filter: statue ? STATUE_FILTER : style?.filter }} data-you-figure={motion}>
      <AvatarFullBody
        customization={look2}
        pose={pose}
        onEls={onEls}
        movingArms={motion === 'celebrate'}
        bootColors={goldKit ? METAL_BOOTS.gold : boots ? METAL_BOOTS[boots] : undefined}
        kit={goldKit ? GOLD_KIT : undefined}
        upperOverlay={overlay}
      />
    </div>
  );
}

/** Stone statue: the figure in one flat stone grey (a filter on flat art; no light effects). */
const STATUE_FILTER = 'grayscale(1) brightness(1.18) contrast(0.78)';

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;

/** Upper-body art units are 496 × 543 (AvatarFullBody). */
function Extras({ gloves, armband }: { gloves?: boolean; armband?: boolean }) {
  // The art's own raised arms are ARMS_REST: the band sits on the upper arm, on the sleeve.
  const theta = ARMS_REST.L.upper;
  const [sx, sy] = ARM.shoulder.L;
  const along = 58;
  const bx = sx + along * Math.sin((theta * Math.PI) / 180);
  const by = sy + along * Math.cos((theta * Math.PI) / 180);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0" style={{ aspectRatio: '496 / 543' }}>
      {gloves &&
        (['L', 'R'] as const).map((h) => {
          const [x0, y0, x1, y1] = GLOVE_HANDS[h].box;
          return (
            <div key={h} className="absolute" style={{ left: pct(x0 - 8, 496), top: pct(y0 - 6, 543), width: pct(x1 - x0 + 16, 496), height: pct(y1 - y0 + 14, 543) }}>
              <GloveOnHand mirror={h === 'R'} />
            </div>
          );
        })}
      {armband && (
        <svg viewBox="0 0 496 543" className="absolute inset-0 size-full overflow-visible" data-armband>
          <Band x={bx} y={by} theta={theta} />
        </svg>
      )}
    </div>
  );
}

function GloveOnHand({ mirror }: { mirror: boolean }) {
  return (
    <svg viewBox="0 0 60 80" className="size-full" style={{ transform: mirror ? 'scaleX(-1)' : undefined }} aria-hidden>
      <GloveShape />
    </svg>
  );
}

function Band({ x, y, theta, captain = false }: { x: number; y: number; theta: number; captain?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${-theta})`}>
      <rect x={-40} y={-15} width={80} height={30} rx={6} fill={GOLD.base} />
      <rect x={-40} y={-15} width={80} height={8} rx={4} fill={GOLD.light} />
      <rect x={-40} y={9} width={80} height={6} rx={3} fill={GOLD.dark} />
      {captain && (
        <text x={0} y={7} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="16" fill={GOLD.ink} transform={`rotate(${theta})`}>
          C
        </text>
      )}
    </g>
  );
}

/**
 * The trophy hold's hands, as HoldingTrophy places them (art/HoldingTrophy's spec for these two trophies, copied: it
 * isn't exported): wrists at the plinth's sides, palms up.
 */
const HOLD_SPEC: Partial<Record<TrophyId, { half: number; scale: Record<HoldMode, number> }>> = {
  glove: { half: 24, scale: { chest: 1.7, lift: 2.4 } },
  'nations-globe': { half: 24, scale: { chest: 1.7, lift: 2.9 } },
};
const HAND_Y: Record<HoldMode, number> = { chest: 410, lift: 36 };

/**
 * What you wear while holding a trophy, for HoldingTrophy's `wear`: keeper gloves on the gripping hands (the Glove) or
 * the captain's armband on the upper arm (the Nations Globe).
 */
export function HeldWear({ trophy, mode, gloves, captain }: { trophy: TrophyId; mode: HoldMode; gloves?: boolean; captain?: boolean }) {
  const spec = HOLD_SPEC[trophy] ?? { half: 24, scale: { chest: 1.7, lift: 2.4 } };
  const spread = (spec.half + 4) * spec.scale[mode];
  const hy = HAND_Y[mode];
  const wrists = { L: [248 - spread, hy], R: [248 + spread, hy] } as const;
  const theta = reachArm('L', wrists.L[0], wrists.L[1], 180, 'flat').upper;
  const [sx, sy] = ARM.shoulder.L;
  const along = 62;
  return (
    // z-index 1: over the held trophy (drawn after this layer), so the gloved hands read as gripping its plinth.
    <svg viewBox="0 0 496 543" className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ aspectRatio: '496 / 543', zIndex: 1 }} aria-hidden data-held-wear>
      {captain && <Band x={sx + along * Math.sin((theta * Math.PI) / 180)} y={sy + along * Math.cos((theta * Math.PI) / 180)} theta={theta} captain />}
      {gloves &&
        (['L', 'R'] as const).map((h) => (
          // Hand points straight up from the wrist (HoldingTrophy's hand angle 180).
          <svg key={h} x={wrists[h][0] - 42} y={wrists[h][1] - 100} width={84} height={112} viewBox="0 0 60 80" overflow="visible">
            {/* Thumbs toward the trophy. */}
            <g transform={h === 'L' ? 'translate(60 0) scale(-1 1)' : undefined}>
              <GloveShape />
            </g>
          </svg>
        ))}
    </svg>
  );
}

function GloveShape() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={10 + i * 10} y={4 + (i === 1 || i === 2 ? 0 : 6)} width="10" height="38" rx="5" fill={i % 2 ? GOLD.light : GOLD.base} />
      ))}
      <rect x="2" y="26" width="12" height="28" rx="6" fill={GOLD.base} transform="rotate(-20 8 40)" />
      <rect x="8" y="30" width="44" height="36" rx="12" fill={GOLD.base} />
      <rect x="8" y="62" width="44" height="14" rx="4" fill={GOLD.dark} />
    </>
  );
}

/** Your place in the Team of the Season's 4-3-3 (the plaque's `spot`): the centre of midfield. */
export const TEAM_SPOT = 6;

/** The demo player's country for the Nations Globe (a label on a flag; no real players or clubs). */
export const NATION = { name: 'Argentina' } as const;

/** A flat flag: three bands and a plain sun. */
export function NationFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 60" className={className} aria-label={NATION.name} role="img" data-nation-flag>
      <rect width="90" height="60" fill="#74ACDF" />
      <rect y="20" width="90" height="20" fill="#FFFFFF" />
      <circle cx="45" cy="30" r="6" fill="#F6B40E" />
    </svg>
  );
}

/** HoldingTrophy's props for a result: its trophy and metal, plate, XI spot, boots and what you wear holding it. */
export function trophyHold(a: AwardDef) {
  const trophy = (a.trophy ?? 'golden-ball') as TrophyId;
  const metal: BallMetal = a.metal ?? 'gold';
  const plate = a.plate ?? (a.when === 'era' ? 'S3–S6' : trophy === 'season-cup' && a.game ? GOAT_GAMES.find((g) => g.id === a.game)!.name : undefined);
  return {
    trophy,
    metal,
    plate,
    spot: trophy === 'team-of-season' ? TEAM_SPOT : undefined,
    bootColors: trophy === 'boot' ? METAL_BOOTS[metal] : undefined,
    wear: (mode: HoldMode): ReactNode =>
      trophy === 'glove' ? <HeldWear trophy={trophy} mode={mode} gloves /> : trophy === 'nations-globe' ? <HeldWear trophy={trophy} mode={mode} captain /> : undefined,
  };
}
