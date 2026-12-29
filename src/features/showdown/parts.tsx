'use client';

/**
 * Shared parts of the Showdown v2 designs (A panorama, B line-up, C tunnel, D framed cards): one model per side, the
 * fixed slots (name, title, club, award, badges, form, ping, tier · RP), the frame's palette and corner mark, the
 * figure (drawn once per player), the compact card, and the stadium panorama. Sizes come from a unit `u` (1 at
 * 1536 × 960 on desktop, at 390 × 844 on phones) so every design scales with the showdown's own box.
 */

import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { Wifi } from 'lucide-react';
import { motion } from 'motion/react';
import backgroundAssets from '@/lib/app-background-assets.json';
import { CountryFlag } from '@/components/CountryFlag';
import type { ShowdownScreen } from '@/components/ShowdownScreen';
import { useHideRank } from '@/contexts/HideRankContext';
import { useLocale } from '@/contexts/LocaleContext';
import { FormPills as SharedFormPills } from '@/features/flair/FormPills';
import { WovenTag, WovenTitleLabel, type TagFamily } from '@/features/awards/art/completion';
import { TROPHIES } from '@/features/awards/art/trophies';
import { HonourCard } from '@/features/awards/card/HonourCard';
import { GameItem, TrebleCrest } from '@/features/awards/ceremony/art';
import type { AwardDef } from '@/features/awards/catalog';
import { AwardToken, ResultTrophy } from '@/features/awards/profile/art';
import { BadgeMedal } from '@/features/flair/BadgeMedal';
import type { FrameRef } from '@/features/flair/FlairFrame';
import { PlayerTitle } from '@/features/flair/PlayerTitle';
import { METAL as FRAME_METAL } from '@/features/flair/art/flatFrames';
import { TIERS, seasonMetal, type Tier } from '@/features/flair/catalog';
import { useBoardClub } from '@/hooks/useClub';
import { onlineCopy } from '@/features/online-kit/copy';
import { BoardBadge } from '@/features/leaderboard/components/BoardBadge';
import { HZ } from '@/features/stadiums/art/kit';
import { StadiumArt } from '@/features/stadiums/art/StadiumArt';
import type { StadiumId } from '@/features/stadiums/art/scenes';
import { normalizeCountryCode } from '@/lib/geo/countryCode';
import type { MessageKey } from '@/lib/i18n/messages';
import type { KarmaBand } from '@/lib/realtime/socket.types';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { isCompletion, specialAward, specialLabel, tagFamily, type ShowdownLoadout } from './loadout';
import { MOVE_LOOP, MovingFigure } from './moves';

type V1Props = ComponentProps<typeof ShowdownScreen>;
export type PlayerInfo = NonNullable<V1Props['playerInfo']> & { placement?: { played: number; needed: number }; karma?: KarmaBand };
export type Layout = 'horizontal' | 'vertical';
export type Design = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
export const DESIGNS: { id: Design; name: string }[] = [
  { id: 'a', name: 'A · Panorama' },
  { id: 'b', name: 'B · Line-up' },
  { id: 'c', name: 'C · Tunnel' },
  { id: 'd', name: 'D · Cards' },
  { id: 'e', name: 'E · Face-off poster' },
];

/* ── measuring ───────────────────────────────────────────────────────── */

/** The element's own content box, via ResizeObserver on a callback ref (null until measured on the client). */
export function useBoxSize<T extends HTMLElement>() {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect();
    ro.current = null;
    if (!el) return;
    const read = () => setBox((b) => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      return b && b.w === w && b.h === h ? b : { w, h };
    });
    ro.current = new ResizeObserver(read);
    ro.current.observe(el);
    read();
  }, []);
  return [ref, box] as const;
}

/** The size unit: 1 at 1536 × 960 (desktop) or 390 × 844 (phone), clamped so nothing gets tiny or huge. */
export function unitFor(layout: Layout, w: number, h: number) {
  const k = layout === 'horizontal' ? Math.min(w / 1536, h / 960) : Math.min(w / 390, h / 844);
  return layout === 'horizontal' ? Math.max(0.72, Math.min(1.35, k)) : Math.max(0.86, Math.min(1.25, k));
}
export const UnitCtx = createContext(1);
export const useU = () => useContext(UnitCtx);
export const px = (u: number, v: number) => Math.round(u * v * 10) / 10;

/* ── the side model ──────────────────────────────────────────────────── */

export interface Palette {
  /** The frame's body colour, its light line, its dark edge. */
  base: string;
  light: string;
  dark: string;
  /** Cloth (completion) or metal (results, tier, store). */
  cloth: boolean;
  /** The Sash frame's three game colours. */
  stripes?: string[];
}
export type Mark = { kind: 'tag'; family: TagFamily } | { kind: 'medal'; metal: keyof typeof FRAME_METAL };

export interface Side {
  side: 'you' | 'opponent';
  name: string;
  look: AvatarCustomization;
  tier: Tier;
  tierLabel: string;
  ranked: boolean;
  rp?: number;
  /** The rating as shown, in the player's language: "1.240 Elo" in German. */
  rpText?: string;
  /** Karma by colour (a ranked match karma is kept in). */
  karma?: KarmaBand;
  /** The rating's unit ("Elo"). */
  unit: string;
  flag: string | null;
  club: ReturnType<typeof useBoardClub>;
  clubId: string | null;
  award: AwardDef | null;
  badges: NonNullable<ShowdownLoadout['badges']>;
  form: ('W' | 'L' | 'D')[];
  ping: number | null;
  frame: FrameRef;
  loadout: ShowdownLoadout;
  stadium: StadiumId;
  night: boolean;
  ball: NonNullable<ShowdownLoadout['ball']>;
  palette: Palette;
  mark: Mark;
  /** This game's tier ("GOAT"); the rank chip adds the game and RP when they fit. */
  rankText: string;
  rankGame: string;
  badgeCount: number;
  /** 2: the tier and the Elo on two lines, when both don't fit on one (set by the panel that measured it). */
  rankLines?: 1 | 2;
}

