'use client';

/**
 * Dev lab for Showdown v2 (`/dev/showdown?v=2`): both sides' season loadouts, switched live, three presets, replay, and
 * the whole setup kept in the URL so a link shares it. Invented players only; award data from the awards catalog.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Link2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { BallMetal } from '@/features/awards/art/GoldenBall';
import { TROPHIES, trophyName, type TrophyId } from '@/features/awards/art/trophies';
import type { HeldTrophy } from '@/features/awards/card/HonourCard';
import { FRAME_WINDOW } from '@/features/awards/art/completion';
import { COMPLETION_ART, completionFrame } from '@/features/awards/profile/completion';
import { NICK } from '@/features/awards/profile/data';
import { BadgeMedal } from '@/features/flair/BadgeMedal';
import { FlairFrame } from '@/features/flair/FlairFrame';
import { STORE_FRAME_BY_ID, TIERS, tierLabel, type Tier } from '@/features/flair/catalog';
import { clubOf } from '@/features/leaderboard/boards';
import { BOARD_CLUB_IDS } from '@/lib/fanClubs';
import { BALL_ITEMS } from '@/features/play-redesign/cosmetics/locker';
import { SCENES, type StadiumId } from '@/features/stadiums/art/scenes';
import { STADIUM_BY_ID } from '@/features/stadiums/catalog';
import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { JERSEY_PARTS } from '@/lib/avatars/parts';
import { ballImage, type BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { setUserPreferences, useUserPreferences } from '@/lib/preferences/userPreferences';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import {
  BADGE_OPTIONS, COMPLETION_FRAME_OPTIONS, EARNED_FRAMES, MARKS_IN_WINDOW, GAME_MODES, badgeOf, completionId, isCompletion, SPECIAL_OPTIONS, STORE_FRAMES_SHOWN, TITLE_OPTIONS,
  frameRef, specialAward, specialLabel, titleById, type PinnedBadge, type ShowdownLoadout,
} from './loadout';
import { CardFramesGrid } from './CardFramesGrid';
import { ShowdownV2 } from './ShowdownV2';
import { STANCES, type StanceId } from './stances';
import { DESIGNS, UnitCtx, layoutFor, useBoxSize, useSide, type Design, type MobilePanel } from './parts';
import { FramePanel } from './framePanel';

type Form = 'W' | 'L' | 'D';
export interface SideSetup {
  name: string;
  country: string;
  /** Index into the club list (BOARD_CLUB_IDS); -1: none. */
  club: number;
  tier: Tier;
  rp: number;
  form: string;
  ping: number;
  frame: string;
  title: string;
  /** Pinned badges, `<key>.<grade>` comma-separated (up to 3). */
  badges: string;
  special: string;
  hold: TrophyId | '';
  holdMetal: BallMetal;
  stadium: StadiumId;
  night: boolean;
  ball: BallStyle;
  jersey: string;
  boots: BallMetal | '';
  gloves: boolean;
  armband: boolean;
  kit: boolean;
  /** Ever-present's teal day band on the sleeve. */
  dayband: boolean;
  stance: StanceId;
  /** Rank per game, `Game:Tier:RP` joined by `|`; a game not listed uses `tier` and `rp`. */
  ranks: string;
  badgeCount: number;
  /** 'rank': the tier frame of this game's rank; 'equipped': `frame` is worn instead. */
  frameMode: 'rank' | 'equipped';
}
export interface Setup {
  mode: string;
  match: 'ranked' | 'friendly';
  /** Not kept in the URL: a stale forced layout once showed the phone layout on a desktop. */
  layout: 'auto' | 'horizontal' | 'vertical';
  /** The design on wide screens and on phones. */
  design: Design;
  mdesign: Design;
  /** Phones: the info panel as a bottom strip or a corner card. */
  mpanel?: MobilePanel;
  you: SideSetup;
  opp: SideSetup;
}

const LOOK: Record<'you' | 'opp', AvatarCustomization> = {
  you: YOU_PRESET.look as AvatarCustomization,
  opp: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_short_twists' } as AvatarCustomization,
};
const COUNTRIES = ['GE', 'AR', 'BR', 'ES', 'TR', 'MX', 'FR', 'PT', 'GR', 'DE', 'IT', 'US'];
const STADIUM_IDS = Object.keys(SCENES) as StadiumId[];

