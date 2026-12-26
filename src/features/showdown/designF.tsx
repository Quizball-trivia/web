'use client';

/**
 * Showdown design F, clean face-off (prototype), no frames: both players stand at the bottom on the pitch of Kick Off's
 * 3D stadium ('kickoff'), a 2D stadium ('flat') or the app background ('none'). Above each, its info in large type:
 * name, country and club, the rank patch with the rank name and Elo, then at most two achievements.
 */

import type { ComponentType, CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion } from 'motion/react';
import { CountryFlag } from '@/components/CountryFlag';
import { BoardBadge } from '@/features/leaderboard/components/BoardBadge';
import { useLocale } from '@/contexts/LocaleContext';
import { KarmaBadge } from '@/features/karma/KarmaParts';
import './duel.css';
import { EMBLEM } from './emblems';
import { cn } from '@/lib/utils';
import type { StadiumId } from '@/features/stadiums/art/scenes';
import { Fig, Grass, NameSlot, SpecialChip, StadiumPanorama, TitleSlot, VsDisc, px, useKind, useU, type DesignProps, type Side } from './parts';
import { STADIUM_SKY } from './stadiumSky';

// The 3D stadium comes after the players: they show at once over the same sky and grass.
// If its code cannot be fetched they stay, and the match goes on.
const Sky = () => <div className="absolute inset-0" style={{ background: STADIUM_SKY }} aria-hidden />;
export const loadStadium = (load: () => Promise<{ ShowdownStadium3D: ComponentType<{ phone: boolean }> }>) => load().then((module) => module.ShowdownStadium3D, () => Sky);
const ShowdownStadium3D = dynamic<{ phone: boolean }>(() => loadStadium(() => import('./ShowdownStadium3D')), { ssr: false, loading: Sky });

const T = { split: 0.2, fig: 0.3, vs: 0.75 };
const LINE = { you: '#1CB0F6', opponent: '#E8443C' } as const;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** The country and club rows are this many text lines tall, so the flag and crest read at a glance. */
const ROW = 2;

export interface InfoScale { name: number; nameMin: number; line: number; emblem: number; tier: number; elo: number; chip: number; chipText: number; gap: number }

const infoScale = (u: number, k = 1): InfoScale => ({
  name: px(u, 54 * k), nameMin: px(u, 30 * k), line: px(u, 24 * k), emblem: px(u, 92 * k), tier: px(u, 34 * k), elo: px(u, 30 * k),
  chip: px(u, 40 * k), chipText: px(u, 16 * k), gap: px(u, 14 * k),
});

/** Average width of an upper-case Poppins ExtraBold letter, in em (a little wide, so a fitted name never clips). */
const TIER_EM = 0.62;

/** `stack`: country and club on two rows (phones), not side by side. */
const placeRows = (z: InfoScale, stack: boolean) => (stack ? z.line * ROW * 2 + z.line * 0.3 : z.line * ROW);

export const infoHeight = (z: InfoScale, s: Side[], stack = false) => {
  const rank = s.some((x) => x.ranked) ? z.emblem + z.gap : 0;
  const chips = s.some((x) => x.award || x.loadout.title) ? z.chip + z.gap : 0;
  return z.name + z.gap + placeRows(z, stack) + z.gap + rank + chips;
};