const isTier = (t: string | undefined): t is Tier => !!t && (TIERS as readonly string[]).includes(t);

/** Each tier card's own colours (the tier frame art, flattened). */
const TIER_COLOR: Record<string, [string, string, string]> = {
  Academy: ['#1E6FD9', '#7FB6FF', '#0F3A7A'], YouthProspect: ['#2E9E5B', '#8FE0A8', '#165A31'], Reserve: ['#6C7BD9', '#F3A6D2', '#2E3780'],
  Bench: ['#4FA3D9', '#BFE3FA', '#1F5E86'], Rotation: ['#C9B48A', '#F4EBD2', '#6E5E3A'], Starting11: ['#5DAE2E', '#C8F28F', '#2F6414'],
  KeyPlayer: ['#4C5BD9', '#A9B4FF', '#232C80'], Captain: ['#7D3FC2', '#D1A8FF', '#3F1A6E'], 'World-Class': ['#E2542D', '#FFB08F', '#7A2410'],
  Legend: ['#F08A1C', '#FFD08A', '#87420A'], GOAT: ['#C9202B', '#FF9AA0', '#6E0B11'],
};
/** The store frames shown in the lab, flattened to two colours. */
const STORE_COLOR: Record<string, [string, string, string]> = {
  frame_chalk: ['#2E5E3A', '#F4F1EA', '#163521'], frame_kickabout: ['#3E6E2E', '#FFE500', '#1E3A15'], frame_argentina: ['#75AADB', '#FFFFFF', '#2F6C9F'],
  frame_brazil: ['#009C3B', '#FFDF00', '#00591F'], frame_mexico: ['#006847', '#CE1126', '#003A27'], frame_greece: ['#0D5EAF', '#FFFFFF', '#06315C'],
  frame_england: ['#E9E9EF', '#CE1124', '#8D93A3'], frame_kit_georgia: ['#F2F2F2', '#E8112D', '#9EA4AE'], frame_kit_uruguay: ['#5CBFEB', '#FFFFFF', '#2A7CA6'],
  frame_club_stripes: ['#C8102E', '#FFFFFF', '#6E0716'],
};
/** The cloth frames (by the completion award that gives them). */
const CLOTH: Record<string, Palette & { family: TagFamily }> = {
  collector: { base: '#C9202B', light: '#F4ECD8', dark: '#7A1018', cloth: true, family: 'album' },
  treble: { base: '#2A2F38', light: '#EFE9DB', dark: '#1C2027', cloth: true, family: 'games' },
  'grand-slam': { base: '#0E1C40', light: '#E2B13C', dark: '#0A1533', cloth: true, family: 'games' },
  'complete-cabinet': { base: '#6A4127', light: '#C9A04A', dark: '#47291A', cloth: true, family: 'cabinet' },
  'perfect-season': { base: '#F4F1EA', light: '#CBC8BC', dark: '#26303D', cloth: true, family: 'season' },
  'road-complete': { base: '#2B7A3D', light: '#F4F1EA', dark: '#1C5428', cloth: true, family: 'road' },
  'last-space': { base: '#F3EBD6', light: '#C9202B', dark: '#7A1018', cloth: true, family: 'album' },
};

function paletteOf(frame: FrameRef, frameId: string | undefined): { palette: Palette; mark: Mark } {
  const c = frameId ? CLOTH[frameId] : undefined;
  if (c) return { palette: c, mark: { kind: 'tag', family: c.family } };
  if (frame.kind === 'season' || frame.kind === 'wl') {
    const metal = frame.kind === 'season' ? seasonMetal(frame.tier) : frame.place === 1 ? 'gold' : frame.place === 2 ? 'silver' : 'bronze';
    const m = FRAME_METAL[metal];
    return { palette: { base: m.base, light: m.light, dark: m.dark, cloth: false }, mark: { kind: 'medal', metal } };
  }
  if (frame.kind === 'road') return { palette: { base: '#2B7A3D', light: '#FFE500', dark: '#174A22', cloth: false }, mark: { kind: 'medal', metal: 'gold' } };
  if (frame.kind === 'award') return { palette: { base: '#0B1530', light: '#F1D77A', dark: '#A8841F', cloth: false }, mark: { kind: 'medal', metal: 'gold' } };
  const [base, light, dark] = frame.kind === 'store' ? STORE_COLOR[frame.id] ?? ['#2E3B4E', '#FFFFFF', '#18202C'] : TIER_COLOR[frame.tier] ?? ['#1E6FD9', '#7FB6FF', '#0F3A7A'];
  return { palette: { base, light, dark, cloth: false }, mark: { kind: 'medal', metal: frame.kind === 'tier' ? seasonMetal(frame.tier) : 'gold' } };
}

