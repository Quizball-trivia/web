#!/usr/bin/env node
/**
 * Writes src/features/store/search/itemConcepts.ts: the store search's tags for every item the Season 3 store sells, and
 * all kit (club, country, city, player, colour, year, tournament, style), plus each team's shorts/socks colours. Tags
 * are search-only; the store shows neutral names.
 *
 *   node scripts/store-search/item-concepts.mjs [--db postgresql://…] [--check]
 *
 * Items come from the code catalogues (what the store renders). With --db, the store_products table is checked too:
 * every active product that maps to a store item must be in the catalogue. --check fails instead of writing when the
 * file is out of date. Colours, years and retro/neon/final are derived from names and kit colours; clubs, countries and
 * players are the hand-checked table below. An item the table doesn't know gets derived tags only (and is listed).
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = resolve(root, "src/features/store/search/itemConcepts.ts");
const jiti = createJiti(import.meta.url, { alias: { "@": resolve(root, "src") } });
const load = (p) => jiti.import(resolve(root, p));

const args = process.argv.slice(2);
const dbUrl = args.includes("--db") ? args[args.indexOf("--db") + 1] : null;
const checkOnly = args.includes("--check");

const parts = await load("src/lib/avatars/parts.ts");
const kit = await load("src/lib/avatars/kit.ts");
const frames = await load("src/features/flair/catalog.ts");
const stadiums = await load("src/features/stadiums/catalog.ts");
const locker = await load("src/features/play-redesign/cosmetics/locker.ts");
const cards = await load("src/features/card-animations/catalog.ts");
const { translatePartName } = await load("src/lib/avatars/partNames.ts");
const { translateDictionary } = await load("src/lib/i18n/client-messages.ts");
const { STORE_CONCEPTS } = await load("src/features/store/search/concepts.ts");
const { TEAM_KITS } = await load("src/lib/avatars/teamKits.ts");
/** What the store shows in English: some parts' internal names are the real club names. */
const shown = (p) => ({ key: p.id, name: translatePartName(p.name, (k) => translateDictionary(undefined, k)) });

/** Every store item: its search key (what its section filters by), English name and kit colours. */
const items = [
  ...parts.JERSEY_DESIGN_PARTS.filter((p) => !p.localOnly).map(shown),
  ...parts.HAIR_PARTS.filter((p) => !p.free && !p.localOnly).map(shown),
  ...parts.EXTRA_PARTS.map(shown),
  ...parts.GLASSES_PARTS.filter((p) => !p.localOnly).map(shown),
  ...parts.FACIAL_HAIR_PARTS.filter((p) => !p.localOnly).map(shown),
  // All kit, free pieces too: what's on sale changes with the catalogue, and the free white shorts are Real Madrid's.
  ...kit.KIT_PARTS.filter((p) => !p.id.endsWith("_team")).map((p) => ({ ...shown(p), kit: p.kit })),
  ...frames.STORE_FRAMES.filter((f) => f.group !== "club").map((f) => ({ key: f.id, name: f.name, slug: f.slug })),
  // Sold stadiums only: the earn-only ones are Earn cards, found by their name.
  ...stadiums.STADIUMS.filter((s) => s.price !== null).map((s) => ({ key: `stadium:${s.id}`, name: s.name })),
  ...locker.CELEBRATION_ITEMS.map((i) => ({ key: `celebration:${i.id}`, name: i.name })),
  ...locker.TIFO_ITEMS.map((i) => ({ key: `tifo:${i.id}`, name: i.name })),
  ...locker.BALL_ITEMS.map((i) => ({ key: `ball:${i.id}`, name: i.name })),
  ...locker.BUNDLES.map((b) => ({ key: `bundle:${b.id}`, name: b.name })),
  ...cards.CARD_ANIMATIONS.map((d) => ({ key: d.id, name: d.id })),
  { key: "bundle", name: "Ball Skills" },
];

/**
 * Hand-checked: what each item is (tags) and what it is linked to (`~`: a weaker match, e.g. a player's clubs on his
 * haircut, a host country on a World Cup ball). Clubs/countries from the item ids, tifo scenes and frame stories.
 */