const NEW: SideSetup = {
  name: NICK, country: 'AR', club: 0, tier: 'Academy', rp: 40, form: 'WLW', ping: 62, frame: 'tier', title: '', badges: '', special: '', hold: '', holdMetal: 'gold',
  stadium: 'local', night: true, ball: 'classic', jersey: '', boots: '', gloves: false, armband: false, kit: false, dayband: false,
  stance: 'thumbs', ranks: '', badgeCount: 0, frameMode: 'rank',
};
/** Strong stances by default. */
const LIVELY = { you: { stance: 'crossed' }, opp: { stance: 'landing' } } as const;
/** The game alone: "Quiz Match · Ranked" → "Quiz Match". */
const gameOf = (mode: string) => mode.split(' · ')[0] ?? mode;
/** This side's rank in `game`. */
function rankFor(s: SideSetup, game: string): { tier: Tier; rp: number } {
  for (const e of s.ranks.split('|')) {
    const [g, t, rp] = e.split(':');
    if (g === game && t && (TIERS as readonly string[]).includes(t)) return { tier: t as Tier, rp: Number(rp) || 0 };
  }
  return { tier: s.tier, rp: s.rp };
}
/** `ranks` with `game` set to `tier` / `rp`. */
function withRank(s: SideSetup, game: string, tier: Tier, rp: number): string {
  const rest = s.ranks.split('|').filter((e) => e && e.split(':')[0] !== game);
  return [...rest, `${game}:${tier}:${rp}`].join('|');
}
export const PRESETS: { id: string; name: string; setup: Setup }[] = [
  {
    id: 'new', name: 'New vs New',
    setup: { mode: 'Kick Off · Ranked', match: 'ranked', layout: 'auto', design: 'a', mdesign: 'a', you: { ...NEW, ...LIVELY.you, badges: 'debut_match.1', badgeCount: 1 }, opp: { ...NEW, ...LIVELY.opp, name: 'ZORVIK_11', country: 'GE', club: 3, rp: 55, form: 'LWD', ping: 74, ball: 'classicred' } },
  },
  {
    id: 'demo', name: 'Demo vs GOAT',
    setup: {
      mode: 'Kick Off · Ranked', match: 'ranked', layout: 'auto', design: 'a', mdesign: 'a',
      you: { ...NEW, ...LIVELY.you, badgeCount: 48, tier: 'Legend', rp: 2840, form: 'WWL', frame: 'completion:treble', title: 'a:collector', badges: 'hat_trick_hero.3,perfect_match.2,ever_present.3', special: 'goat-darts-501', stadium: 'floodlit', ball: 'goldwaves22', boots: 'gold' },
      opp: { ...NEW, ...LIVELY.opp, badgeCount: 96, name: 'ZORVIK_11', country: 'GE', club: 3, tier: 'GOAT', rp: 3720, form: 'WWW', ping: 71, frame: 'store:frame_kit_georgia', title: 'f:unstoppable', badges: 'on_fire.3,mastery.3', special: 'goat-quiz-match', stadium: 'tbilisi', ball: 'aztec86' },
    },
  },
  {
    id: 'ball', name: 'Golden Ball vs Season Cup',
    setup: {
      mode: 'Darts 501', match: 'ranked', layout: 'auto', design: 'a', mdesign: 'a',
      you: { ...NEW, ...LIVELY.you, badgeCount: 110, tier: 'GOAT', rp: 3920, form: 'WWW', frame: 'earned:golden-ball', title: 'a:perfect-season', badges: 'cabinet.3,world_cup.3,mastery.3', special: 'golden-ball', hold: 'golden-ball', stadium: 'desert', ball: 'season3', boots: 'gold', gloves: true, armband: true, kit: true },
      opp: { ...NEW, ...LIVELY.opp, badgeCount: 88, name: 'ZORVIK_11', country: 'TR', club: 5, tier: 'GOAT', rp: 3650, form: 'WLW', ping: 80, frame: 'earned:team-of-season', title: 'a:cup-darts-501', badges: 'specialist.3,comeback.2,clean_sheet.1', special: 'cup-darts-501', hold: 'season-cup', stadium: 'istanbul', ball: 'goldfinal06', boots: 'silver' },
    },
  },
  {
    id: 'perfect', name: 'Perfect Season vs Grand Slam',
    setup: {
      mode: 'Tenable', match: 'ranked', layout: 'auto', design: 'a', mdesign: 'a',
      you: { ...NEW, ...LIVELY.you, badgeCount: 122, tier: 'GOAT', rp: 3910, form: 'WWW', frame: 'completion:perfect-season', frameMode: 'equipped', title: 'a:perfect-season', badges: 'cabinet.3,ever_present.3,mastery.3', special: 'perfect-season', stadium: 'floodlit', ball: 'season3', dayband: true },
      opp: { ...NEW, ...LIVELY.opp, badgeCount: 104, name: 'ZORVIK_11', country: 'GE', club: 3, tier: 'GOAT', rp: 3780, form: 'WWL', ping: 71, frame: 'completion:grand-slam', frameMode: 'equipped', title: 'a:every-title', badges: 'on_fire.3,specialist.3,comeback.2', special: 'grand-slam', stadium: 'tbilisi', ball: 'goldfinal06', kit: true },
    },
  },
  {
    id: 'album', name: 'Album vs Ten',
    setup: {
      mode: 'Kick Off · Ranked', match: 'ranked', layout: 'auto', design: 'a', mdesign: 'a',
      you: { ...NEW, ...LIVELY.you, badgeCount: 92, tier: 'Legend', rp: 2960, form: 'WWL', frame: 'completion:collector', frameMode: 'equipped', title: 'a:collector', badges: 'hat_trick_hero.3,perfect_match.2,ever_present.3', special: 'collector', stadium: 'floodlit', ball: 'season3' },
      opp: { ...NEW, ...LIVELY.opp, badgeCount: 104, name: 'ZORVIK_11', country: 'GE', club: 3, tier: 'GOAT', rp: 3780, form: 'WWW', ping: 71, frame: 'completion:grand-slam', frameMode: 'equipped', title: 'a:every-title', badges: 'on_fire.3,specialist.3,comeback.2', special: 'grand-slam', stadium: 'tbilisi', ball: 'goldfinal06', kit: true },
    },
  },
  {
    id: 'full', name: 'Fully loaded vs fully loaded',
    setup: {
      mode: 'Kick Off · Ranked', match: 'ranked', layout: 'auto', design: 'a', mdesign: 'a',
      you: { ...NEW, ...LIVELY.you, name: 'MAXIMILIANO_DELACRUZ_77', ranks: 'Kick Off:GOAT:12480|Darts 501:KeyPlayer:1240|Tenable:Legend:4310', country: 'AR', club: 1, tier: 'Captain', rp: 1980, form: 'WWW', ping: 38, frame: 'completion:perfect-season', title: 'a:every-title', badges: 'cabinet.3,ever_present.3,mastery.3', badgeCount: 122, special: 'perfect-season', stadium: 'buenosaires', ball: 'season3', boots: 'gold', armband: true, kit: true, dayband: true },
      opp: { ...NEW, ...LIVELY.opp, name: 'KONSTANTINOS_PAPADOPOULOS', ranks: 'Kick Off:Legend:6820|Darts 501:GOAT:11960|Tenable:World-Class:3150', country: 'GR', club: 4, tier: 'Starting11', rp: 880, form: 'WLW', ping: 94, frame: 'earned:golden-ball', title: 'a:perfect-season', badges: 'on_fire.3,specialist.3,comeback.2', badgeCount: 117, special: 'golden-ball', hold: 'golden-ball', stadium: 'piraeus', ball: 'goldfinal06', boots: 'gold', gloves: true, armband: true, dayband: true },
    },
  },
];

