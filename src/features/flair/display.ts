/**
 * Server flair → what the screens draw: the frame (store, Weekend League or season, with its stamp words), the earned
 * title's text and seal, and each badge's art, grade and name, all in the viewer's language.
 */

import { countryLabel } from "@/features/leaderboard/boards";
import { loadFanClubs } from "@/hooks/useClub";
import { fanClubsNow, getClub, needsFanClubs } from "@/lib/clubs";
import { wlFramePlace } from "@/lib/avatars/frames";
import type { AvatarCustomization } from "@/types/game";
import type { BadgeSummary, ServerFrame, ServerTitle } from "./api";
import type { BadgeArt, Grade } from "./BadgeMedal";
import type { ClassicId, GlyphId } from "./art/BadgeIcons";
import { STORE_FRAME_IDS, TIERS, type StoreFrameId, type Tier } from "./catalog";
import { fill, type FlairCopy } from "./copy";
import type { FrameRef, StampText } from "./FlairFrame";

export type TitleSeal = ServerTitle["seal"];
export interface TitleView {
  text: string;
  seal: TitleSeal;
}

const CLASSICS: readonly string[] = ["debut_match", "hat_trick_hero", "lightning_counter", "clean_sheet", "winning_streak", "multiplayer_master", "trophy_collector"];

const GLYPH: Record<string, GlyphId> = {
  wl: "wl",
  world_cup: "worldcup",
  season_board: "board",
  perfect_match: "perfect",
  comeback: "comeback",
  specialist: "specialist",
  professor: "professor",
  on_fire: "onfire",
  ever_present: "everpresent",
  mastery: "mastery",
  all_rounder: "allrounder",
  title_contender: "contender",
  promoted: "promoted",
  cabinet: "cabinet",
  utility_player: "utility",
};

/** Single badges (no grades) wear the metal of the title they give. */
const SINGLE_METAL: Record<string, Grade> = { season_member: "gold", promoted: "bronze", title_contender: "silver", ever_present: "gold", utility_player: "gold", professor: "gold" };

export function badgeArtOf(badge: string): BadgeArt | null {
  if (CLASSICS.includes(badge)) return { classic: badge as ClassicId };
  // The season badge (season awards): drawn, not an image. Season 2 is the first season it is given for.
  if (badge === "season_member") return { season: 2 };
  const glyph = GLYPH[badge];
  return glyph ? { glyph } : null;
}

export function badgeGradeOf(badge: string, grade: number): Grade {
  if (CLASSICS.includes(badge)) return "single";
  if (SINGLE_METAL[badge]) return SINGLE_METAL[badge]!;
  return grade >= 3 ? "gold" : grade === 2 ? "silver" : "bronze";
}

/** A game key's name in the viewer's language (the key itself when unknown). */
export const gameName = (copy: FlairCopy, game: string) => (copy.games as Record<string, string>)[game] ?? game;