export function useSide(info: PlayerInfo, loadout: ShowdownLoadout, side: 'you' | 'opponent', showPing: boolean, mode?: string): Side {
  const { t, locale } = useLocale();
  const hideRank = useHideRank();
  const tier: Tier = isTier(info.tier) ? info.tier : 'Academy';
  const tierKey = `tiers.${info.tier}` as MessageKey;
  const placing = !info.tier && !!info.placement && !hideRank;
  const ranked = (!!info.tier && !hideRank) || placing;
  const placementLabel = placing ? onlineCopy(locale).guestProgress.placement(Math.min(info.placement!.played + 1, info.placement!.needed), info.placement!.needed) : '';
  const frame = loadout.frame ?? { kind: 'tier' as const, tier };
  // The game alone: "Quiz Match · Ranked" → "Quiz Match".
  const game = mode?.split(' · ')[0];
  const clubId = info.favoriteClub ?? null;
  const club = useBoardClub(clubId);
  return {
    side,
    name: info.username,
    look: info.avatarCustomization ?? { base: info.avatar || 'avatar-1' },
    tier,
    tierLabel: placing ? placementLabel : ranked ? (t(tierKey) === tierKey ? info.tier! : t(tierKey)) : '',
    ranked,
    rp: ranked && !placing ? info.rankPoints : undefined,
    rpText: ranked && !placing && info.rankPoints !== undefined ? `${new Intl.NumberFormat(locale, { numberingSystem: 'latn' }).format(info.rankPoints)} ${onlineCopy(locale).result.rp}` : undefined,
    ...(info.karma ? { karma: info.karma } : {}),
    unit: onlineCopy(locale).result.rp,
    flag: normalizeCountryCode(info.countryCode ?? info.country),
    club,
    clubId,
    award: specialAward(loadout.special),
    badges: (loadout.badges ?? []).slice(0, 3),
    form: (info.recentForm ?? []).slice(0, 3) as ('W' | 'L' | 'D')[],
    ping: showPing ? info.pingMs ?? null : null,
    frame,
    loadout,
    stadium: loadout.stadium ?? 'local',
    night: loadout.night ?? true,
    ball: loadout.ball ?? 'classic',
    ...paletteOf(frame, loadout.frameId),
    rankText: placing ? placementLabel : ranked ? [t(tierKey) === tierKey ? info.tier! : t(tierKey), game].filter(Boolean).join(' · ') : '',
    rankGame: game ?? '',
    badgeCount: Math.max(loadout.badgeCount ?? 0, (loadout.badges ?? []).length),
  };
}

/* ── slots ───────────────────────────────────────────────────────────── */

const pillCls = 'inline-flex shrink-0 items-center rounded-full font-poppins font-semibold uppercase tabular-nums leading-none whitespace-nowrap';

/**
 * Name and flag. With `min`, the name shrinks from `size` toward `min` to fit its row (a long name at full width)
 * before it ends in an ellipsis.
 */