const HAND = {
  // Jerseys: the club or national team the design is.
  jersey_real: "club:real-madrid city:madrid",
  jersey_atletico_madrid: "club:atletico city:madrid",
  jersey_barcelona: "club:barcelona",
  jersey_milan: "club:milan city:milan",
  jersey_inter: "club:inter city:milan",
  jersey_juve: "club:juventus city:turin",
  jersey_napoli: "club:napoli city:naples",
  jersey_roma: "club:roma city:rome",
  jersey_liverpool: "club:liverpool",
  jersey_man_united: "club:man-united city:manchester",
  jersey_man_city: "club:man-city city:manchester",
  jersey_arsenal: "club:arsenal city:london",
  jersey_chelsea: "club:chelsea city:london",
  jersey_tottenham: "club:tottenham city:london",
  jersey_newcastle: "club:newcastle",
  jersey_celtic: "club:celtic city:glasgow",
  jersey_bayern: "club:bayern city:munich",
  jersey_dortmund: "club:dortmund",
  jersey_psg_retro: "club:psg city:paris style:retro",
  jersey_marseille: "club:marseille",
  jersey_ajax: "club:ajax city:amsterdam",
  jersey_benfica: "club:benfica city:lisbon",
  jersey_porto: "club:porto",
  jersey_sporting: "club:sporting city:lisbon",
  jersey_galatasaray: "club:galatasaray city:istanbul",
  jersey_fenerbahce: "club:fenerbahce city:istanbul",
  jersey_boca_juniors: "club:boca city:buenos-aires",
  jersey_river_plate: "club:river city:buenos-aires",
  jersey_dinamo_tbilisi: "club:dinamo-tbilisi city:tbilisi ~country:GE",
  jersey_argentina_retro: "country:AR style:retro",
  jersey_brazil_retro: "country:BR style:retro",
  jersey_france_retro: "country:FR style:retro",
  jersey_germany_retro: "country:DE style:retro",
  jersey_netherlands_retro: "country:NL style:retro",
  jersey_georgia_retro: "country:GE style:retro",
  jersey_italy_home: "country:IT colour:navy",
  jersey_italy_away: "country:IT colour:blue",
  jersey_italy_third: "country:IT colour:blue",
  jersey_england_home: "country:GB-ENG colour:white",
  jersey_england_away: "country:GB-ENG colour:red",
  jersey_portugal: "country:PT",
  jersey_spain: "country:ES",
  jersey_croatia: "country:HR",
  jersey_japan: "country:JP",
  jersey_morocco: "country:MA",
  jersey_nigeria: "country:NG",
  jersey_mexico: "country:MX",
  jersey_uruguay: "country:UY",
  jersey_retro_keeper: "style:retro style:goalkeeper colour:teal colour:purple",
  jersey_neon_training: "style:neon style:training colour:green",
  jersey_street_football: "style:street colour:black colour:teal",
  jersey_gold_champion: "colour:gold",
  // The FC Ultimate Team club of Sandrex, the YouTuber, made for his fans (owner 12-01).
  // The Fan Kit's shirts, also sold alone.
  jersey_barcelona_retro: "club:barcelona style:retro",
  jersey_real_retro: "club:real-madrid city:madrid style:retro",
  jersey_man_united_retro: "club:man-united city:manchester style:retro",
  jersey_arsenal_current: "club:arsenal city:london",
  jersey_liverpool_retro: "club:liverpool style:retro",
  jersey_chelsea_retro: "club:chelsea city:london style:retro",
  jersey_boca_juniors_retro: "club:boca city:buenos-aires style:retro",
  jersey_man_city_retro: "club:man-city city:manchester style:retro",
  jersey_river_plate_retro: "club:river city:buenos-aires style:retro",
  jersey_galatasaray_retro: "club:galatasaray city:istanbul style:retro",
  jersey_bayern_retro: "club:bayern city:munich style:retro",
  jersey_milan_retro: "club:milan city:milan style:retro",
  jersey_fenerbahce_retro: "club:fenerbahce city:istanbul style:retro",
  jersey_psg: "club:psg city:paris",
  jersey_tottenham_retro: "club:tottenham city:london style:retro",
  jersey_flamengo: "club:flamengo city:rio",
  jersey_flamengo_retro: "club:flamengo city:rio style:retro",
  jersey_besiktas: "club:besiktas city:istanbul",
  jersey_besiktas_retro: "club:besiktas city:istanbul style:retro",
  jersey_aston_villa: "club:aston-villa city:birmingham",
  jersey_aston_villa_retro: "club:aston-villa city:birmingham style:retro",
  jersey_corinthians: "club:corinthians city:sao-paulo",
  jersey_corinthians_retro: "club:corinthians city:sao-paulo style:retro",
  jersey_atletico_madrid_retro: "club:atletico city:madrid style:retro",
  jersey_juventus_retro: "club:juventus city:turin style:retro",
  jersey_inter_retro: "club:inter city:milan style:retro",
  jersey_roma_retro: "club:roma city:rome style:retro",
  jersey_napoli_retro: "club:napoli city:naples style:retro",
  jersey_betis: "club:betis city:seville",
  jersey_athletic: "club:athletic city:bilbao",
  jersey_athletic_retro: "club:athletic city:bilbao style:retro",
  jersey_georgia: "country:GE",
  jersey_georgia_90s: "country:GE style:retro",
  jersey_argentina: "country:AR",
  jersey_brazil: "country:BR",
  jersey_spain_retro: "country:ES style:retro",
  jersey_turkey: "country:TR",
  jersey_turkey_retro: "country:TR style:retro",
  jersey_usa: "country:US",
  jersey_usa_retro: "country:US style:retro",
  jersey_england_retro: "country:GB-ENG style:retro",
  jersey_scotland: "country:GB-SCT",
  jersey_scotland_retro: "country:GB-SCT style:retro",
  jersey_wales: "country:GB-WLS",
  jersey_northern_ireland: "country:GB-NIR",
  jersey_india: "country:IN",
  jersey_colombia: "country:CO",
  jersey_colombia_retro: "country:CO style:retro",
  jersey_mexico_retro: "country:MX style:retro",
  jersey_chile: "country:CL",
  jersey_greece: "country:GR",
  jersey_greece_retro: "country:GR style:retro",
  jersey_peru: "country:PE",
  jersey_peru_retro: "country:PE style:retro",
  jersey_germany: "country:DE",
  jersey_portugal_retro: "country:PT style:retro",
  jersey_mimino: "creator:sandrex style:creator colour:black colour:yellow",

  // Hair named after a player: the player, and his best-known clubs and country as links.
  hair_ronaldinho: "player:ronaldinho ~country:BR ~club:barcelona ~club:milan ~club:psg",
  hair_neymar_mohawk: "player:neymar ~country:BR ~club:barcelona ~club:psg",
  hair_zidane: "player:zidane ~country:FR ~club:real-madrid ~club:juventus",
  hair_haaland: "player:haaland ~country:NO ~club:man-city ~club:dortmund",
  hair_beckham_mohawk: "player:beckham ~country:GB-ENG ~club:man-united ~club:real-madrid",
  hair_valderrama: "player:valderrama ~country:CO style:retro",
  hair_gullit: "player:gullit ~country:NL ~club:milan style:retro",
  hair_baggio: "player:baggio ~country:IT ~club:juventus style:retro",
  hair_hamsik: "player:hamsik ~country:SK ~club:napoli",
  hair_ramos: "player:ramos ~country:ES ~club:real-madrid",
  hair_ronaldo_brazil: "player:ronaldo-nazario country:BR ~club:real-madrid ~club:inter ~club:barcelona",
  hair_ronaldo_goat: "player:cristiano ~country:PT ~club:real-madrid ~club:man-united ~club:juventus",
  headwear_cech: "player:cech style:goalkeeper ~country:CZ ~club:chelsea",

  // Famous boots: the moment each name nods to (names never say the player or maker). From the boots research
  // (owner 12-01); White Magic '05 and Golden Samba are our guesses, so they only link.
  boots_third_star_70: "country:BR tournament:world-cup player:pele",
  boots_century_goal_86: "country:AR tournament:world-cup player:maradona",
  boots_phenomenon_98: "country:BR tournament:world-cup player:ronaldo-nazario",
  boots_champagne_02: "tournament:world-cup player:beckham ~country:GB-ENG",
  boots_unbeaten_red_04: "player:henry ~club:arsenal ~country:FR",
  boots_golden_farewell_06: "tournament:world-cup tournament:final player:zidane ~country:FR ~club:real-madrid",
  boots_madrid_debut_09: "club:real-madrid city:madrid player:cristiano",
  boots_teal_pride_18: "player:cristiano ~country:PT ~club:real-madrid",
  boots_mint_record_18: "player:salah ~club:liverpool ~country:EG",
  boots_golden_night_22: "tournament:world-cup tournament:final player:messi ~country:AR",
  boots_copper_hat_trick_22: "tournament:world-cup tournament:final player:mbappe ~country:FR ~club:psg",
  boots_coral_dream_22: "tournament:world-cup player:neymar ~country:BR",
  boots_treble_volt_23: "style:neon player:haaland ~club:man-city ~country:NO ~tournament:champions-league",
  boots_golden_year_24: "player:bellingham ~club:real-madrid ~country:GB-ENG",
  boots_teen_pink_24: "tournament:euro player:yamal ~country:ES ~club:barcelona",
  boots_kite_flyer_25: "player:vinicius ~club:real-madrid ~country:BR",
  boots_golden_samba: "style:samba ~country:BR",
  boots_white_magic_05: "~player:ronaldinho ~club:barcelona",

  // Home stadiums: the city, the country and the real ground they are drawn from (its everyday names; `~` the club).
  "stadium:madrid": "type:stadium city:madrid country:ES venue:bernabeu ~club:real-madrid",
  "stadium:barcelona": "type:stadium country:ES venue:camp-nou ~club:barcelona",
  "stadium:london": "type:stadium city:london country:GB-ENG venue:wembley tournament:final",
  "stadium:milan": "type:stadium city:milan country:IT venue:san-siro ~club:milan ~club:inter",
  "stadium:munich": "type:stadium city:munich country:DE venue:allianz ~club:bayern",
  "stadium:dortmund": "type:stadium country:DE venue:westfalen colour:yellow ~club:dortmund",
  "stadium:mexico": "type:stadium country:MX venue:azteca tournament:world-cup tournament:final",
  "stadium:buenosaires": "type:stadium city:buenos-aires country:AR venue:bombonera colour:blue colour:gold ~club:boca",
  "stadium:tbilisi": "type:stadium city:tbilisi country:GE venue:dinamo-arena ~club:dinamo-tbilisi",
  "stadium:istanbul": "type:stadium city:istanbul country:TR colour:red ~club:galatasaray ~club:fenerbahce",
  "stadium:lisbon": "type:stadium city:lisbon country:PT venue:luz colour:red ~club:benfica",
  "stadium:piraeus": "type:stadium country:GR venue:karaiskakis colour:red",
  "stadium:marseille": "type:stadium country:FR venue:velodrome ~club:marseille",
  "stadium:paris": "type:stadium city:paris country:FR venue:parc-des-princes ~club:psg",
  "stadium:desert": "type:stadium country:QA venue:lusail tournament:world-cup tournament:final colour:gold",
  "stadium:local": "type:stadium",

  // Frames: the country and the story's year, tournament and place.
  frame_georgia: "country:GE year:1981 tournament:cup-winners-cup tournament:final ~club:dinamo-tbilisi ~city:tbilisi",
  frame_turkey: "country:TR year:2002 tournament:world-cup ~country:KR",
  frame_greece: "country:GR year:2004 tournament:euro tournament:final ~city:lisbon",
  frame_brazil: "country:BR tournament:world-cup year:1958 year:1962 year:1970 year:1994 year:2002",
  frame_argentina: "country:AR tournament:world-cup year:1978 year:1986 year:2022",
  frame_mexico: "country:MX tournament:world-cup tournament:final year:1970 year:1986",
  frame_spain: "country:ES tournament:world-cup tournament:final year:2010",
  frame_england: "country:GB-ENG tournament:world-cup tournament:final year:1966 ~city:london",
  frame_france: "country:FR tournament:world-cup tournament:final year:1998 ~city:paris",
  frame_world: "tournament:world-cup tournament:final year:1930 style:retro ~country:UY ~country:AR",
  // Home Kit frames (12-01): the national team's shirt. Peru and Chile have no concept yet: their country names come
  // from the store search's frame entries (Intl).
  frame_kit_georgia: "country:GE tournament:euro year:2024",
  frame_kit_argentina: "country:AR tournament:world-cup year:1978 year:1986 year:2022 colour:sky-blue",
  frame_kit_brazil: "country:BR tournament:world-cup year:1954",
  frame_kit_spain: "country:ES tournament:euro tournament:world-cup",
  frame_kit_uruguay: "country:UY tournament:world-cup colour:sky-blue",
  frame_kit_italy: "country:IT tournament:world-cup",
  frame_kit_portugal: "country:PT tournament:euro year:2016",
  frame_kit_mexico: "country:MX",
  frame_kit_turkey: "country:TR tournament:world-cup year:2002",
  frame_kit_colombia: "country:CO",
  frame_kit_chile: "colour:red",
  frame_kit_peru: "colour:white colour:red",

  // Balls: World Cup balls by year (host country as a link), from the ball designs' labels.
  "ball:zigzag54": "tournament:world-cup ~country:CH",
  "ball:amber66": "tournament:world-cup colour:orange ~country:GB-ENG",
  "ball:white74": "tournament:world-cup ~country:DE",
  "ball:triads78": "tournament:world-cup ~country:AR",
  "ball:aztec86": "tournament:world-cup ~country:MX",
  "ball:lions90": "tournament:world-cup ~country:IT",
  "ball:tricolour98": "tournament:world-cup colour:blue colour:red ~country:FR",
  "ball:flame02": "tournament:world-cup colour:red colour:gold ~country:KR ~country:JP",
  "ball:propeller06": "tournament:world-cup ~country:DE",
  "ball:goldfinal06": "tournament:world-cup tournament:final ~country:DE",
  "ball:triangles10": "tournament:world-cup ~country:ZA",
  "ball:goldfinal10": "tournament:world-cup tournament:final ~country:ZA",
  "ball:ribbons14": "tournament:world-cup ~country:BR",
  "ball:goldribbons14": "tournament:world-cup tournament:final ~country:BR",
  "ball:pixels18": "tournament:world-cup ~country:RU",
  "ball:redpixels18": "tournament:world-cup ~country:RU",
  "ball:waves22": "tournament:world-cup ~country:QA",
  "ball:goldwaves22": "tournament:world-cup tournament:final ~country:QA",
  "ball:flow26": "tournament:world-cup ~country:US ~country:MX ~country:CA",
  "ball:goldflow26": "tournament:world-cup tournament:final ~country:US ~country:MX ~country:CA",
  "ball:starfinal": "tournament:champions-league tournament:final",
  "ball:leather": "style:retro year:1930",
  "ball:winter": "style:neon colour:yellow",
  "ball:orbits94": "tournament:world-cup ~country:US",
  "ball:silverstream00": "tournament:euro colour:silver ~country:NL",
  "ball:silversweep04": "tournament:euro colour:silver ~country:PT",
  "ball:dots08": "tournament:euro ~country:CH",
  "ball:brushstrokes12": "tournament:euro colour:red colour:blue",
  "ball:streaks16": "tournament:euro ~country:FR",
  "ball:lines20": "tournament:euro",
  "ball:wings24": "tournament:euro ~country:DE",
  "ball:redstars08": "tournament:champions-league tournament:final colour:red",
  "ball:silverstars11": "tournament:champions-league tournament:final colour:silver colour:navy",
  "ball:laceup30": "tournament:world-cup style:retro year:1930 ~country:UY",
  "ball:snoworange": "style:neon colour:orange",
  "bundle:worldClassics": "tournament:world-cup style:retro",
  "bundle:vintageClassics": "style:retro",

  // Celebrations and tifos: the player or the club's stand each one nods to.
  "celebration:siu": "~player:cristiano ~club:real-madrid ~country:PT",
  "celebration:samba": "style:samba ~country:BR",
  "celebration:zen": "~player:haaland ~club:man-city",
  "tifo:hoops": "club:celtic",
  "tifo:scarf-wall": "club:liverpool",
  "tifo:twelfth-man": "club:barcelona",
  "tifo:sinister-eyes": "club:brondby",
  "tifo:inferno": "club:galatasaray",
  "tifo:lookout": "club:dortmund",
  "tifo:devil-reveal": "club:milan",
  "tifo:roaring-lion": "club:copenhagen",
  "tifo:boxer-victory": "club:galatasaray",
  "tifo:cannon-goal": "club:copenhagen",
  "tifo:giant-scarf": "club:lens",
  "tifo:matrix-save": "club:milan style:goalkeeper",
  "tifo:power-hero": "club:psg",
  "tifo:lions-cup": "club:celtic tournament:champions-league tournament:final year:1967 ~city:lisbon",
};

