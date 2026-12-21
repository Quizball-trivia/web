import type { CollectionEntry } from "@/features/profile/season3/collection/api";
import type { Progress } from "@/features/profile/season3/collection/progress";

/**
 * A fuller Season 3 earn-only catalogue for the layout prototype (the planned items of COLLECTIBLES-EARN-SYSTEM §2),
 * drawn with existing item art. Names are the doc's working names; art ids are stand-ins where the item isn't built.
 * Used signed out or with `?data=fixture`. No quiz content.
 */

type Path = NonNullable<CollectionEntry["path"]>;
type Rarity = NonNullable<CollectionEntry["rarity"]>;

const road = (level: number): Path => ({ source: "road", level, season: 3, target: level });
const wins = (n: number): Path => ({ source: "ranked_wins", wins: n, season: 3, target: n });
const badge = (b: string, grade: number, target: number | null): Path => ({ source: "badge", badge: b, grade, target });
const tier = (t: string): Path => ({ source: "season_tier", tier: t, target: null });
const event = (e: string, place: number): Path => ({ source: "event", event: e, place, target: null });

let n = 0;
function item(slot: CollectionEntry["slot"], itemId: string, name: string, rarity: Rarity, owned: boolean, path: Path, owners = 0): CollectionEntry {
  n += 1;
  return {
    key: `fx:${n}:${itemId}`,
    kind: "item",
    slot,
    itemId,
    name: { en: name },
    rarity,
    earnedOnly: true,
    acquire: "earn",
    owned,
    path,
    ownedShare: owners > 0 ? { owners, pct: Math.max(1, Math.round(owners / 2)), below: false } : null,
    serial: owned && (rarity === "iconic" || rarity === "legendary") ? { no: 3 + (n % 9), of: null, season: 3 } : null,
    price: null,
    viewerOwns: owned,
  };
}

function title(id: string, seal: "bronze" | "silver" | "gold" | "animated", owned: boolean, path: Path | null): CollectionEntry {
  n += 1;
  return { key: `fx:${n}:t:${id}`, kind: "title", slot: "title", owned, rarity: null, earnedOnly: true, title: { id, seal, params: {} }, path };
}

function medal(b: string, family: string, grade: number, owned: boolean): CollectionEntry {
  n += 1;
  return { key: `fx:${n}:b:${b}`, kind: "badge", slot: "badge", owned, rarity: null, earnedOnly: true, badge: { ref: owned ? `fx:${b}` : "", badge: b, family, grade, params: {} } };
}