export function NameSlot({ s, size, min, flag = true, ink, className }: { s: Side; size: number; min?: number; flag?: boolean; ink?: string; className?: string }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState(size);
  useLayoutEffect(() => {
    const box = wrap.current?.parentElement;
    const m = probe.current;
    if (!box || !m || min === undefined || min >= size) return;
    const measure = () => {
      const flagW = flag && s.flag ? size * 0.72 * 1.34 + size * 0.32 : 0;
      const cs = getComputedStyle(box);
      const room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - flagW - 1;
      setFit(Math.max(min, Math.min(size, (size * room) / Math.max(1, m.offsetWidth))));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [size, min, flag, s.flag, s.name]);
  const f = min === undefined ? size : Math.min(fit, size);
  return (
    <span ref={wrap} className={cn('relative flex min-w-0 max-w-full items-center', className)} style={{ gap: f * 0.32 }} data-showdown-name-slot>
      {min !== undefined && <span className="pointer-events-none invisible absolute left-0 top-0 size-0 overflow-hidden" aria-hidden><span ref={probe} className="block w-max whitespace-nowrap font-poppins font-bold uppercase leading-none" style={{ fontSize: size }}>{s.name}</span></span>}
      {flag && s.flag && <CountryFlag code={s.flag} className="shrink-0 overflow-hidden rounded-[3px]" style={{ fontSize: f * 0.72 }} />}
      <span className="min-w-0 truncate font-poppins font-bold uppercase leading-none" style={{ fontSize: f, color: ink ?? '#FFFFFF' }} title={s.name} data-showdown-name>{s.name}</span>
    </span>
  );
}

export function TitleSlot({ s, size }: { s: Side; size: number }) {
  const title = s.loadout.title;
  if (!title) return null;
  if (s.loadout.titleArt) return <span className="inline-flex max-w-full items-center overflow-hidden" style={{ fontSize: size / 0.78 }} data-showdown-title-art>{s.loadout.titleArt}</span>;
  if (title.woven) return <span className="inline-flex max-w-full overflow-hidden" style={{ fontSize: size / 0.78 }}><WovenTitleLabel text={title.text} className="text-[1em]" /></span>;
  return <PlayerTitle title={title} fontSize={size} className="min-w-0" />;
}

export function ClubSlot({ s, size, crest = true }: { s: Side; size: number; crest?: boolean }) {
  return (
    <span className="flex min-w-0 items-center" style={{ gap: size * 0.45 }} data-showdown-club={s.club?.id ?? 'none'}>
      {crest && s.club && <span className="flex shrink-0 items-center justify-center" style={{ width: size * 1.4, height: size * 1.4 }}><BoardBadge kind="club" value={s.club?.id ?? ''} className="size-full" /></span>}
      {s.club && <span className="min-w-0 truncate font-poppins font-semibold leading-none text-white/80" style={{ fontSize: size }}>{s.club.label}</span>}
    </span>
  );
}

/** The special award's own art: its trophy, golden game item or crest. */
function AwardArt({ award, size }: { award: AwardDef; size: number }) {
  if (award.trophy) return <ResultTrophy award={award} className="h-full" />;
  if (award.game) return <GameItem game={award.game} className="size-full" />;
  if (award.id === 'treble') return <TrebleCrest stars={3} className="size-full" />;
  return <AwardToken award={award} size={size} />;
}

export const WEAVE = 'repeating-linear-gradient(0deg, rgba(120,98,60,0.13) 0 1px, transparent 1px 3px)';

/** One special award: completion as a stitched fabric tag (its family's woven tag), results as a metal plaque. */
export function SpecialChip({ award, h, text }: { award: AwardDef; h: number; text: number }) {
  const pill = 'inline-flex max-w-full items-center font-poppins font-extrabold uppercase leading-none tracking-wide whitespace-nowrap';
  if (isCompletion(award)) {
    const t = h - 8;
    return (
      <span className={cn(pill, 'relative gap-1.5 rounded-[3px] pl-1.5 pr-2.5 text-[#13234F]')} style={{ height: h, fontSize: text, background: '#F3EBD6', backgroundImage: WEAVE }} data-showdown-special={award.id} data-chip="fabric">
        <span aria-hidden className="pointer-events-none absolute inset-[2.5px] rounded-[2px] border border-dashed border-[#13234F]/45" />
        <span className="relative shrink-0" style={{ width: (t * 40) / 26, height: t }}><WovenTag family={tagFamily(award)} className="block size-full" /></span>
        <span className="relative min-w-0 truncate">{specialLabel(award)}</span>
      </span>
    );
  }
  return (
    <span className={cn(pill, 'gap-1.5 rounded-full pl-1 pr-2.5 text-[#F1D77A]')} style={{ height: h, fontSize: text, background: '#2A2108', boxShadow: 'inset 0 0 0 1.5px #D4AF37' }} data-showdown-special={award.id} data-chip="metal">
      <span className="flex shrink-0 items-center justify-center" style={{ width: h - 8, height: h - 8 }}><AwardArt award={award} size={h - 10} /></span>
      <span className="min-w-0 truncate">{specialLabel(award)}</span>
    </span>
  );
}

export function SpecialSlot({ s, h, text }: { s: Side; h: number; text: number }) {
  return s.award ? <SpecialChip award={s.award} h={h} text={text} /> : null;
}

export function Medals({ s, size }: { s: Side; size: number }) {
  return (
    <span className="flex items-center" style={{ gap: size * 0.2 }} data-showdown-badges={s.badges.length}>
      {s.badges.map((b, k) => <BadgeMedal key={k} art={b.art} grade={b.grade} size={size} label={b.name} />)}
    </span>
  );
}

export function FormPills({ s, size }: { s: Side; size: number }) {
  if (s.form.length === 0) return null;
  return (
    <span className="inline-flex" style={{ gap: size * 0.2 }} data-showdown-form>
      <SharedFormPills form={s.form} size={size} />
    </span>
  );
}

export function PingPill({ s, h, label }: { s: Side; h: number; label: string }) {
  const { t } = useLocale();
  if (s.ping === null) return null;
  return (
    <span title={label} className={cn(pillCls, 'gap-1 bg-brand-blue px-2.5 text-white')} style={{ height: h, fontSize: Math.max(11, h * 0.46) }} data-showdown-ping>
      <Wifi style={{ width: h * 0.5, height: h * 0.5 }} />
      {t('common.connectionPingMs', { ms: s.ping })}
    </span>
  );
}

/** Short game names for the rank line when the full one does not fit. */
const GAME_SHORT: Record<string, string> = {
  'Kick Off': 'Quiz', 'Darts 501': 'Darts', 'Tic Tac Toe': 'TTT', 'Football Draft': 'Draft', 'Played for Both': 'Both', 'What Minute?': 'Minute',
  'Closest Wins': 'Closest', 'Name Chain': 'Chain', 'Football Grid': 'Grid',
};

/** The rank in this game, never cut: tier · game · Elo when it fits, else tier · short game · Elo, tier · Elo; on two lines (`rankLines`) the Elo has its own. */
export function TierPill({ s, h, align = 'start' }: { s: Side; h: number; align?: 'start' | 'center' | 'end' }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const [step, setStep] = useState(0);
  // A tier too long even alone (a long word at 320 px) is set a little smaller rather than cut.
  const [shrink, setShrink] = useState(1);
  const short = GAME_SHORT[s.rankGame] ?? s.rankGame;
  const rp = ratingText(s);
  // Two lines: the Elo under the tier. A card with no Elo to show keeps the second line empty, level with its neighbours'.
  const two = s.rankLines === 2;
  const split = two && !!rp;
  const top = split ? '' : rp;
  const steps = [[s.tierLabel, s.rankGame, top], [s.tierLabel, short, top], [s.tierLabel, top], [s.tierLabel]]
    .map((p) => p.filter(Boolean).join(' · '));
  const key = steps.join('|');
  useLayoutEffect(() => {
    const box = wrap.current?.parentElement;
    const m = measure.current;
    if (!box || !m) return;
    const fit = () => {
      const kids = [...m.children] as HTMLElement[];
      const i = kids.findIndex((k) => k.offsetWidth <= box.clientWidth + 0.5);
      setStep(i < 0 ? kids.length - 1 : i);
      const pad = 20;
      setShrink(i < 0 ? Math.max(0.72, (box.clientWidth - pad - 1) / Math.max(1, kids[kids.length - 1].offsetWidth - pad)) : 1);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [key]);
  if (!s.ranked) return null;
  const pill = cn(pillCls, 'bg-brand-yellow px-2.5 text-surface-page');
  const style = { height: h, fontSize: rankFont(h) };
  return (
    <span ref={wrap} className={cn('relative flex min-w-0 max-w-full overflow-hidden', two && 'flex-col', two && { start: 'items-start', center: 'items-center', end: 'items-end' }[align])} style={two ? { gap: RANK_LINE_GAP } : undefined}>
      <span ref={measure} className="pointer-events-none invisible absolute left-0 top-0 flex w-max flex-col items-start" aria-hidden>
        {steps.map((t, i) => <span key={i} className={pill} style={style}>{t}</span>)}
      </span>
      <span className={cn(pill, 'min-w-0 max-w-full')} style={shrink < 1 ? { ...style, fontSize: rankFont(h) * shrink } : style} data-showdown-rp data-rank-step={step}>{steps[step]}</span>
      {split ? <span className={cn(pillCls, 'max-w-full border border-brand-yellow/70 bg-surface-page/80 px-2.5 text-brand-yellow')} style={style} data-showdown-elo>{rp}</span>
        : two && <span style={{ height: h }} aria-hidden />}
    </span>
  );
}

const RANK_LINE_GAP = 3;
const rankFont = (h: number) => Math.max(11, h * 0.46);

/** Whether "tier · Elo" needs two lines in a rank row `width` wide (the pill's own font, measured in the page). */
const ratingText = (s: Side) => (s.rp === undefined ? '' : s.rpText ?? `${s.rp.toLocaleString('en-US')} ${s.unit}`);

export function rankNeedsTwoLines(s: Side, pillH: number, width: number): boolean {
  if (!s.ranked || s.rp === undefined || width <= 0 || typeof document === 'undefined') return false;
  const probe = document.createElement('span');
  probe.className = cn(pillCls, 'bg-brand-yellow px-2.5 font-poppins');
  Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', left: '-9999px', top: '0', height: `${pillH}px`, fontSize: `${rankFont(pillH)}px` });
  probe.textContent = [s.tierLabel, ratingText(s)].join(' · ');
  document.body.appendChild(probe);
  const wide = probe.offsetWidth;
  probe.remove();
  return wide > width + 0.5;
}

/** A fixed-height slot row: its content truncates, an empty slot keeps the height. */
export function Slot({ h, children, end = false, data, className }: { h: number; children?: ReactNode; end?: boolean; data: string; className?: string }) {
  return (
    <div className={cn('flex min-w-0 items-center overflow-hidden', end && 'justify-end', className)} style={{ height: h }} data-showdown-row={data}>
      {children}
    </div>
  );
}

/* ── the frame's mark, the figure, the compact card ──────────────────── */

/** The frame's own season mark: the woven tag (cloth frames) or the S3 medallion (metal frames). */
export function FrameMark({ s, size }: { s: Side; size: number }) {
  if (s.mark.kind === 'tag') return <span className="block shrink-0" style={{ width: size * 1.4, height: (size * 1.4 * 26) / 40 }}><WovenTag family={s.mark.family} className="block size-full" /></span>;
  const m = FRAME_METAL[s.mark.metal];
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-poppins font-black leading-none" role="img" aria-label="Season 3"
      style={{ width: size, height: size, background: '#0F1E36', border: `${Math.max(2, size * 0.1)}px solid ${m.base}`, color: m.light, fontSize: size * 0.38 }} data-frame-mark="medal">
      S3
    </span>
  );
}

/** The player, drawn once: full body in their gear, alive (their idle ball move, their celebration when VS lands). */
export function Fig({ s, mirror = false, className, style }: { s: Pick<Side, 'side' | 'look' | 'loadout'>; mirror?: boolean; className?: string; style?: CSSProperties }) {
  const opp = s.side === 'opponent';
  const move = s.loadout.move ?? 'none';
  // The two sides half a loop (plus a beat) apart, so they never move in step.
  const phase = opp && move !== 'none' ? MOVE_LOOP[move] / 2 + 0.17 : 0;
  return (
    <div className={cn('relative', className)} style={{ aspectRatio: '496 / 840', ...style }} data-showdown-figure={s.side}>
      <MovingFigure look={s.look} loadout={s.loadout} phase={phase} celebrateAt={opp ? 1.25 : 1} mirror={mirror} className="absolute inset-0" />
    </div>
  );
}

/** The ground shadow under a standing figure. */
export function Shadow({ className }: { className?: string }) {
  return <div aria-hidden className={cn('absolute rounded-[50%] bg-black/30', className)} />;
}

const cardPct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
/** Something placed in a card-unit box (200 × 320) of the card. */
export function inBox(win: NonNullable<ShowdownLoadout['sceneWindow']>, children: ReactNode) {
  return (
    <div className="absolute overflow-hidden" style={{ left: cardPct(win.x, 200), top: cardPct(win.y, 320), width: cardPct(win.w, 200), height: cardPct(win.h, 320) }}>
      {children}
    </div>
  );
}

/**
 * The player's framed card. `scene`: drawn in the frame's opening behind the figure. `figure` false: the compact
 * plate (B), the window shows the held trophy or the club crest instead of a second figure.
 */
export function SideCard({ s, scene, figure = true, mirror = false, className }: { s: Side; scene?: ReactNode; figure?: boolean; mirror?: boolean; className?: string }) {
  const l = s.loadout;
  const cloth = l.frameOverride && l.sceneWindow ? l.sceneWindow : null;
  const fill = figure ? scene : <PlateWindow s={s} />;
  const frameOverride = cloth ? <>{inBox(cloth, fill)}{l.frameOverride}</> : l.frameOverride;
  return (
    <HonourCard frame={s.frame} frameOverride={frameOverride} scene={cloth ? undefined : fill} look={s.look} tierLabel={s.tierLabel}
      rpLabel={s.ranked && s.rp !== undefined ? ratingText(s) : undefined} country={s.flag} club={figure || l.hold ? s.clubId : null} hold={l.hold}
      boots={l.boots} gloves={l.gloves} armband={l.armband} kit={l.kit} mirror={mirror}
      sleeve={figure ? <Fig s={s} className="absolute inset-0" /> : undefined}
      className={cn(figure ? '[&_[data-card-figure]>:first-child]:invisible' : '[&_[data-card-figure]]:hidden [&_[data-card-hold]]:hidden', className)} />
  );
}

/** The compact plate's window: the held trophy, else the club crest, on the night sky. */
function PlateWindow({ s }: { s: Side }) {
  const hold = s.loadout.hold;
  const Held = hold ? TROPHIES[hold.trophy].Component : null;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#0D1A2E]">
      {Held && hold ? (
        <Held metal={hold.metal ?? TROPHIES[hold.trophy].metals[0]} plate={hold.plate} spot={hold.spot} className="h-[62%] w-auto" />
      ) : (
        <BoardBadge kind="club" value={s.club?.id ?? ''} className="size-[52%]" />
      )}
    </div>
  );
}

/* ── the stadium panorama ────────────────────────────────────────────── */

/** Deterministic widths and heights for the skyline. */
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Past the scene's own 400 units, either side: low outer stands with floodlight masts by the ground, then a flat city
 * skyline to the horizon. Drawn in the scene's units over it (its sky and land already run past its box).
 */
function SceneWings({ night, tints }: { night: boolean; tints?: [string, string] }) {
  const city = night ? '#0B1730' : '#8FB0D0';
  const cityFar = night ? '#0F1E3B' : '#A9C4DE';
  const stand = night ? '#1A2741' : '#C3CAD4';
  const standLine = night ? '#24365A' : '#AEB7C3';
  const lamp = night ? '#FFE8A3' : '#F4F1EA';
  const towers: ReactNode[] = [];
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 70; i++) {
      const w = 14 + rnd(i * 3 + dir) * 22;
      const h = 14 + rnd(i * 7 + dir * 5) * 58;
      const far = 120 + i * 26;
      const x = dir < 0 ? -far - w : 400 + far;
      towers.push(<rect key={`f${dir}${i}`} x={x + 9} y={HZ - h * 0.75 - 6} width={w} height={h * 0.75 + 6} fill={cityFar} />);
      towers.push(<rect key={`c${dir}${i}`} x={x} y={HZ - h} width={w * 0.8} height={h} fill={city} />);
      if (night && i % 3 === 0) towers.push(<rect key={`w${dir}${i}`} x={x + 3} y={HZ - h + 6} width={2.4} height={2.4} fill={lamp} opacity={0.55} />);
    }
  }
  const stands = [-1, 1].map((dir) => {
    const x0 = dir < 0 ? -4 : 404;
    const x1 = dir < 0 ? -230 : 630;
    const top = HZ - 26;
    const d = `M${x0} ${HZ} L${x0} ${top + 4} L${x1 + (dir < 0 ? 30 : -30)} ${top + 12} L${x1} ${HZ} Z`;
    return (
      <g key={dir}>
        <path d={d} fill={tints ? tints[dir < 0 ? 0 : 1] : stand} />
        {tints && <path d={`M${x0} ${top + 4} L${x1 + (dir < 0 ? 30 : -30)} ${top + 12}`} stroke={night ? '#FFFFFF' : '#0A1620'} strokeOpacity={0.35} strokeWidth="2" />}
        {[8, 15].map((k) => <path key={k} d={`M${x0} ${top + 4 + k} L${x1 + (dir < 0 ? 18 : -18)} ${top + 12 + k * 0.8}`} stroke={standLine} strokeWidth="1.2" />)}
        {[0.25, 0.7].map((f) => {
          const mx = x0 + (x1 - x0) * f;
          return (
            <g key={f}>
              <rect x={mx - 1.3} y={top - 46} width={2.6} height={50} fill={standLine} />
              <rect x={mx - 7} y={top - 52} width={14} height={7} rx={1} fill={night ? '#2C3E60' : '#8E98A6'} />
              {night && <rect x={mx - 5.5} y={top - 50.5} width={11} height={4} fill={lamp} opacity={0.85} />}
            </g>
          );
        })}
      </g>
    );
  });
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      {towers}
      {stands}
    </svg>
  );
}