/** English colour words in names. */
const NAME_COLOURS = [
  [/\bsky blue\b/i, "sky-blue"], [/\broyal blue\b/i, "blue"], [/\bnavy\b/i, "navy"], [/\bblue\b/i, "blue"],
  [/\bwhite\b/i, "white"], [/\bblack\b/i, "black"], [/\bred\b/i, "red"], [/\bclaret\b/i, "claret"], [/\bgreen\b/i, "green"],
  [/\byellow\b/i, "yellow"], [/\bgold(en)?\b/i, "gold"], [/\bamber\b/i, "orange"], [/\borange\b/i, "orange"], [/\bpink\b/i, "pink"],
  [/\bteal\b/i, "teal"], [/\bmint\b/i, "mint"], [/\bcopper\b/i, "copper"], [/\bcoral\b/i, "coral"], [/\bsilver\b/i, "silver"],
  [/\bchampagne\b/i, "gold"], [/\bneon\b/i, "green"],
];

/** The colour a kit hex reads as. */
function hexColour(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l > 0.88 && s < 0.5) return "white";
  if (l < 0.2) return l > 0.1 && s > 0.6 && b === max && b > r + 0.15 ? "navy" : "black";
  if (s < 0.15) return l > 0.65 ? "silver" : l < 0.3 ? "black" : "grey";
  let h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 12 || h >= 340) return l < 0.33 ? "claret" : l > 0.7 ? "pink" : "red";
  if (h < 40) return l > 0.62 ? "coral" : "orange";
  if (h < 52) return s < 0.75 || l < 0.5 ? "gold" : "yellow";
  if (h < 70) return "yellow";
  if (h < 160) return l > 0.6 && h > 140 ? "mint" : "green";
  if (h < 190) return l > 0.6 ? "mint" : "teal";
  if (h < 215) return l < 0.35 ? "blue" : "sky-blue";
  if (h < 250) return l < 0.3 ? "navy" : "blue";
  if (h < 290) return "purple";
  return "pink";
}

