/**
 * What a player brings to Showdown v2 (their loadout) and the options the dev lab switches. Award data from the awards
 * catalog and the earned frames the awards views use; names and numbers are invented.
 */

import type { BallMetal } from '@/features/awards/art/GoldenBall';
import { TROPHIES, type TrophyId } from '@/features/awards/art/trophies';
import type { HeldTrophy } from '@/features/awards/card/HonourCard';
import { AWARDS, GOAT_GAMES, awardById, type AwardDef } from '@/features/awards/catalog';
import { frameOf, titleOf } from '@/features/awards/profile/data';
import type { ReactNode } from 'react';
import type { TagFamily } from '@/features/awards/art/completion';
import type { BadgeArt, Grade } from '@/features/flair/BadgeMedal';
import { badgeArtOf, badgeGradeOf } from '@/features/flair/display';
import type { FrameRef } from '@/features/flair/FlairFrame';
import type { SealMetal } from '@/features/flair/PlayerTitle';
import { STORE_FRAME_BY_ID, type StoreFrameId, type Tier } from '@/features/flair/catalog';
import { fill } from '@/features/flair/copy';
import { en } from '@/features/flair/copy/en';
import type { StadiumId } from '@/features/stadiums/art/scenes';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { FullBodyColors, FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';
import type { Stance, StanceId } from './stances';

/** One side's season look. Everything optional: an empty loadout is today's tier card, no extras. */
export interface ShowdownLoadout {
  /** The card's frame (FlairFrame's FrameRef); null: the tier's own card. */
  frame?: FrameRef | null;
  /** A custom frame drawn instead of the frame art (HonourCard `frameOverride`); layout still follows `frame`. */
  frameOverride?: ReactNode;
  /** The completion award whose cloth frame `frameOverride` is ('treble', 'perfect-season', …): its colours and tag. */
  frameId?: string;
  /** The override frame's art box (card units): its scene is drawn there, behind the frame (drawn with backdrop off). */
  sceneWindow?: { x: number; y: number; w: number; h: number; r?: number };
  /** Flag and crest inside the window's top corners, not on the frame (cloth frames with top-corner art). */
  marksInWindow?: boolean;
  /** Up to three pinned badges. */
  badges?: PinnedBadge[];
  /** Shown under the name. `woven`: Every Title's woven label ("Name on the Shirt"). */
  title?: { text: string; seal: SealMetal; woven?: boolean } | null;
  /** One special award for the chip (catalog id: 'golden-ball', 'cup-darts-501', 'goat-darts-501', 'treble', …). */
  special?: string | null;
  /** A trophy in the figure's hands (on the pitch and in the card). */
  hold?: HeldTrophy | null;
  /** Home stadium behind their half (2D drawn grounds). */
  stadium?: StadiumId | null;
  /** The ground under floodlights (default) or by day. */
  night?: boolean;
  /** Their ball skin, at their feet. */
  ball?: BallStyle | null;
  boots?: BallMetal | null;
  gloves?: boolean;
  armband?: boolean;
  /** The Grand Slam's golden kit. */
  kit?: boolean;
  /** Ever-present: the teal day band on the sleeve. */
  dayBand?: boolean;
  /** The held full-body stance (stances.ts); default Thumbs Up. */
  stance?: StanceId;
  /** Badges earned in all (three are pinned). */
  badgeCount?: number;
  /** Parked (off by default): the idle ball move the figure loops after the entrance. */
  move?: 'none' | 'keepy' | 'shuffle' | 'taps';
  /** Parked: a celebration id (zone-match's CELEBRATION_LIST), played once when VS lands. */
  celebration?: string | null;
  /*
   * Optional reward art (all unset: the showdown is unchanged). Drawn as given; the awards dev views supply it.
   */
  /** A ground drawn instead of `stadium`: its art in StadiumArt's 400 × 240 scene box (fills it). */
  stadiumScene?: ReactNode;
  /** Drawn over the scene in its own 400 × 240 box (fills it): a tifo on a stand. */
  tifo?: ReactNode;
  /** A kit: `jersey` worn under it, `overlay` over the upper body (upper-canvas units, 496 × 543), `lower` shorts/socks/boots colours. */
  kitArt?: { jersey?: string; overlay?: ReactNode; lower?: Partial<FullBodyColors> };
  /** A stance not in STANCES, and what it holds (over the figure, upper-canvas units): fades in once the stance settles. */
  stanceArt?: {
    stance: Stance;
    overlay?: ReactNode;
    /** One idle beat played once as the stance settles; it ends on the stance's own pose. */
    beat?: { length: number; pose: (t: number) => FullBodyPose };
  };
  /** The ball's own art, drawn instead of the ball skin's picture (fills the ball's square). */
  ballSkin?: ReactNode;
  /** Beside the name on the nameplate: a chip about the name's height. */
  goldenMark?: ReactNode;
  /** Docked beside the info panel. */
  featuredSticker?: ReactNode;
  /** Under the info panel (a drawer that slides out). */
  cardAnimation?: ReactNode;
  /** Worn on the sleeve (upper-canvas units, the art's raised arms). */
  armbandArt?: ReactNode;
  /** Boots in other colours (both feet). */
  bootArt?: Partial<FullBodyColors>;
  /** Drawn on the turf under the figure, behind it (full-body art units, 496 × 840): stud prints, a painted line. */
  groundArt?: ReactNode;
  /** The title's own art, drawn instead of the title chip (the title row still needs `title`). */
  titleArt?: ReactNode;
}

export interface PinnedBadge {
  art: BadgeArt;
  grade: Grade;
  name: string;
}

/** The chip's words for a special award: "Golden Ball S3", "Darts 501 Season Cup S3", "GOAT · Darts 501", "Grand Slam S3". */
export function specialLabel(a: AwardDef): string {
  if (a.when === 'era') return `${a.name} · S3–S6`;
  if (a.when === 'close' || !a.game) return `${a.name} S3`;
  return a.name;
}
/** Completion awards (during the season) draw as a stitched fabric tag; results as a metal plaque. */
export const isCompletion = (a: AwardDef) => a.when === 'season';
/** The woven tag family of a completion award ('season' for the Perfect Season capstone). */
export function tagFamily(a: AwardDef): TagFamily {
  return !a.family || a.family === 'capstone' ? 'season' : a.family;
}
export const specialAward = (id: string | null | undefined) => (id ? awardById(id) ?? null : null);

/* ── lab options ─────────────────────────────────────────────────────── */

/** Results frames (metal, FlairFrame art). The completion awards' frames are cloth: COMPLETION_FRAME_OPTIONS. */
export const EARNED_FRAMES: { id: string; name: string }[] = [
  { id: 'golden-ball', name: 'Golden Ball S3 · engraved' },
  { id: 'silver-ball', name: 'Silver Ball S3' },
  { id: 'bronze-ball', name: 'Bronze Ball S3' },
  { id: 'team-of-season', name: 'Team of the Season' },
  { id: 'breakthrough', name: 'Breakthrough' },
];

/** The completion frames (COMPLETION-AWARDS-DESIGN §2), drawn by art/completion through HonourCard's frameOverride. */
export const COMPLETION_FRAME_OPTIONS: { id: string; name: string }[] = [
  { id: 'collector', name: 'Album' },
  { id: 'treble', name: 'Sash' },
  { id: 'grand-slam', name: 'Ten' },
  { id: 'complete-cabinet', name: 'Cabinet' },
  { id: 'perfect-season', name: 'White card' },
  { id: 'road-complete', name: 'Finisher' },
];
/** Cloth frames with art in their top corners (the Ten frame's patches, the Album's photo corners): the flag and crest go inside the art box. */
export const MARKS_IN_WINDOW = new Set(['grand-slam', 'collector']);
export const completionId = (choice: string) => (choice.startsWith('completion:') ? choice.slice(11) : null);
export const STORE_FRAMES_SHOWN: StoreFrameId[] = ['frame_chalk', 'frame_kickabout', 'frame_argentina', 'frame_brazil', 'frame_mexico', 'frame_greece', 'frame_england', 'frame_kit_georgia', 'frame_kit_uruguay', 'frame_club_stripes'];

/** A frame choice ('tier', 'earned:<award id>', 'store:<frame id>', 'road') as the card's FrameRef. */
export function frameRef(choice: string, tier: Tier, nick: string): FrameRef {
  // Completion frames draw through frameOverride on the tier card's layout (COMPLETION_LAYOUT).
  if (completionId(choice)) return { kind: 'tier', tier };
  if (choice.startsWith('earned:')) {
    const f = frameOf(choice.slice(7));
    if (f?.kind === 'season' && choice === 'earned:golden-ball') return { ...f, stamp: { ...f.stamp, bottom: nick.toUpperCase() } };
    if (f) return f;
  }
  if (choice.startsWith('store:') && choice.slice(6) in STORE_FRAME_BY_ID) return { kind: 'store', id: choice.slice(6) as StoreFrameId };
  if (choice === 'road') return { kind: 'road', look: 'finisher', stamp: 'Season 3' };
  if (/^wl:[123]$/.test(choice)) {
    const place = Number(choice.slice(3)) as 1 | 2 | 3;
    return { kind: 'wl', place, stamp: { top: 'Weekend League · S3', bottom: ['Champion', 'Runner-up', 'Third'][place - 1]! } };
  }
  return { kind: 'tier', tier };
}

const TITLE_PARAMS = { game: 'Quiz Match', category: 'History', season: '3', board: 'Argentina' };
export interface TitleOption { id: string; text: string; seal: SealMetal; group: string; woven?: boolean }
export const TITLE_OPTIONS: TitleOption[] = [
  ...AWARDS.filter((a) => a.items.some((i) => i.kind === 'title')).map((a) =>
    a.id === 'every-title'
      ? { id: 'a:every-title', text: 'Name on the Shirt', seal: 'gold' as SealMetal, group: 'Season 3 awards', woven: true }
      : { id: `a:${a.id}`, ...titleOf(a.id)!, group: 'Season 3 awards' }),
  ...Object.entries(en.titles).map(([k, t]) => ({ id: `f:${k}`, text: fill(t, TITLE_PARAMS), seal: 'gold' as SealMetal, group: 'Titles' })),
];
/** A title choice: an option id, or `c:<text>` for any words (the lab's long-title check). */
export function titleById(id: string | null | undefined): TitleOption | null {
  if (!id) return null;
  if (id.startsWith('c:')) return { id, text: id.slice(2), seal: 'gold', group: 'Custom' };
  return TITLE_OPTIONS.find((t) => t.id === id) ?? null;
}

const BADGE_KEYS = [
  'debut_match', 'hat_trick_hero', 'lightning_counter', 'clean_sheet', 'winning_streak', 'multiplayer_master', 'trophy_collector',
  'wl', 'world_cup', 'season_board', 'perfect_match', 'comeback', 'specialist', 'professor', 'on_fire', 'ever_present', 'mastery',
  'all_rounder', 'title_contender', 'promoted', 'cabinet', 'utility_player',
] as const;
const BADGE_PARAMS = { game: 'Quiz Match', category: 'History', season: '3' };
export const BADGE_OPTIONS = BADGE_KEYS.map((key) => ({ key: key as string, name: fill((en.badges as Record<string, string>)[key] ?? key, BADGE_PARAMS) }));
/** A pinned badge from `<key>.<grade 1–3>`. */
export function badgeOf(pin: string): PinnedBadge | null {
  const [key, g] = pin.split('.');
  const art = key ? badgeArtOf(key) : null;
  const option = BADGE_OPTIONS.find((b) => b.key === key);
  if (!art || !option || !key) return null;
  return { art, grade: badgeGradeOf(key, Math.min(3, Math.max(1, Number(g) || 3))), name: option.name };
}

/** Awards worth a chip: every result (metal plaque), then the completion awards (fabric tag). */
export const SPECIAL_OPTIONS: AwardDef[] = [
  ...AWARDS.filter((a) => a.when !== 'season'),
  ...['perfect-season', 'grand-slam', 'treble', 'collector', 'all-extras', 'complete-cabinet', 'every-title', 'ever-present', 'full-locker', 'road-complete'].map((id) => awardById(id)!),
  ...AWARDS.filter((a) => a.game && a.when === 'season'),
];
export const GOAT_NAMES = GOAT_GAMES.map((g) => g.name);

export const TROPHY_OPTIONS = Object.entries(TROPHIES).map(([id, t]) => ({ id: id as TrophyId, name: t.name, metals: t.metals }));

/** Game-mode labels (one screen for every game). */
export const GAME_MODES = [
  'Quiz Match · Ranked', 'Quiz Match · Friendly', 'Darts 501', 'Tic Tac Toe', 'Tenable', 'Football Draft', 'Played for Both', 'Minesweeper',
  'What Minute?', 'Closest Wins', 'Name Chain', 'Auction', 'Football Grid',
];