/**
 * A stadium scene at a chosen size inside a clipping parent: the 400 × 240 scene box `h` tall (any CSS length),
 * centred on `x`, its bottom `bottom` above the parent's. Sky and land run past it; `wings` adds stands and skyline
 * either side so a wide box is never stretched.
 */
export function StadiumPanorama({ id, night, h, x = '50%', bottom = '0px', wings = true, tints, scene, tifo, className }: {
  id: StadiumId;
  /** A ground drawn instead of `id` (fills the scene box). */
  scene?: ReactNode;
  /** Drawn over the scene in its own 400 × 240 box (fills it): a tifo on a stand. */
  tifo?: ReactNode;
  night: boolean;
  h: string;
  x?: string;
  bottom?: string;
  wings?: boolean;
  /** The outer stands in each side's colours (left, right). */
  tints?: [string, string];
  className?: string;
}) {
  return (
    <div className={cn('pointer-events-none absolute', className)} style={{ height: h, aspectRatio: '400 / 240', left: x, bottom, transform: 'translateX(-50%)' }} data-showdown-panorama={id}>
      {scene ?? <StadiumArt id={id} night={night} animate={false} align="xMidYMax" />}
      {wings && <SceneWings night={night} tints={tints} />}
      {tifo && <div className="pointer-events-none absolute inset-0" data-showdown-tifo>{tifo}</div>}
    </div>
  );
}