function boardName(kind: string | undefined, key: string | undefined, locale: string): string {
  if (!key) return "";
  if (kind === "country") return countryLabel(key, locale);
  // No component here to wait for the clubs without a crest: they are fetched for the next draw, and until then the id
  // is written out ("al-ahly" → "Al Ahly").
  if (needsFanClubs(key) && !fanClubsNow()) void loadFanClubs();
  return getClub(key)?.label ?? key.replace(/^wl-/, "").split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

/** Display params: category ids get their name, games their name, boards their country or club. */
export function displayParams(params: Record<string, string>, copy: FlairCopy, locale: string): Record<string, string> {
  const out: Record<string, string> = { ...params };
  // A category not named by the server (off the draft list) leaves its slot out rather than show an id.
  if (params.category) {
    const name = params[`category_${locale}`] ?? params.category_en;
    if (name) out.category = name;
    else delete out.category;
  }
  if (params.game) out.game = gameName(copy, params.game);
  if (params.key) out.board = boardName(params.board, params.key, locale);
  if (params.award) out.award = seasonAwardText(params, copy, locale);
  return out;
}

/** A season award's cup game (the award's scope) → the copy's game key. */
const CUP_GAME: Record<string, string> = {
  tic_tac_toe: "football_grid", football_draft: "draft", played_for_both: "shared_player", minesweeper: "buscaminas", what_minute: "minuto",
  darts_501: "darts501", closest_wins: "aproximado", clues: "pistas", connections: "conexiones", horserace: "football_race",
  daily_classics: "daily_challenges",
};

/** The title of a season award (a season_title grant's scope: season, award, game or country). */
export function seasonAwardText(params: Record<string, string>, copy: FlairCopy, locale: string): string {
  const template = (copy.seasonAwards as Record<string, string>)[params.award ?? ""];
  if (!template) return "";
  const scope = params.scope ?? "";
  return fill(template, {
    season: params.season ?? "",
    game: params.award === "cup" ? gameName(copy, CUP_GAME[scope] ?? scope) : "",
    country: params.award === "ambassador" ? countryLabel(scope, locale) : "",
  });
}

/** A " · {param}" part left unfilled is dropped ("Specialist · {category}" → "Specialist"). */
const dropUnfilled = (text: string) => text.replace(/\s*·\s*[^·{]*\{\w+\}[^·]*?(?=\s*·|$)/g, "").trim();

export function titleView(title: { id: string; seal: TitleSeal; params: Record<string, string> }, copy: FlairCopy, locale: string): TitleView {
  const template = (copy.titles as Record<string, string>)[title.id] ?? title.id;
  return { text: dropUnfilled(fill(template, displayParams(title.params, copy, locale))), seal: title.seal };
}

export function badgeName(badge: { badge: string; params: Record<string, string> }, copy: FlairCopy, locale: string): string {
  const template = (copy.badges as Record<string, string>)[badge.badge] ?? badge.badge;
  return dropUnfilled(fill(template, displayParams(badge.params, copy, locale)));
}

export interface BadgeView {
  ref: string;
  /** Null: a badge with no art yet, drawn as the generic medal. */
  art: BadgeArt | null;
  grade: Grade;
  name: string;
}

export function badgeView(summary: BadgeSummary, copy: FlairCopy, locale: string): BadgeView {
  const art = badgeArtOf(summary.badge) ?? null;
  return { ref: summary.ref, art, grade: badgeGradeOf(summary.badge, summary.grade), name: badgeName(summary, copy, locale) };
}

const isStoreFrameId = (id: string | null | undefined): id is StoreFrameId => !!id && (STORE_FRAME_IDS as readonly string[]).includes(id);

const SEASON_TIER: Record<string, Tier> = Object.fromEntries(
  TIERS.map((tier) => [tier.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""), tier]),
);

function wlStamp(place: 1 | 2 | 3, params: Record<string, string | number> | null, copy: FlairCopy, locale: string): StampText {
  const raw = params?.date ? String(params.date) : "";
  const date = raw ? new Date(`${raw}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" }) : "";
  return { top: date ? fill(copy.stamps.wl, { date }) : copy.badges.wl, bottom: copy.places[place] };
}

/** The Season Road's frames, whatever kind the server files them under (it sends "store"). */
const ROAD_FRAMES: Readonly<Record<string, "road" | "finisher">> = { frame_road: "road", frame_road_finisher: "finisher" };
const stampCase = (text: string, locale: string) => (locale === "ka" ? text : text.toLocaleUpperCase(locale));

function roadFrame(id: string | null | undefined, copy: FlairCopy, locale: string): FrameRef | null {
  const look = id ? ROAD_FRAMES[id] : undefined;
  if (!look) return null;
  return { kind: "road", look, stamp: stampCase(look === "finisher" ? copy.titles.road_finisher : copy.badges.season_road, locale) };
}

/** The server's frame (with its stamp) as a drawable frame. */
/** A season award's frame: frame_s<n>_member | regular | champion | tots (the server files them as "store"). */
export function awardFrameOf(id: string | null | undefined): FrameRef | null {
  const m = id ? /^frame_s(\d+)_(member|regular|champion|tots)$/.exec(id) : null;
  return m ? { kind: "award", season: Number(m[1]), look: m[2] as "member" | "regular" | "champion" | "tots" } : null;
}

export function frameRefOf(frame: ServerFrame, copy: FlairCopy, locale: string): FrameRef | null {
  const road = roadFrame(frame.item, copy, locale);
  if (road) return road;
  const award = awardFrameOf(frame.item);
  if (award) return award;
  if (frame.kind === "store") return isStoreFrameId(frame.item) ? { kind: "store", id: frame.item } : null;
  if (frame.kind === "wl") {
    const place = wlFramePlace(frame.item);
    return place ? { kind: "wl", place, stamp: wlStamp(place, frame.stamp?.params ?? null, copy, locale) } : null;
  }
  const tier = SEASON_TIER[frame.item.replace(/^frame_season_/, "")];
  if (!tier) return null;
  const p = frame.stamp?.params ?? {};
  const season = Number(p.season) || 0;
  return {
    kind: "season",
    tier,
    season,
    stamp: { top: dropUnfilled(fill(copy.stamps.season, { season: season || "", game: p.game ? gameName(copy, String(p.game)) : "" })), bottom: copy.tiers[tier] },
  };
}

/**
 * The frame a card shows. Where the surface carries flair (`flairFrame` not undefined) the server's answer is final:
 * its frame (owned, gated, stamped), or the tier's card when it has none (a frame no longer owned, items switched off,
 * a banned player). Without flair (friends list, own search card): a Weekend League frame in the avatar (as today),
 * else a store frame while the server says items are on, else the tier's card.
 */
export function resolveFrame(opts: {
  customization: AvatarCustomization | null | undefined;
  /** undefined: this surface has no flair; null: it has, and no frame. */
  flairFrame?: ServerFrame | null;
  tier: Tier;
  itemsEnabled: boolean;
  copy: FlairCopy;
  locale: string;
}): FrameRef {
  if (opts.flairFrame !== undefined) {
    return (opts.flairFrame && frameRefOf(opts.flairFrame, opts.copy, opts.locale)) || { kind: "tier", tier: opts.tier };
  }
  const id = opts.customization?.frame;
  const place = wlFramePlace(id);
  if (place) return { kind: "wl", place, stamp: wlStamp(place, null, opts.copy, opts.locale) };
  if (opts.itemsEnabled && isStoreFrameId(id)) return { kind: "store", id };
  const road = opts.itemsEnabled ? roadFrame(id, opts.copy, opts.locale) : null;
  const award = opts.itemsEnabled ? awardFrameOf(id) : null;
  return road ?? award ?? { kind: "tier", tier: opts.tier };
}

/** A tier name from the server's tier string ("Starting11", "World-Class"); Academy when unknown. */
export function tierOf(value: string | null | undefined): Tier {
  return (TIERS as readonly string[]).includes(value ?? "") ? (value as Tier) : "Academy";
}