function derived(item) {
  const tags = [];
  for (const [re, colour] of NAME_COLOURS) if (re.test(item.name) && !(colour === "blue" && /sky blue/i.test(item.name))) tags.push(`colour:${colour}`);
  if (item.kit && item.kit.main !== "transparent" && !tags.some((t) => t.startsWith("colour:"))) tags.push(`colour:${hexColour(item.kit.main)}`);
  const yy = item.name.match(/'(\d\d)\b/)?.[1] ?? (/^(boots_|ball:|frame_)/.test(item.key) ? item.key.match(/(\d\d)$/)?.[1] : undefined);
  if (yy) {
    const year = Number(yy) >= 30 ? 1900 + Number(yy) : 2000 + Number(yy);
    tags.push(`year:${year}`);
    if (year < 1995) tags.push("style:retro");
  }
  const fourDigit = item.name.match(/\b(19[3-9]\d|20[0-2]\d)\b/)?.[1];
  if (fourDigit) tags.push(`year:${fourDigit}`);
  if (/retro|vintage|leather/i.test(item.name)) tags.push("style:retro");
  if (/\bfinal\b/i.test(item.name)) tags.push("tournament:final");
  if (/hi-vis|neon/i.test(item.name)) tags.push("style:neon");
  return tags;
}

const known = new Set(STORE_CONCEPTS.map((c) => c.id));
const coloursOf = new Map(STORE_CONCEPTS.map((c) => [c.id, c.colours ?? []]));
const isKnown = (id) => known.has(id) || /^year:\d{4}$/.test(id);

const unknown = [];
const lines = [];
const keys = new Set();
for (const item of items) {
  if (keys.has(item.key)) throw new Error(`duplicate store search key ${item.key}`);
  keys.add(item.key);
  const hand = (HAND[item.key] ?? "").split(" ").filter(Boolean);
  for (const tag of hand) if (!isKnown(tag.replace(/^~/, ""))) throw new Error(`${item.key}: unknown concept ${tag}`);
  const own = hand.filter((t) => !t.startsWith("~"));
  // A club or national team's shirt is in its colours.
  const teamColours = item.key.startsWith("jersey_") && !/_(away|third)$/.test(item.key) ? own.flatMap((t) => (coloursOf.get(t) ?? []).map((c) => `colour:${c}`)) : [];
  const tags = [...new Set([...own, ...derived(item), ...teamColours])];
  const links = [...new Set(hand.filter((t) => t.startsWith("~")))].filter((t) => !tags.includes(t.slice(1)));
  if (!HAND[item.key] && /^(jersey|boots)_/.test(item.key) && !tags.length) unknown.push(item.key);
  if (tags.length || links.length) lines.push(`  ${JSON.stringify(item.key)}: ${JSON.stringify([...tags, ...links].join(" "))},`);
}
// The shorts and socks each club or national team wears (its jersey's team kit), for the weak "goes with it" match.
const teamKit = [];
const teamsDone = new Set();
for (const [key, hand] of Object.entries(HAND)) {
  const kitOf = key.startsWith("jersey_") && keys.has(key) ? TEAM_KITS[key] : null;
  if (!kitOf) continue;
  for (const team of hand.split(" ").filter((t) => /^(club|country):/.test(t) && !teamsDone.has(t))) {
    teamsDone.add(team); // A team's first jersey in the table (its home one) sets its kit.
    teamKit.push(`  ${JSON.stringify(team)}: ${JSON.stringify(`shorts:${hexColour(kitOf.shorts.main)} socks:${hexColour(kitOf.socks.main)}`)},`);
  }
}
for (const key of Object.keys(HAND)) if (!keys.has(key)) throw new Error(`HAND lists ${key}, which the store doesn't sell`);

if (dbUrl) {
  const rows = execFileSync("psql", [dbUrl, "-Atc", "select slug, coalesce(metadata->>'avatarPartId',''), coalesce(metadata->>'slot','') from store_products where is_active"], { encoding: "utf8" })
    .trim().split("\n").filter(Boolean).map((r) => r.split("|"));
  const slugs = new Set([
    ...[...parts.ALL_AVATAR_PARTS, ...kit.KIT_PARTS].map((p) => p.productSlug).filter(Boolean),
    ...frames.STORE_FRAMES.map((f) => f.slug),
  ]);
  const missing = rows.filter(([slug, partId, slot]) => (partId || slot === "frame") && !slugs.has(slug) && !keys.has(partId));
  if (missing.length) {
    console.warn(`active products the code catalogue doesn't sell (not searchable): ${missing.map((r) => r[0]).join(", ")}`);
    if (checkOnly) process.exit(1);
  }
}

const body = `/**
 * Generated by scripts/store-search/item-concepts.mjs from the store catalogue: do not edit by hand (edit the script's
 * table and run it). The store search's tags per item key (\`concepts.ts\` ids; \`~\` = linked, a weaker match).
 * Search-only: never shown, so the store's names stay neutral.
 */
export const ITEM_CONCEPTS: Readonly<Record<string, string>> = {
${lines.join("\n")}
};

/** Each team's shorts and socks colours (from its jersey's team kit): "real madrid" relates to white shorts. */
export const TEAM_KIT_COLOURS: Readonly<Record<string, string>> = {
${teamKit.join("\n")}
};
`;

if (checkOnly) {
  const current = readFileSync(out, "utf8");
  if (current !== body) {
    console.error("itemConcepts.ts is out of date: run node scripts/store-search/item-concepts.mjs");
    process.exit(1);
  }
} else {
  writeFileSync(out, body);
}
console.log(`${items.length} items, ${lines.length} tagged${unknown.length ? `; no tags: ${unknown.join(", ")}` : ""}`);