/** Mown stripes and the touchline: what the figures stand on. */
export function Grass({ night, className, style }: { night: boolean; className?: string; style?: CSSProperties }) {
  const [a, b] = night ? ['#123B22', '#174829'] : ['#4E9A5A', '#58A664'];
  return (
    <div className={cn('absolute inset-x-0 bottom-0', className)} style={{ background: `repeating-linear-gradient(90deg, ${a} 0 72px, ${b} 72px 144px)`, ...style }} aria-hidden>
      <div className="absolute inset-x-0 top-[6%] h-[3px] bg-white/60" />
    </div>
  );
}

/* ── the shell's shared pieces ───────────────────────────────────────── */

/** Phone layout below 720 px of the showdown's own width, or in a tall narrow box. */
export const layoutFor = (w: number, h: number): Layout => (w < 720 || w / Math.max(1, h) < 0.75 ? 'vertical' : 'horizontal');

/** The app's own background (AppShellPageChrome's two layers), inside the showdown's box rather than fixed. */
export function AppBackground() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `image-set(url('${backgroundAssets.patternAvif}') type('image/avif'), url('/assets/bg-pattern.webp') type('image/webp'))` }} />
      <div aria-hidden className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(circle at top center, rgba(28,176,246,0.08), transparent 32%), radial-gradient(circle at bottom left, rgba(88,204,2,0.06), transparent 28%)' }} />
    </>
  );
}