/* ── URL ─────────────────────────────────────────────────────────────── */

const SIDE_KEYS = Object.keys(NEW) as (keyof SideSetup)[];
function decodeSide(q: URLSearchParams, prefix: string, base: SideSetup): SideSetup {
  const s = { ...base } as Record<string, unknown>;
  for (const k of SIDE_KEYS) {
    const v = q.get(`${prefix}${k}`);
    if (v === null) continue;
    const d = base[k];
    s[k] = typeof d === 'number' ? Number(v) || 0 : typeof d === 'boolean' ? v === '1' : v;
  }
  return s as unknown as SideSetup;
}
function decode(q: URLSearchParams): Setup {
  const base = PRESETS[1]!.setup;
  const design = (k: string, d: Design): Design => (DESIGNS.some((x) => x.id === q.get(k)) ? (q.get(k) as Design) : d);
  return {
    mode: q.get('mode') ?? base.mode,
    match: q.get('match') === 'friendly' ? 'friendly' : 'ranked',
    layout: 'auto',
    design: design('design', base.design),
    mdesign: design('mdesign', base.mdesign),
    mpanel: q.get('mpanel') === 'corner' ? 'corner' : 'strip',
    you: legacy(q, decodeSide(q, 'y_', base.you), 'y_'),
    opp: legacy(q, decodeSide(q, 'o_', base.opp), 'o_'),
  };
}
/** Old links: `equipped=1` wore both sides' frames. */
function legacy(q: URLSearchParams, s: SideSetup, prefix: string): SideSetup {
  return q.get('equipped') === '1' && q.get(`${prefix}frameMode`) === null ? { ...s, frameMode: 'equipped' } : s;
}
/** The setup as query params (the lab's URL, and the phone preview's frame). */
function encode(s: Setup): URLSearchParams {
  const p = new URLSearchParams();
  p.set('v', '2');
  p.set('mode', s.mode);
  p.set('match', s.match);
  p.set('design', s.design);
  p.set('mdesign', s.mdesign);
  p.set('mpanel', s.mpanel ?? 'strip');
  for (const [prefix, side] of [['y_', s.you], ['o_', s.opp]] as const) {
    for (const k of SIDE_KEYS) {
      const v = side[k];
      p.set(`${prefix}${k}`, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
    }
  }
  return p;
}
function writeUrl(s: Setup, panel: boolean, device: Device) {
  const p = encode(s);
  if (!panel) p.set('panel', '0');
  if (device === 'phone') p.set('device', 'phone');
  window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}`);
}

type Device = 'screen' | 'phone';
/** A phone viewport (iPhone 14/15 size): the preview frame renders the page at this real width, so phone rules apply. */
const PHONE = { w: 390, h: 844 };

/* ── side → screen props ─────────────────────────────────────────────── */

function heldOf(s: SideSetup): HeldTrophy | null {
  if (!s.hold) return null;
  const metals = TROPHIES[s.hold].metals;
  const metal = metals.includes(s.holdMetal) ? s.holdMetal : metals[0];
  const cup = specialAward(s.special);
  const plate = s.hold === 'super-golden-ball' ? 'S3–S6' : s.hold === 'season-cup' && cup?.game ? cup.name.replace(/ Season Cup$/, '') : 'S3';
  return { trophy: s.hold, metal, plate, spot: s.hold === 'team-of-season' ? 6 : undefined, label: trophyName(s.hold, metal) };
}
/** A completion frame as drawn for this side: the Cabinet's shelf holds their pinned badges. */
function completionFrameOf(id: string, badges: PinnedBadge[]) {
  const pins = badges.map((b, i) => <BadgeMedal key={i} art={b.art} grade={b.grade} size={64} className="!size-full" />);
  return completionFrame(id, { date: '14 FEB 2027', badges: pins, backdrop: false });
}
export function loadoutOf(s: SideSetup, game: string): ShowdownLoadout {
  const title = titleById(s.title);
  const badges = s.badges.split(',').map(badgeOf).filter((b) => b !== null).slice(0, 3);
  // The frame follows this game's rank unless this side wears a frame.
  const choice = s.frameMode === 'equipped' ? s.frame : 'tier';
  const done = completionId(choice);
  return {
    frame: frameRef(choice, rankFor(s, game).tier, s.name),
    frameOverride: done ? completionFrameOf(done, badges) : undefined,
    frameId: done ?? undefined,
    sceneWindow: done ? FRAME_WINDOW[COMPLETION_ART[done as keyof typeof COMPLETION_ART]] : undefined,
    marksInWindow: !!done && MARKS_IN_WINDOW.has(done),
    title: title ? { text: title.text, seal: title.seal, woven: title.woven } : null,
    badges,
    special: s.special || null,
    hold: heldOf(s),
    stadium: s.stadium,
    night: s.night,
    ball: s.ball,
    boots: s.boots || null,
    gloves: s.gloves,
    armband: s.armband,
    kit: s.kit,
    dayBand: s.dayband,
    stance: s.stance,
    badgeCount: s.badgeCount,
  };
}
export function infoOf(s: SideSetup, who: 'you' | 'opp', ranked: boolean, game: string) {
  const look = s.jersey ? { ...LOOK[who], jersey: s.jersey } : LOOK[who];
  const r = rankFor(s, game);
  return {
    username: s.name,
    avatar: 'avatar-1',
    avatarCustomization: look,
    rankPoints: ranked ? r.rp : undefined,
    tier: ranked ? r.tier : undefined,
    countryCode: s.country,
    favoriteClub: s.club >= 0 ? BOARD_CLUB_IDS[s.club] ?? null : null,
    recentForm: s.form.split('').filter((c): c is Form => c === 'W' || c === 'L' || c === 'D'),
    pingMs: s.ping,
  };
}

/* ── panel primitives ────────────────────────────────────────────────── */

const label = 'mb-1 block font-poppins text-[10px] font-bold uppercase tracking-[0.12em] text-white/50';
const field = 'h-9 w-full rounded-[10px] bg-white/[0.07] px-2.5 font-poppins text-[12px] font-semibold text-white outline-none focus:bg-white/[0.11]';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-white/10 py-3.5 first:border-t-0 first:pt-0">
      <h3 className="mb-2.5 font-poppins text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/80">{title}</h3>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}
function Seg<T extends string>({ value, options, onChange, labels }: { value: T; options: readonly T[]; onChange: (v: T) => void; labels?: Partial<Record<T, string>> }) {
  return (
    <div className="flex rounded-[10px] bg-white/[0.07] p-0.5">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={cn('h-8 flex-1 rounded-[8px] px-1.5 font-poppins text-[10.5px] font-extrabold uppercase tracking-wide transition-colors', value === o ? 'bg-white text-surface-page' : 'text-white/55 hover:text-white')}>
          {labels?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}
function Sel({ value, onChange, children, title }: { value: string; onChange: (v: string) => void; children: ReactNode; title: string }) {
  return (
    <label className="block">
      <span className={label}>{title}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>{children}</select>
    </label>
  );
}
function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" onClick={() => onChange(!on)} aria-pressed={on}
      className={cn('h-8 rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide transition-colors', on ? 'bg-[#D4AF37] text-[#2A2108]' : 'bg-white/[0.07] text-white/60 hover:text-white')}>
      {children}
    </button>
  );
}

/** A frame as a small swatch (the art only, no figure). */
function FrameSwatch({ choice, tier, nick, on, onClick, name }: { choice: string; tier: Tier; nick: string; on: boolean; onClick: () => void; name: string }) {
  return (
    <button type="button" onClick={onClick} title={name} aria-pressed={on}
      className={cn('flex flex-col items-center gap-1 rounded-[10px] p-1 transition-colors', on ? 'bg-white/[0.14]' : 'hover:bg-white/[0.06]')} style={on ? { boxShadow: 'inset 0 0 0 1.5px #FFE500' } : undefined} data-frame-choice={choice}>
      <span className="relative block aspect-[200/320] w-[38px]">{completionId(choice) ? completionFrame(completionId(choice)!, { date: '14 FEB 2027' }) : <FlairFrame frame={frameRef(choice, tier, nick)} size="row" />}</span>
      <span className="w-[52px] truncate text-center font-poppins text-[8.5px] font-bold uppercase leading-none text-white/60">{name}</span>
    </button>
  );
}

/** Up to three pinned badges, in the order picked; click a picked one again to step its grade, then unpin it. */
function BadgePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const pins = value.split(',').filter(Boolean);
  const click = (key: string) => {
    const at = pins.findIndex((p) => p.split('.')[0] === key);
    if (at < 0) return pins.length < 3 && onChange([...pins, `${key}.1`].join(','));
    const g = Number(pins[at]!.split('.')[1]) || 1;
    const next = g < 3 && badgeOf(`${key}.1`)?.grade !== badgeOf(`${key}.3`)?.grade ? pins.map((p, i) => (i === at ? `${key}.${g + 1}` : p)) : pins.filter((_, i) => i !== at);
    onChange(next.join(','));
  };
  return (
    <div>
      <span className={label}>Pinned badges · {pins.length} / 3 (click again: grade, then unpin)</span>
      <div className="grid grid-cols-8 gap-1">
        {BADGE_OPTIONS.map((b) => {
          const pin = pins.find((p) => p.split('.')[0] === b.key);
          const shown = badgeOf(pin ?? `${b.key}.3`);
          return (
            <button key={b.key} type="button" onClick={() => click(b.key)} title={b.name} aria-pressed={!!pin}
              className={cn('flex aspect-square items-center justify-center rounded-[8px]', pin ? 'bg-white/[0.16]' : 'opacity-45 hover:opacity-80')} style={pin ? { boxShadow: 'inset 0 0 0 1.5px #FFE500' } : undefined}>
              {shown && <BadgeMedal art={shown.art} grade={shown.grade} size={26} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SidePanel({ s, set, game }: { s: SideSetup; set: (patch: Partial<SideSetup>) => void; game: string }) {
  const rank = rankFor(s, game);
  const worn = s.frameMode === 'equipped';
  const wears = (choice: string) => worn && s.frame === choice;
  const wear = (frame: string) => set({ frame, frameMode: 'equipped' });
  const metals = s.hold ? TROPHIES[s.hold].metals : [];
  return (
    <>
      <Section title="Player">
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className={label}>Name</span><input value={s.name} maxLength={16} onChange={(e) => set({ name: e.target.value })} className={field} /></label>
          <Sel title="Country" value={s.country} onChange={(country) => set({ country })}>{COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</Sel>
        </div>
        <Sel title="Favourite club" value={String(s.club)} onChange={(v) => set({ club: Number(v) })}>
          <option value="-1">None</option>
          {BOARD_CLUB_IDS.map((id, i) => <option key={id} value={i}>{clubOf(id)?.label ?? id}</option>)}
        </Sel>
        <div className="grid grid-cols-[1fr_96px] gap-2">
          <Sel title={`Tier in ${game}`} value={rank.tier} onChange={(v) => set({ ranks: withRank(s, game, v as Tier, rank.rp) })}>{TIERS.map((t) => <option key={t} value={t}>{tierLabel(t)}</option>)}</Sel>
          <label className="block"><span className={label}>RP</span><input type="number" min={0} max={99999} value={rank.rp} onChange={(e) => set({ ranks: withRank(s, game, rank.tier, Number(e.target.value) || 0) })} className={field} /></label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className={label}>Form (W L D)</span><input value={s.form} maxLength={3} onChange={(e) => set({ form: e.target.value.toUpperCase().replace(/[^WLD]/g, '') })} className={field} /></label>
          <label className="block"><span className={label}>Ping ms</span><input type="number" min={10} max={999} value={s.ping} onChange={(e) => set({ ping: Number(e.target.value) || 0 })} className={field} /></label>
        </div>
      </Section>
      <Section title="Frame">
        <div>
          <span className={label}>Rank frame follows the tier in this game; pick any other to wear it.</span>
          <div className="flex flex-wrap gap-0.5">
            <FrameSwatch choice="tier" tier={rank.tier} nick={s.name} on={!worn} onClick={() => set({ frameMode: 'rank' })} name={`Rank · ${tierLabel(rank.tier)}`} />
            {EARNED_FRAMES.map((f) => <FrameSwatch key={f.id} choice={`earned:${f.id}`} tier={rank.tier} nick={s.name} on={wears(`earned:${f.id}`)} onClick={() => wear(`earned:${f.id}`)} name={f.name} />)}
            {COMPLETION_FRAME_OPTIONS.map((f) => <FrameSwatch key={f.id} choice={`completion:${f.id}`} tier={rank.tier} nick={s.name} on={wears(`completion:${f.id}`)} onClick={() => wear(`completion:${f.id}`)} name={f.name} />)}
            {([1, 2, 3] as const).map((n) => <FrameSwatch key={`wl${n}`} choice={`wl:${n}`} tier={rank.tier} nick={s.name} on={wears(`wl:${n}`)} onClick={() => wear(`wl:${n}`)} name={`Weekend League · ${['1st', '2nd', '3rd'][n - 1]}`} />)}
            <FrameSwatch choice="road" tier={rank.tier} nick={s.name} on={wears('road')} onClick={() => wear('road')} name="Season Pass" />
            {STORE_FRAMES_SHOWN.map((id) => <FrameSwatch key={id} choice={`store:${id}`} tier={rank.tier} nick={s.name} on={wears(`store:${id}`)} onClick={() => wear(`store:${id}`)} name={STORE_FRAME_BY_ID[id].name} />)}
          </div>
        </div>
      </Section>
      <Section title="Title and award">
        <Sel title="Title" value={s.title.startsWith('c:') ? 'custom' : s.title} onChange={(title) => set({ title: title === 'custom' ? `c:${s.title.startsWith('c:') ? s.title.slice(2) : 'Name on the Shirt · Full Cabinet S3'}` : title })}>
          <option value="">None</option>
          <option value="custom">Custom words…</option>
          {['Season 3 awards', 'Titles'].map((g) => (
            <optgroup key={g} label={g}>{TITLE_OPTIONS.filter((t) => t.group === g).map((t) => <option key={t.id} value={t.id}>{t.text}</option>)}</optgroup>
          ))}
        </Sel>
 {s.title.startsWith('c:') && <input value={s.title.slice(2)} maxLength={48} onChange={(e) => set({ title: `c:${e.target.value}` })} className={field} aria-label="Custom title" />}
        <BadgePicker value={s.badges} onChange={(badges) => set({ badges })} />
        <Sel title="Special award (chip)" value={s.special} onChange={(special) => set({ special })}>
          <option value="">None</option>
          {(['Results · metal plaque', 'Completion · fabric tag'] as const).map((g, i) => (
            <optgroup key={g} label={g}>{SPECIAL_OPTIONS.filter((a) => isCompletion(a) === (i === 1)).map((a) => <option key={a.id} value={a.id}>{specialLabel(a)}</option>)}</optgroup>
          ))}
        </Sel>
        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <Sel title="Trophy in hand" value={s.hold} onChange={(v) => set({ hold: v as TrophyId | '' })}>
            <option value="">None</option>
            {(Object.keys(TROPHIES) as TrophyId[]).map((id) => <option key={id} value={id}>{TROPHIES[id].name}</option>)}
          </Sel>
          {metals.length > 1 && <Seg value={metals.includes(s.holdMetal) ? s.holdMetal : metals[0]!} options={metals} onChange={(holdMetal) => set({ holdMetal })} labels={{ gold: 'Au', silver: 'Ag', bronze: 'Br' }} />}
        </div>
      </Section>
      <Section title="Wearing">
        <div>
          <span className={label}>Boots</span>
          <Seg value={s.boots || 'none'} options={['none', 'gold', 'silver', 'bronze'] as const} onChange={(v) => set({ boots: v === 'none' ? '' : v })} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Toggle on={s.gloves} onChange={(gloves) => set({ gloves })}>Golden gloves</Toggle>
          <Toggle on={s.armband} onChange={(armband) => set({ armband })}>Captain armband</Toggle>
          <Toggle on={s.dayband} onChange={(dayband) => set({ dayband })}>Day band 120</Toggle>
          <Toggle on={s.kit} onChange={(kit) => set({ kit })}>Golden kit</Toggle>
        </div>
        <Sel title="Jersey" value={s.jersey} onChange={(jersey) => set({ jersey })}>
          <option value="">Their own</option>
          {JERSEY_PARTS.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
        </Sel>
      </Section>
      <Section title="Stance and showcase">
        <Sel title="Stance" value={s.stance} onChange={(v) => set({ stance: v as StanceId })}>{STANCES.map((st) => <option key={st.id} value={st.id}>{st.name}{s.hold && st.armsOnly ? ' (legs only: holding a trophy)' : ''}</option>)}</Sel>
        <div className="grid grid-cols-[1fr_96px] gap-2">
          <Sel title="Badges in all" value={String(s.badgeCount)} onChange={(v) => set({ badgeCount: Number(v) })}>{[0, 1, 3, 12, 48, 96, 122].map((n) => <option key={n} value={n}>{n}</option>)}</Sel>
        </div>
      </Section>
      <Section title="Stadium and ball">
        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <Sel title="Stadium" value={s.stadium} onChange={(v) => set({ stadium: v as StadiumId })}>{STADIUM_IDS.map((id) => <option key={id} value={id}>{STADIUM_BY_ID[id]?.name ?? id}</option>)}</Sel>
          <Seg value={s.night ? 'night' : 'day'} options={['day', 'night'] as const} onChange={(v) => set({ night: v === 'night' })} />
        </div>
        <div>
          <span className={label}>Ball · {BALL_ITEMS.find((b) => b.id === s.ball)?.name}</span>
          <div className="grid grid-cols-8 gap-1">
            {BALL_ITEMS.map((b) => (
              <button key={b.id} type="button" onClick={() => set({ ball: b.id as BallStyle })} title={b.name} aria-pressed={s.ball === b.id}
                className={cn('flex aspect-square items-center justify-center rounded-[8px] p-0.5', s.ball === b.id ? 'bg-white/[0.16]' : 'hover:bg-white/[0.06]')} style={s.ball === b.id ? { boxShadow: 'inset 0 0 0 1.5px #FFE500' } : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- ball skin thumbnails */}
                <img src={ballImage(b.id as BallStyle)} alt="" loading="lazy" className="size-full" />
              </button>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}

/* ── the lab ─────────────────────────────────────────────────────────── */

export function ShowdownLab() {
  const q = useSearchParams();
  return q.get('view') === 'frames' ? <CardFramesGrid /> : q.get('view') === 'skins' ? <SkinSheet /> : <Lab />;
}

/**
 * The phone preview: the showdown in a 390 × 844 phone screen (iPhone 14/15), phone layout, scaled to fit the window.
 * Rendered in place, not in an iframe: the site's headers forbid framing, and the showdown sizes from its own box.
 */
function PhonePreview({ s, replay, reserve, you, opp }: { s: Setup; replay: number; reserve: number; you: Side; opp: Side }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - reserve - 32) / (PHONE.h + 24)));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [reserve]);
  return (
    <div className="flex justify-center py-4" style={{ height: `calc(100dvh - ${reserve}px)` }} data-phone-preview>
      <div className="origin-top rounded-[44px] border-[12px] border-black bg-black shadow-[0_0_0_2px_rgba(255,255,255,0.12)]" style={{ width: PHONE.w + 24, height: PHONE.h + 24, transform: `scale(${scale})` }}>
        <div className="overflow-hidden rounded-[32px]" style={{ width: PHONE.w, height: PHONE.h }}>
          <ShowdownV2
            key={replay}
            wrapperClassName="h-full"
            playerUsername={s.you.name}
            playerAvatar="avatar-1"
            opponentUsername={s.opp.name}
            opponentAvatar="avatar-2"
            matchType={s.match}
            onComplete={() => undefined}
            playerInfo={you.info}
            opponentInfo={opp.info}
            playerLoadout={you.loadout}
            opponentLoadout={opp.loadout}
            gameMode={s.mode}
            mobilePanel={s.mpanel}
            variant="vertical"
            design={s.mdesign}
          />
        </div>
      </div>
    </div>
  );
}

type Side = { info: ReturnType<typeof infoOf>; loadout: ReturnType<typeof loadoutOf> };

function Lab() {
  const q = useSearchParams();
  const [s, setS] = useState<Setup>(() => decode(new URLSearchParams(q.toString())));
  const [panel, setPanel] = useState(() => q.get('panel') !== '0');
  const [editing, setEditing] = useState<'you' | 'opp'>('you');
  const [device, setDevice] = useState<Device>(() => (q.get('device') === 'phone' ? 'phone' : 'screen'));
  const [replay, setReplay] = useState(0);
  const prefs = useUserPreferences();

  useEffect(() => writeUrl(s, panel, device), [s, panel, device]);
  const again = useCallback(() => setReplay((k) => k + 1), []);
  const setSide = (patch: Partial<SideSetup>) => setS((cur) => ({ ...cur, [editing]: { ...cur[editing], ...patch } }));
  const ranked = s.match === 'ranked';
  const game = gameOf(s.mode);
  const you = useMemo(() => ({ info: infoOf(s.you, 'you', ranked, game), loadout: loadoutOf(s.you, game) }), [s.you, ranked, game]);
  const opp = useMemo(() => ({ info: infoOf(s.opp, 'opp', ranked, game), loadout: loadoutOf(s.opp, game) }), [s.opp, ranked, game]);
  // "This screen": the wide design when the showdown is wide, the phone design when it is narrow (same rule as auto).
  const [stageRef, stage] = useBoxSize<HTMLDivElement>();
  const narrow = s.layout === 'vertical' || (s.layout === 'auto' && !!stage && layoutFor(stage.w, stage.h) === 'vertical');
  const screenDesign = narrow ? s.mdesign : s.design;

  return (
    <div className="relative min-h-dvh bg-surface-page font-poppins text-white">
      <div className={cn(panel && 'lg:pr-[360px]')}>
        {device === 'phone' ? (
          <PhonePreview s={s} replay={replay} reserve={panel ? 0 : 48} you={you} opp={opp} />
        ) : (
        <div ref={stageRef}>
        <ShowdownV2
          wrapperClassName={panel ? 'h-dvh' : 'h-[calc(100dvh-48px)]'}
          key={`${replay}-${s.layout}-${screenDesign}`}
          design={screenDesign}
          playerUsername={s.you.name}
          playerAvatar="avatar-1"
          opponentUsername={s.opp.name}
          opponentAvatar="avatar-2"
          matchType={s.match}
          onComplete={() => undefined}
          playerInfo={you.info}
          opponentInfo={opp.info}
          playerLoadout={you.loadout}
          opponentLoadout={opp.loadout}
          gameMode={s.mode}
          mobilePanel={s.mpanel}
          variant={s.layout}
        />
        </div>
        )}
      </div>

      {!panel && (
        // The lab's own strip under the screen, so its buttons never cover the showdown.
        <div className="flex h-12 items-center justify-end gap-2 border-t border-white/10 bg-surface-play-card px-3" data-lab-strip>
          <span className="mr-auto truncate text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">Showdown v2 lab</span>
          <DesignPick label="Desktop design" value={s.design} onChange={(design) => { setS((c) => ({ ...c, design })); again(); }} data="design" />
          <DesignPick label="Mobile design" value={s.mdesign} onChange={(mdesign) => { setS((c) => ({ ...c, mdesign })); again(); }} data="mdesign" />
          <div className="w-[190px]">
            <Seg value={device} options={['screen', 'phone'] as const} onChange={setDevice} labels={{ screen: 'This screen', phone: 'Phone' }} />
          </div>
          <button type="button" onClick={again} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.1] px-3 text-[11px] font-extrabold uppercase text-white" data-lab-replay-strip>
            <RotateCcw className="size-3.5" /> Replay
          </button>
          <button type="button" onClick={() => setPanel(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[11px] font-extrabold uppercase text-surface-page" data-lab-open>
            <SlidersHorizontal className="size-3.5" /> Edit
          </button>
        </div>
      )}

      {panel && (
        <aside className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[78dvh] flex-col rounded-t-[20px] border-t border-white/10 bg-surface-play-card lg:inset-x-auto lg:inset-y-0 lg:right-0 lg:max-h-none lg:w-[360px] lg:rounded-none lg:border-l lg:border-t-0" data-lab-panel>
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <h2 className="flex-1 text-[13px] font-extrabold uppercase tracking-[0.14em] text-brand-yellow">Showdown v2</h2>
            <button type="button" onClick={again} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-extrabold uppercase text-surface-page" data-lab-replay>
              <RotateCcw className="size-3.5" /> Replay intro
            </button>
            <button type="button" onClick={() => void navigator.clipboard?.writeText(window.location.href)} title="Copy link" className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-white/70 hover:text-white"><Link2 className="size-4" /></button>
            <button type="button" onClick={() => setPanel(false)} title="Hide panel" className="flex size-8 items-center justify-center rounded-full bg-white/[0.08] text-white/70 hover:text-white" data-lab-close><X className="size-4" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <Section title="Presets">
              <div className="grid grid-cols-2 gap-1.5">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" onClick={() => { setS((c) => ({ ...p.setup, design: c.design, mdesign: c.mdesign, mpanel: c.mpanel, layout: c.layout })); again(); }} className="min-h-9 rounded-[10px] bg-white/[0.07] px-2 py-1.5 text-[10.5px] font-extrabold uppercase leading-tight text-white/80 hover:bg-white/[0.12]" data-preset={p.id}>
                    {p.name}
                  </button>
                ))}
              </div>
            </Section>
            <Section title="Design">
              <div className="grid grid-cols-2 gap-2">
                <Sel title="Desktop design" value={s.design} onChange={(v) => { setS((c) => ({ ...c, design: v as Design })); again(); }}>{DESIGNS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Sel>
                <Sel title="Mobile design" value={s.mdesign} onChange={(v) => { setS((c) => ({ ...c, mdesign: v as Design })); again(); }}>{DESIGNS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Sel>
              </div>
              <Seg value={s.mpanel ?? 'strip'} options={['strip', 'corner'] as const} onChange={(mpanel) => setS((c) => ({ ...c, mpanel }))} labels={{ strip: 'Phone panel: bottom strip', corner: 'Phone panel: corner card' }} />
            </Section>
            <Section title="Preview on">
              <Seg value={device} options={['screen', 'phone'] as const} onChange={setDevice} labels={{ screen: 'This screen', phone: 'Phone 390 × 844' }} />
            </Section>
            <Section title="Match">
              <Sel title="Game mode" value={s.mode} onChange={(mode) => setS((c) => ({ ...c, mode }))}>{GAME_MODES.map((m) => <option key={m} value={m}>{m}</option>)}</Sel>
              <div className="grid grid-cols-2 gap-2">
                <Seg value={s.match} options={['ranked', 'friendly'] as const} onChange={(match) => setS((c) => ({ ...c, match }))} />
                <Seg value={prefs.pingIndicatorEnabled ? 'ping' : 'no ping'} options={['ping', 'no ping'] as const} onChange={(v) => setUserPreferences({ pingIndicatorEnabled: v === 'ping' })} />
              </div>
              <Seg value={s.layout} options={['auto', 'horizontal', 'vertical'] as const} onChange={(layout) => setS((c) => ({ ...c, layout }))} />
            </Section>
            <div className="sticky top-[-16px] z-10 -mx-4 border-y border-white/10 bg-surface-play-card px-4 py-2.5">
              <Seg value={editing} options={['you', 'opp'] as const} onChange={setEditing} labels={{ you: `You · ${s.you.name}`, opp: `Opponent · ${s.opp.name}` }} />
            </div>
            <div className="pt-3.5">
              <SidePanel key={editing} s={s[editing]} set={setSide} game={game} />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

/** A compact design picker for the lab strip. */
function DesignPick({ label, value, onChange, data }: { label: string; value: Design; onChange: (d: Design) => void; data: string }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/50">
      <span className="hidden xl:inline">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as Design)} aria-label={label} className="h-9 rounded-full bg-white/[0.1] px-3 text-[11px] font-extrabold uppercase text-white" data-lab-pick={data}>
        {DESIGNS.map((d) => <option key={d.id} value={d.id} className="text-black">{d.name}</option>)}
      </select>
    </label>
  );
}

/* ── frame skins sheet ───────────────────────────────────────────────── */

/** Every frame in the picker. */
const SKIN_FRAMES: { choice: string; tier: Tier; name: string }[] = [
  ...TIERS.map((t) => ({ choice: 'tier', tier: t, name: tierLabel(t) })),
  ...EARNED_FRAMES.map((f) => ({ choice: `earned:${f.id}`, tier: 'GOAT' as Tier, name: f.name })),
  ...COMPLETION_FRAME_OPTIONS.map((f) => ({ choice: `completion:${f.id}`, tier: 'GOAT' as Tier, name: f.name })),
  ...([1, 2, 3] as const).map((n) => ({ choice: `wl:${n}`, tier: 'GOAT' as Tier, name: `Weekend ${['1st', '2nd', '3rd'][n - 1]}` })),
  { choice: 'road', tier: 'GOAT', name: 'Season Pass' },
  ...STORE_FRAMES_SHOWN.map((id) => ({ choice: `store:${id}`, tier: 'GOAT' as Tier, name: STORE_FRAME_BY_ID[id].name })),
];

function SkinRow({ f, base }: { f: (typeof SKIN_FRAMES)[number]; base: SideSetup }) {
  const setup: SideSetup = { ...base, frame: f.choice, frameMode: 'equipped', tier: f.tier, ranks: '', rp: 2840 };
  const game = 'Kick Off';
  const side = useSide(infoOf(setup, 'you', true, game), loadoutOf(setup, game), 'you', true, 'Kick Off · Ranked');
  return (
    <div className="flex items-end gap-6 border-b border-white/[0.06] py-5" data-skin-row={f.choice + ':' + f.tier}>
      <div className="flex w-[110px] shrink-0 flex-col items-center gap-2">
        <span className="relative block aspect-[200/320] w-[84px]">{completionId(f.choice) ? completionFrame(completionId(f.choice)!, { date: '14 FEB 2027' }) : <FlairFrame frame={frameRef(f.choice, f.tier, setup.name)} size="card" />}</span>
        <span className="w-full text-center text-[11px] font-bold uppercase text-white/70">{f.name}</span>
      </div>
      <div className="shrink-0"><FramePanel s={side} w={600} size="lg" orient="wide" pingLabel="ms" end={false} delay={0} reduce /></div>
      <div className="shrink-0"><FramePanel s={side} w={370} size="sm" orient="strip" pingLabel="ms" end={false} delay={0} reduce /></div>
    </div>
  );
}

/** Dev check (`/dev/showdown?v=2&view=skins`): every frame as the desktop panel and the phone strip, beside its picker thumbnail. */
function SkinSheet() {
  const base = PRESETS.find((p) => p.id === 'full')!.setup.you;
  return (
    <UnitCtx.Provider value={1}>
      <div className="min-h-dvh bg-surface-page px-8 py-6 font-poppins text-white" data-skin-sheet>
        {SKIN_FRAMES.map((f) => <SkinRow key={f.choice + f.tier} f={f} base={base} />)}
      </div>
    </UnitCtx.Provider>
  );
}