export const FIXTURE_ENTRIES: CollectionEntry[] = [
  // (a) Season Road
  item("ball", "quizball", "Floodlight Ball", "common", true, road(2), 2400),
  item("tifo", "flag-wave", "Rising Star", "common", true, road(4), 1200),
  item("card_animation", "rainbow-header", "Rainbow Header", "common", true, road(8), 640),
  item("celebration", "samba", "Floodlight Slide", "rare", false, road(10), 310),
  item("ball", "flame02", "Comet Ball", "epic", false, road(15), 92),
  item("card_animation", "golden-juggle", "Golden Juggle", "epic", false, road(20), 28),
  item("celebration", "sky", "Sky Scissor", "legendary", false, road(30), 9),
  item("tifo", "torch-wave", "Floodlights On", "legendary", false, road(35), 6),
  item("ball", "season3-road", "Season Pass Ball · S3", "legendary", false, road(40), 4),
  item("stadium", "road", "Season 3 Stadium", "legendary", false, road(45), 2),
  item("celebration", "archer", "Finisher's Lift", "iconic", false, road(50)),
  // (b) Game signatures
  item("ball", "goldfinal06", "Matchwinner Ball", "legendary", false, wins(60), 14),
  item("celebration", "ear", "Winning Bid", "legendary", false, badge("signature", 1, 30), 11),
  item("tifo", "hoops", "Three in a Row", "legendary", false, badge("signature", 1, 25), 7),
  item("kit", "boots_neon", "Sweeper Boots", "legendary", true, badge("signature", 1, 30), 19),
  item("tifo", "scarf-wall", "Team Sheet", "legendary", false, badge("signature", 1, 30), 5),
  item("jersey", "jersey_yellow", "Number Ten Shirt", "legendary", false, badge("signature", 1, 5), 8),
  item("card_animation", "keepy-ups", "Chain Pass", "legendary", false, badge("signature", 1, 30), 3),
  item("card_animation", "laces-stall", "Pinpoint Stall", "legendary", false, badge("signature", 1, 25), 4),
  item("celebration", "robot", "VAR Check", "legendary", false, badge("signature", 1, 10), 2),
  item("celebration", "cornerflag", "Corner Flag", "legendary", true, wins(100), 3),
  // (c) Mastery
  item("jersey", "jersey_green", "Training Top", "rare", true, badge("mastery", 1, 5), 1350),
  item("stadium", "floodlit", "Floodlit Classic Stadium", "legendary", false, badge("mastery", 2, 20), 126),
  item("kit", "shorts_claret", "Utility Shorts", "legendary", false, badge("utility_player", 1, 5), 97),
  // (d) GOAT: season rank results
  item("frame", "frame_season_youth_prospect", "Youth Prospect season frame", "rare", true, tier("youth_prospect"), 2100),
  item("frame", "frame_season_reserve", "Reserve season frame", "rare", true, tier("reserve"), 1700),
  item("frame", "frame_season_bench", "Bench season frame", "rare", true, tier("bench"), 1200),
  item("frame", "frame_season_rotation", "Rotation season frame", "epic", false, tier("rotation"), 700),
  item("frame", "frame_season_starting11", "Starting 11 season frame", "epic", false, tier("starting11"), 420),
  item("frame", "frame_season_key_player", "Key Player season frame", "epic", false, tier("key_player"), 210),
  item("frame", "frame_season_captain", "Captain season frame", "epic", false, tier("captain"), 90),
  item("frame", "frame_season_world_class", "World-Class season frame", "legendary", false, tier("world_class"), 30),
  item("frame", "frame_season_legend", "Legend season frame", "legendary", false, tier("legend"), 9),
  item("frame", "frame_season_goat", "GOAT season frame", "legendary", false, tier("goat"), 2),
  item("tifo", "lookout", "Spotlights · S3", "epic", false, tier("captain"), 180),
  item("jersey", "jersey_blue", "Captain's Shirt · S3", "legendary", false, tier("captain"), 40),
  item("celebration", "cradle", "Medal Bite", "legendary", false, event("season_board", 10), 12),
  item("ball", "goldwaves22", "Champion's Ball · S3", "iconic", false, event("season_board", 1)),
  // (e) Top Fan
  item("stadium", "rio", "Rio Ring Stadium", "iconic", true, badge("top_fan", 1, 1), 2),
  item("tifo", "scarf-twirl", "Top Fan Scarves", "legendary", false, badge("top_fan", 2, 3), 6),
  // (f) Streaks and hours
  item("kit", "socks_matchday", "Matchday Socks", "epic", true, badge("on_fire", 1, 7), 520),
  item("kit", "boots_golden_night_22", "On Fire Boots", "legendary", false, badge("on_fire", 2, 30), 41),
  item("kit", "socks_ever_present_s3", "Ever Present Socks · S3", "iconic", false, badge("ever_present", 1, 31)),
  // (g) Feats, collections, events
  item("ball", "explorer", "Explorer Ball", "rare", true, badge("all_rounder", 1, 5), 900),
  item("ball", "perfect", "Perfect Ball", "legendary", false, badge("perfect_match", 3, 25), 21),
  item("card_animation", "trophy-polish", "Trophy Polish", "epic", true, badge("cabinet", 1, 11), 330),
  item("frame", "frame_wl_champion", "Champion frame", "legendary", false, event("weekend_league", 1), 6),
  item("frame", "frame_wl_runnerup", "Runner-up frame", "legendary", false, event("weekend_league", 2), 7),
  item("frame", "frame_wl_podium", "Podium frame", "legendary", false, event("weekend_league", 3), 11),
  item("jersey", "jersey_violet", "Retro Playmaker Home", "legendary", false, event("weekend_league", 1), 6),
  // Titles and badges
  title("never_over", "silver", true, null),
  title("first_xi", "bronze", false, badge("cabinet", 1, 11)),
  title("on_fire", "gold", false, badge("on_fire", 2, 30)),
  title("regular", "silver", false, badge("mastery", 2, 20)),
  title("veteran", "gold", false, badge("mastery", 3, 50)),
  title("perfectionist", "silver", false, badge("perfect_match", 2, 5)),
  title("all_rounder", "silver", false, badge("all_rounder", 2, 10)),
  title("board_no_1", "gold", false, event("season_board", 1)),
  title("hall_of_famer", "animated", false, badge("cabinet", 4, 100)),
  medal("comeback", "feats", 2, true),
  medal("top_fan", "topfan", 1, true),
  medal("clean_sheet", "classics", 0, true),
  medal("debut_match", "classics", 0, true),
  medal("on_fire", "streak", 0, false),
  medal("cabinet", "collect", 0, false),
  medal("all_rounder", "breadth", 0, false),
  medal("perfect_match", "feats", 0, false),
];

const P: Record<string, Progress> = {
  "samba": { value: 6, target: 10 },
  "flame02": { value: 6, target: 15 },
  "golden-juggle": { value: 6, target: 20 },
  "sky": { value: 6, target: 30 },
  "torch-wave": { value: 6, target: 35 },
  "season3-road": { value: 6, target: 40 },
  "road": { value: 6, target: 45 },
  "archer": { value: 6, target: 50 },
  "goldfinal06": { value: 37, target: 60 },
  "ear": { value: 22, target: 30 },
  "hoops": { value: 4, target: 25 },
  "scarf-wall": { value: 11, target: 30 },
  "jersey_yellow": { value: 1, target: 5 },
  "keepy-ups": { value: 18, target: 30 },
  "laces-stall": { value: 2, target: 25 },
  "robot": { value: 3, target: 10 },
  "floodlit": { value: 13, target: 20 },
  "shorts_claret": { value: 3, target: 5 },
  "boots_golden_night_22": { value: 9, target: 30 },
  "socks_ever_present_s3": { value: 2, target: 31 },
  "perfect": { value: 4, target: 25 },
  "scarf-twirl": { value: 1, target: 3 },
};
const TITLE_P: Record<string, Progress> = {
  first_xi: { value: 8, target: 11 },
  on_fire: { value: 9, target: 30 },
  regular: { value: 13, target: 20 },
  veteran: { value: 13, target: 50 },
  perfectionist: { value: 1, target: 5 },
  all_rounder: { value: 6, target: 10 },
  hall_of_famer: { value: 8, target: 100 },
};

export function fixtureProgress(e: CollectionEntry): Progress | null {
  if (e.owned) return null;
  if (e.kind === "title") return TITLE_P[e.title?.id ?? ""] ?? null;
  return P[e.itemId ?? ""] ?? null;
}

/** The fixture player's Season Road level. */
export const FIXTURE_ROAD_LEVEL = 6;