/** The match kind ("Ranked 1v1", or just "1v1" when the mode already says it) and the kickoff word. */
export function useKind(ranked: boolean, mode?: string) {
  const { t } = useLocale();
  const named = !!mode && mode.includes(' · ');
  return { kind: <span>{!named && <>{ranked ? t('showdown.ranked') : t('showdown.friendly')} </>}<bdi className="text-brand-blue-light">1v1</bdi></span>, kickoff: t('showdown.kickoff') };
}

/** The VS disc (flat, a ring in the page colour). */
export function VsDisc({ size, ring = 0.06, className }: { size: number; ring?: number; className?: string }) {
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-brand-blue font-poppins font-semibold uppercase leading-none text-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.44, boxShadow: `0 0 0 ${Math.max(3, size * ring)}px hsl(var(--surface-page))` }} data-showdown-vs-disc>
      VS
    </span>
  );
}

export interface InfoSize {
  name: number; row: number; title: number; club: number; chip: number; chipText: number; medal: number; form: number; pill: number; gap: number;
}
export const infoSize = (u: number, k: Partial<InfoSize> = {}): InfoSize => ({
  name: px(u, k.name ?? 28), row: px(u, k.row ?? 28), title: px(u, k.title ?? 13), club: px(u, k.club ?? 13), chip: px(u, k.chip ?? 28),
  chipText: px(u, k.chipText ?? 11.5), medal: px(u, k.medal ?? 28), form: px(u, k.form ?? 22), pill: px(u, k.pill ?? 24), gap: px(u, k.gap ?? 6),
});

/**
 * The fixed rows, stacked: name (flag), title, club, special award, badges, form · ping, tier · RP. Every row keeps
 * its height when empty; `end` right-aligns the block (the opponent's side). `animate`: each row ticks in after `delay`.
 */
export function InfoRows({ s, z, end = false, pingLabel, delay = 0, reduce = false, nameRow, skip = [], className }: {
  s: Side; z: InfoSize; end?: boolean; pingLabel: string; delay?: number; reduce?: boolean; nameRow?: number;
  /** Rows shown elsewhere in the design (e.g. the title on a banner). */
  skip?: string[];
  className?: string;
}) {
  const rows: [string, number, ReactNode][] = [
    ['name', nameRow ?? z.name * 1.25, <NameSlot key="n" s={s} size={z.name} className={end ? 'flex-row-reverse' : undefined} />],
    ['title', z.row, <TitleSlot key="t" s={s} size={z.title} />],
    ['club', z.row, <ClubSlot key="c" s={s} size={z.club} />],
    ['special', z.chip + 2, <SpecialSlot key="a" s={s} h={z.chip} text={z.chipText} />],
    ['badges', z.medal + 2, <Medals key="b" s={s} size={z.medal} />],
    ['form', z.pill + 2, <span key="f" className={cn('flex items-center', end && 'flex-row-reverse')} style={{ gap: z.gap }}><FormPills s={s} size={z.form} /><PingPill s={s} h={z.pill} label={pingLabel} /></span>],
    ['tier', z.pill + 2, <TierPill key="r" s={s} h={z.pill} />],
  ];
  return (
    <div className={cn('flex min-w-0 flex-col', end ? 'items-end' : 'items-start', className)} style={{ gap: z.gap }} data-showdown-rows data-align={end ? 'end' : 'start'}>
      {rows.filter(([k]) => !skip.includes(k)).map(([k, h, el], i) => (
        <motion.div key={k} initial={reduce ? { opacity: 0 } : { opacity: 0, x: end ? 10 : -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: delay + i * 0.05, duration: 0.26 }}
          className={cn('flex w-full min-w-0 items-center overflow-hidden', end && 'justify-end')} style={{ height: h }} data-showdown-row={k}>
          {el}
        </motion.div>
      ))}
    </div>
  );
}

export interface DesignProps {
  you: Side;
  them: Side;
  layout: Layout;
  gameMode?: string;
  ranked: boolean;
  pingLabel: string;
  /** The showdown's own box (px). */
  w: number;
  h: number;
  /** Phones: the info panel as a low strip on the half's bottom edge, or a compact card in a lower corner. */
  mobilePanel?: MobilePanel;
  /** What the match is worth to you (design a). */
  stakes?: ReactNode;
}
export type MobilePanel = 'strip' | 'corner';