function useCountryName(code: string | null) {
  const { locale } = useLocale();
  if (!code) return null;
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

/** One player's info, shown at once: name, country · club, rank (patch, name, Elo), up to two achievements. */
export function BigInfo({ s, z, align, w, stack = false, style, stakes }: { stakes?: React.ReactNode; s: Side; z: InfoScale; align: 'start' | 'center' | 'end'; w: number; stack?: boolean; style?: CSSProperties }) {
  const country = useCountryName(s.flag);
  const justify = { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[align];
  const items = { start: 'items-start', center: 'items-center', end: 'items-end' }[align];
  const text = { start: 'text-left', center: 'text-center', end: 'text-right' }[align];
  const placing = s.ranked && s.rp === undefined;
  const achievements = [s.award ? 'award' : null, s.loadout.title ? 'title' : null].filter(Boolean).slice(0, 2);
  // A long rank name (Youth Prospect, World-Class) shrinks to the room beside its patch instead of being cut off.
  const tierRoom = w - (placing ? 0 : z.emblem + z.gap);
  const tierBase = placing ? z.tier * 0.7 : z.tier;
  const tierSize = Math.max(tierBase * 0.6, Math.min(tierBase, tierRoom / (Math.max(1, s.tierLabel.length) * TIER_EM)));
  return (
    <div className={cn('absolute flex flex-col', items)} style={{ width: w, gap: z.gap, ...style }} data-showdown-info={s.side}>
      <div className={cn('flex w-full', justify)}>
        <NameSlot s={s} size={z.name} min={z.nameMin} flag={false} className={cn(align === 'center' && 'justify-center', align === 'end' && 'justify-end')} />
      </div>
      <div className={cn('flex w-full items-center', stack ? cn('flex-col', items) : cn('flex-wrap', justify))} style={{ columnGap: z.line * 0.9, rowGap: z.line * 0.3 }}>
        {s.flag && (
          <span className="flex min-w-0 items-center" style={{ height: z.line * ROW, gap: z.line * 0.5 }} data-showdown-country={s.flag}>
            <CountryFlag code={s.flag} className="shrink-0 overflow-hidden rounded-[4px]" style={{ fontSize: z.line * 1.6 }} />
            <span className="truncate font-poppins font-semibold leading-none text-white/90" style={{ fontSize: z.line }}>{country}</span>
          </span>
        )}
        {s.club && (
          <span className="flex min-w-0 items-center" style={{ height: z.line * ROW, gap: z.line * 0.5 }} data-showdown-club={s.club.id}>
            <span className="flex shrink-0 items-center justify-center" style={{ width: z.line * ROW, height: z.line * ROW }}><BoardBadge kind="club" value={s.club.id} className="size-full" /></span>
            <span className="truncate font-poppins font-semibold leading-none text-white/90" style={{ fontSize: z.line }}>{s.club.label}</span>
          </span>
        )}
      </div>
      {s.ranked && (
        <div className={cn('flex w-full items-center', justify, align === 'end' && 'flex-row-reverse')} style={{ gap: z.gap }}>
          {!placing && <img src={`/dev-emblems/patch/${EMBLEM[s.tier]}.webp`} alt="" className="shrink-0 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]" style={{ width: z.emblem, height: z.emblem }} data-showdown-emblem={s.tier} />}
          <span className={cn('flex min-w-0 flex-col', items, text)} style={{ gap: z.tier * 0.18 }}>
            <span className="flex max-w-full items-center" style={{ gap: z.gap * 0.5 }}>
              <span className="min-w-0 truncate font-poppins font-extrabold uppercase leading-none text-white" style={{ fontSize: tierSize }} data-showdown-tier>{s.tierLabel}</span>
              {s.karma && !s.rpText && <KarmaBadge band={s.karma} size={tierSize} />}
            </span>
            {s.rpText && <span className="flex items-center" style={{ gap: z.gap * 0.5 }}><span className="font-poppins font-extrabold uppercase leading-none tabular-nums text-brand-yellow" style={{ fontSize: z.elo }} data-showdown-elo>{s.rpText}</span>{s.karma && <KarmaBadge band={s.karma} size={z.elo} />}</span>}
          </span>
          {!stack && stakes}
        </div>
      )}
      {(stack || !s.ranked) && stakes}
      {achievements.length > 0 && (
        <div className={cn('flex w-full flex-wrap items-center', justify)} style={{ gap: z.gap * 0.7 }}>
          {s.award && <SpecialChip award={s.award} h={z.chip} text={z.chipText} />}
          {s.loadout.title && <span className="flex items-center rounded-full bg-white/[0.07] px-3" style={{ height: z.chip }}><TitleSlot s={s} size={z.chipText} /></span>}
        </div>
      )}
    </div>
  );
}

function Figure({ s, h, x, feet }: { s: Side; h: number; x: string; feet: number }) {
  const reduce = !!useReducedMotion();
  return (
    <div className="absolute" style={{ left: x, top: feet - h, height: h, transform: 'translateX(-50%)' }}>
      <motion.div initial={reduce ? { opacity: 0 } : { y: '8%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.fig, duration: 0.5, ease: EASE }} className="relative h-full">
        <div className="absolute inset-x-[14%] -bottom-[1.5%] h-[3.5%] rounded-[50%] bg-black/45 blur-[2px]" aria-hidden />
        <Fig s={s} mirror={s.side === 'opponent'} className="h-full" />
      </motion.div>
    </div>
  );
}

/** The versus line: a band in the page colour on the diagonal from `a` to `b` (% of the box), each edge in its side's colour. */
function Split({ a, b, d }: { a: [number, number]; b: [number, number]; d: [number, number] }) {
  const reduce = !!useReducedMotion();
  const pt = (p: [number, number], k: number) => `${p[0] + d[0] * k},${p[1] + d[1] * k}`;
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden data-showdown-split>
      <motion.g initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: T.split, duration: 0.45, ease: EASE }} style={{ transformOrigin: '50% 50%', transformBox: 'fill-box' }}>
        <polygon points={`${pt(a, -1)} ${pt(a, 1)} ${pt(b, 1)} ${pt(b, -1)}`} fill="hsl(var(--surface-page))" />
        <line x1={a[0] - d[0]} y1={a[1] - d[1]} x2={b[0] - d[0]} y2={b[1] - d[1]} stroke={LINE.you} strokeWidth={3} vectorEffect="non-scaling-stroke" />
        <line x1={a[0] + d[0]} y1={a[1] + d[1]} x2={b[0] + d[0]} y2={b[1] + d[1]} stroke={LINE.opponent} strokeWidth={3} vectorEffect="non-scaling-stroke" />
      </motion.g>
    </svg>
  );
}

export type Backdrop = 'kickoff' | 'flat' | 'none';

/** The 2D stadium art drawn wide behind both, its pitch from `ground` (px) down. */
function FlatStadium({ arena, ground, h }: { arena: StadiumId; ground: number; h: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden data-showdown-scene={arena}>
      <StadiumPanorama id={arena} night h={`${Math.round(ground * 1.02)}px`} bottom={`${Math.round(h - ground)}px`} />
      <Grass night className="h-auto" style={{ top: ground }} />
    </div>
  );
}

/** `plain`: a game without ranks, its line says only the game and "1v1". `stakes`: a rated match's Elo for a win / draw / loss. */
export function DesignF({ you, them, layout, gameMode, ranked, w, h, stakes, backdrop = 'kickoff', arena = 'floodlit', plain = false }: DesignProps & { backdrop?: Backdrop; arena?: StadiumId; plain?: boolean }) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const { kind } = useKind(ranked, gameMode);
  const phone = layout === 'vertical';
  const vs = { initial: reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: T.vs, type: 'spring' as const, stiffness: 240, damping: 15 } };
  const bugSize = phone ? 11 : Math.max(11, px(u, 14));

  const bug = (
    <div className="absolute inset-x-0 flex justify-center" style={{ top: px(u, phone ? 12 : 16), padding: `0 ${px(u, 24)}px` }}>
      <span className="max-w-full truncate rounded-[8px] bg-surface-page/90 px-3 py-1.5 font-poppins font-semibold uppercase leading-none text-white" style={{ fontSize: bugSize, boxShadow: '0 0 0 2px rgba(255,255,255,0.12)' }} data-showdown-bug>
        {gameMode && <span>{gameMode} · </span>}<span className={ranked ? "text-brand-yellow" : "text-white/65"}>{plain ? <bdi className="text-brand-blue-light">1v1</bdi> : kind}</span>
      </span>
    </div>
  );
  const vsDisc = (y: number) => (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: '50%', top: y }}>
      <motion.div {...vs}><VsDisc size={px(u, phone ? 56 : 96)} /></motion.div>
    </div>
  );

  if (phone) {
    // Phones: one player per half, you on top, them below. Each half: the player on one side, their info on the other
    // (mirrored for the bottom half). The versus line runs across the middle with the VS on it.
    const mid = h * 0.5;
    const extra = stakes ? 32 : 0;
    const scaled = (k: number) => ({ ...infoScale(u, k), chip: px(u, 28 * (k / 0.62)), chipText: px(u, 11 * (k / 0.62)) });
    const room = Math.min(mid - px(u, 92), mid - px(u, 54) - extra);
    const full = scaled(0.62);
    const fullH = infoHeight(full, [you, them], true) + full.chip + full.gap * 0.7;
    const z = fullH > room ? scaled(Math.max(0.42, (0.62 * room) / fullH)) : full;
    const figH = Math.min(mid - px(u, 70), (w * 0.44 * 840) / 496);
    const cx = w * 0.25;
    const colL = w * 0.47;
    const colW = w - colL - px(u, 12);
    // Two achievements wrap to a second row in the narrow column.
    const ih = infoHeight(z, [you, them], true) + z.chip + z.gap * 0.7;
    const topFeet = mid - px(u, 18);
    const bottomFeet = h - px(u, 14);
    // Each player's text centred in the free part of their half: below the bug / above the line, and below the line.
    const topInfo = Math.max(px(u, 58), (px(u, 58) + mid - px(u, 34) - ih) / 2);
    const bottomInfo = Math.max(mid + px(u, 40), (mid + px(u, 40) + bottomFeet - ih - extra) / 2);
    return (
      <div className="relative h-full w-full overflow-hidden" data-design="f" data-duel-panels data-showdown-backdrop={backdrop} data-showdown-layout="stacked">
        {backdrop === 'kickoff' && <ShowdownStadium3D phone />}
        {backdrop === 'flat' && <FlatStadium arena={arena} ground={bottomFeet - figH * 0.12} h={h} />}
        <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(6,12,24,0.55), rgba(6,12,24,0.35) 40%, rgba(6,12,24,0.3) 60%, rgba(6,12,24,0.6))' }} aria-hidden />
        <Split a={[0, 53]} b={[100, 47]} d={[0, 0.45]} />
        <Figure s={you} h={figH} x={`${cx}px`} feet={topFeet} />
        <Figure s={them} h={figH} x={`${w - cx}px`} feet={bottomFeet} />
        <BigInfo s={you} z={z} align="start" w={colW} stack style={{ left: colL, top: topInfo }} />
        <BigInfo stakes={stakes} s={them} z={z} align="start" w={colW} stack style={{ left: px(u, 16), top: bottomInfo }} />
        {bug}
        {vsDisc(mid)}
      </div>
    );
  }

  // Wide screens: text on top, one column per player; the players stand at the bottom, under their own column.
  const z = infoScale(u);
  const top = px(u, 66);
  const colW = Math.min(w * 0.42, px(u, 620));
  const ih = infoHeight(z, [you, them]);
  const feet = h - px(u, 22);
  const room = feet - (top + ih + px(u, 24));
  // The players shrink to whatever room the text leaves.
  const figH = Math.max(h * 0.26, Math.min(room, (w * 0.3 * 840) / 496));
  const cx = w * 0.25;
  const ground = feet - figH * 0.12;
  // The VS in the middle of the screen's width; the diagonal (10% of the width across the
  // screen's height) crosses the middle right there.
  // Level with the rank row, or with the achievements in a game without ranks.
  const vsY = top + z.name + z.gap + placeRows(z, false) + z.gap + (you.ranked || them.ranked ? z.emblem : z.chip) / 2;
  const at = (vsY / h) * 10;
  const line: [[number, number], [number, number]] = [[50 + at, 0], [40 + at, 100]];

  return (
    <div className="relative h-full w-full overflow-hidden" data-design="f" data-duel-panels data-showdown-backdrop={backdrop}>
      {backdrop === 'kickoff' && <ShowdownStadium3D phone={false} />}
      {backdrop === 'flat' && <FlatStadium arena={arena} ground={ground} h={h} />}
      {/* Dark behind the text at the top, and a little at the bottom to ground the players. */}
      <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: top + ih + px(u, 40), background: 'linear-gradient(180deg, rgba(6,12,24,0.88), rgba(6,12,24,0.7) 60%, transparent)' }} aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: h * 0.18, background: 'linear-gradient(0deg, rgba(6,12,24,0.55), transparent)' }} aria-hidden />
      <Split a={line[0]} b={line[1]} d={[0.4, 0]} />
      <Figure s={you} h={figH} x={`${cx}px`} feet={feet} />
      <Figure s={them} h={figH} x={`${w - cx}px`} feet={feet} />
      <BigInfo s={you} z={z} align="center" w={colW} style={{ left: cx - colW / 2, top }} />
      <BigInfo stakes={stakes} s={them} z={z} align="center" w={colW} style={{ left: w - cx - colW / 2, top }} />
      {bug}
      {vsDisc(vsY)}
    </div>
  );
}