/** The frame as a thick flat border: cloth stitched (a dashed line in its light colour), metal with a bevel line. */
export function FrameBorder({ s, b, className }: { s: Side; b: number; className?: string }) {
  const p = s.palette;
  const line = Math.max(1.5, b * 0.14);
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0', className)} style={{ border: `${b}px solid ${p.base}`, boxShadow: `inset 0 0 0 ${line}px ${p.dark}, 0 0 0 ${line}px ${p.dark}` }} data-frame-border={p.cloth ? 'cloth' : 'metal'}>
      {p.cloth ? (
        <div className="absolute" style={{ inset: -b * 0.62, border: `${line}px dashed ${p.light}`, opacity: 0.9 }} />
      ) : (
        <div className="absolute" style={{ inset: -b * 0.7, border: `${line}px solid ${p.light}`, opacity: 0.75 }} />
      )}
    </div>
  );
}

/* ── the showcase: every item a player has, in fixed rows ────────────── */

export type RowKey = 'name' | 'rank' | 'title' | 'award' | 'badges' | 'form' | 'club';
export const ALL_ROWS: RowKey[] = ['name', 'rank', 'title', 'award', 'badges', 'form', 'club'];

export interface ShowSize { name: number; text: number; row: number; chip: number; medal: number; pill: number; gap: number }
/** Sizes in px at unit `u`; text never under 11 px. */
export const showSize = (u: number, k: Partial<ShowSize> = {}): ShowSize => ({
  name: px(u, k.name ?? 26), text: Math.max(11, px(u, k.text ?? 13)), row: Math.max(17, px(u, k.row ?? 24)), chip: Math.max(22, px(u, k.chip ?? 28)),
  medal: Math.max(20, px(u, k.medal ?? 28)), pill: Math.max(20, px(u, k.pill ?? 24)), gap: px(u, k.gap ?? 6),
});

/** The content of one showcase row. */
export function ShowItem({ s, k, z, end = false, center = false, pingLabel }: { s: Side; k: RowKey; z: ShowSize; end?: boolean; center?: boolean; pingLabel: string }): ReactNode {
  switch (k) {
    case 'name': return <NameSlot s={s} size={z.name} className={end ? 'flex-row-reverse' : undefined} />;
    case 'rank': return s.ranked ? <TierPill s={s} h={z.pill} align={center ? 'center' : end ? 'end' : 'start'} /> : null;
    case 'title': return <TitleSlot s={s} size={z.text} />;
    case 'award': return <SpecialSlot s={s} h={z.chip} text={Math.max(11, z.chip * 0.42)} />;
    case 'badges': return s.badges.length ? <Medals s={s} size={z.medal} /> : null;
    case 'form': return <span className={cn('flex items-center', end && 'flex-row-reverse')} style={{ gap: z.gap }}><FormPills s={s} size={z.pill * 0.92} /><PingPill s={s} h={z.pill * 0.92} label={pingLabel} /></span>;
    case 'club': return <span className={cn('flex min-w-0', end && 'flex-row-reverse')}><ClubSlot s={s} size={z.text} /></span>;
  }
}

export const rowHeight = (k: RowKey, z: ShowSize, s?: Side) =>
  k === 'rank' && s?.rankLines === 2 ? (Math.max(z.pill, z.row) + 2) * 2 + RANK_LINE_GAP : k === 'name' ? Math.round(z.name * 1.25) : k === 'award' || k === 'title' ? z.chip + 2 : k === 'badges' ? Math.max(z.medal, z.row) + 2 : k === 'form' || k === 'rank' ? Math.max(z.pill, z.row) + 2 : z.row;

/**
 * The showcase rows, stacked (or in two columns after the name). Every row keeps its height when empty. Rows tick in
 * from `delay`, `step` apart, so both sides fill in step.
 */
export function ShowcaseRows({ s, z, end = false, center = false, pingLabel, keys = ALL_ROWS, delay = 1, step = 0.07, reduce = false, columns = 1, className }: {
  s: Side; z: ShowSize; end?: boolean; center?: boolean; pingLabel: string; keys?: RowKey[]; delay?: number; step?: number; reduce?: boolean; columns?: 1 | 2; className?: string;
}) {
  const row = (k: RowKey, i: number) => (
    <motion.div key={k} initial={reduce ? { opacity: 0 } : { opacity: 0, x: end ? 10 : -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: delay + i * step, duration: 0.24 }}
      className={cn('flex w-full min-w-0 items-center overflow-hidden', center ? 'justify-center' : end && 'justify-end')} style={{ height: rowHeight(k, z, s) }} data-showdown-row={k}>
      <ShowItem s={s} k={k} z={z} end={end} center={center} pingLabel={pingLabel} />
    </motion.div>
  );
  if (columns === 2) {
    const [head, ...rest] = keys;
    const half = Math.ceil(rest.length / 2);
    const cols = [rest.slice(0, half), rest.slice(half)];
    return (
      <div className={cn('flex min-w-0 flex-col', className)} style={{ gap: z.gap }} data-showdown-rows data-align={end ? 'end' : 'start'}>
        {head && row(head, 0)}
        <div className={cn('grid min-w-0 grid-cols-2', end && '[direction:rtl]')} style={{ columnGap: z.gap * 3 }}>
          {cols.map((c, ci) => (
            <div key={ci} className="flex min-w-0 flex-col [direction:ltr]" style={{ gap: z.gap }}>{c.map((k, i) => row(k, 1 + ci * half + i))}</div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={cn('flex min-w-0 flex-col', center ? 'items-center' : end ? 'items-end' : 'items-start', className)} style={{ gap: z.gap }} data-showdown-rows data-align={center ? 'center' : end ? 'end' : 'start'}>
      {keys.map(row)}
    </div>
  );
}
