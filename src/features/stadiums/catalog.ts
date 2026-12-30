/**
 * Prototype stadium catalogue (the "home stadium" cosmetic slot). Names are "<city> <feature> Stadium" only: no club,
 * sponsor or stadium brand names on screen. Tiers, prices and the earn line follow the rarity doc.
 */

import type { ItemRarity } from "@/features/store/rarity";
import { STAR_NAMES } from "@/features/star-packs/names.generated";
import { STAR_PACKS } from "@/features/star-packs/packs.generated";
import type { StarItemId } from "@/features/star-packs/types";
import type { StadiumId } from "./art/scenes";

/** A drawn stadium, the Season Road's own (drawn in features/season-road), or a Star Pack's night (a photo of its 3D ground). */
export type HomeStadiumId = StadiumId | "road" | StarItemId;

export interface StadiumDef {
  id: HomeStadiumId;
  name: string;
  city: string;
  /** ISO country for the small flag. */
  country: string;
  story: string;
  rarity: ItemRarity;
  /** Coins; null when the ground can only be earned. */
  price: number | null;
  earn?: string;
  /** Not in the rarity doc's list: for the owner to keep or drop. */
  extra?: boolean;
  /** The season's one big drop. */
  showpiece?: boolean;  /** Earn-only grounds are never in the store's catalogue (whose rows carry the names): their names in the other languages. */
  names?: Partial<Record<string, string>>;
}


const P = { rare: 3000, epic: 5000, legendary: 8000, showpiece: 25000 } as const;

/** Tiers and prices follow docs/season3/ITEM-RARITY-AND-EARNING.md §4.2 (names: "Stadium", owner 12-01); `extra` ones are not in that list. */
export const STADIUMS: StadiumDef[] = [
  { id: "local", name: "Lower-League Stadium", city: "Anywhere", country: "", story: "One covered stand and four floodlights: where every career starts.", rarity: "rare", price: P.rare },
  { id: "tbilisi", name: "Tbilisi Mountain Stadium", city: "Tbilisi", country: "GE", story: "A huge two-tier bowl under the mountain, with the TV tower and the old walls on the ridge.", rarity: "epic", price: P.epic },
  { id: "istanbul", name: "Istanbul Cauldron Stadium", city: "Istanbul", country: "TR", story: "A steep, closed-in ground across the water from the domes: flares, noise and no room to breathe.", rarity: "epic", price: P.epic },
  { id: "piraeus", name: "Piraeus Harbour Stadium", city: "Piraeus", country: "GR", story: "A compact red ground by the port, with ferries passing behind the stand.", rarity: "epic", price: P.epic },
  { id: "buenosaires", name: "Buenos Aires Steep Stadium", city: "Buenos Aires", country: "AR", story: "Three steep sides and one flat wall of boxes. On big nights the stands really move.", rarity: "epic", price: P.epic },
  { id: "mexico", name: "Mexico City Volcano Stadium", city: "Mexico City", country: "MX", story: "A concrete giant at 2,200 m under two volcanoes. Two World Cup finals.", rarity: "epic", price: P.epic },
  { id: "lisbon", name: "Lisbon Arches Stadium", city: "Lisbon", country: "PT", story: "Four red arches hold a see-through roof over a red bowl.", rarity: "epic", price: P.epic },
  { id: "milan", name: "Milan Towers Stadium", city: "Milan", country: "IT", story: "Fans climb spiral towers, and red girders hold the roof over three tiers.", rarity: "epic", price: P.epic },
  { id: "paris", name: "Paris Ribs Stadium", city: "Paris", country: "FR", story: "Fifty concrete ribs crown a closed oval on the edge of the city.", rarity: "epic", price: P.epic },
  { id: "munich", name: "Munich Glow Stadium", city: "Munich", country: "DE", story: "Thousands of air cushions that light the night sky red.", rarity: "epic", price: P.epic, extra: true },
  { id: "dortmund", name: "Dortmund Pylons Stadium", city: "Dortmund", country: "DE", story: "Eight yellow pylons and the biggest standing terrace in Europe.", rarity: "epic", price: P.epic, extra: true },
  { id: "marseille", name: "Marseille Wave Stadium", city: "Marseille", country: "FR", story: "A white roof that rolls like the sea a few streets away.", rarity: "epic", price: P.epic, extra: true },
  { id: "madrid", name: "Madrid White Stadium", city: "Madrid", country: "ES", story: "A steel ribbon skin, a roof that closes, and a screen all the way round.", rarity: "legendary", price: P.legendary },
  { id: "barcelona", name: "Barcelona Grand Stadium", city: "Barcelona", country: "ES", story: "Europe's biggest bowl: three tiers in blue and garnet, open to the sky.", rarity: "legendary", price: P.legendary },
  // Owner 12-02: the collectible no one can buy, earned by becoming a month's Top Fan.
  { id: "rio", name: "Rio Ring Stadium", city: "Rio de Janeiro", country: "BR", story: "The ring by the sugarloaf hill, where two World Cup finals were played.", rarity: "iconic", price: null, earn: "Earn: be a Top Fan of a month", names: { de: "Ringstadion Rio", el: "Στάδιο του Δαχτυλιδιού του Ρίο", es: "Estadio Anillo de Río", id: "Stadion melingkar di Rio", ar: "ملعب ريو الدائري", it: "Stadio ad anello di Rio", fr: "Stade Anneau de Rio", ka: "რიოს რგოლის სტადიონი", pt: "Estádio Anel do Rio", ru: "Стадион-кольцо Рио", tr: "Rio Halka Stadı" } },
  { id: "london", name: "London Arch Stadium", city: "London", country: "GB", story: "One white arch you can see from all over the city.", rarity: "legendary", price: P.legendary },
  { id: "desert", name: "Desert Lantern Stadium", city: "Desert", country: "", story: "A golden lantern on the sand that hosted a World Cup final. This season's showpiece.", rarity: "legendary", price: P.showpiece, showpiece: true },
  { id: "floodlit", name: "Floodlit Classic Stadium", city: "Anywhere", country: "", story: "Red brick, a roof on every stand and four old pylons. Earned, never sold.", rarity: "legendary", price: null, earn: "Earn: Mastery Silver in 3 games", names: { de: "Klassisches Flutlichtstadion", el: "Κλασικό Στάδιο με Προβολείς", es: "Estadio Clásico con Focos", id: "Stadion klasik pada malam hari", ar: "الملعب الكلاسيكي ليلا", it: "Stadio classico in notturna", fr: "Stade Classique sous les Projecteurs", ka: "კლასიკური პროჟექტორების სტადიონი", pt: "Estádio Clássico de Refletores", ru: "Классический стадион под прожекторами", tr: "Klasik Projektör Stadı" } },
  { id: "road", name: "Season 3 Stadium", city: "Season Pass", country: "", story: "Our own navy-and-gold bowl, for those who reach level 45 of the Season Pass, or take Premium.", rarity: "legendary", price: null, earn: "Season Pass level 45, or Premium", names: { de: "Saison-3-Stadion", el: "Στάδιο Σεζόν 3", es: "Estadio Temporada 3", id: "Stadion musim 3", ar: "ملعب الموسم 3", it: "Stadio della stagione 3", fr: "Stade Saison 3", ka: "მე-3 სეზონის სტადიონი", pt: "Estádio Temporada 3", ru: "Стадион 3-го сезона", tr: "3. Sezon Stadı" } },
];

/** The Star Packs' nights: sold only inside their pack, so they are listed only for who has them. */
export const STAR_STADIUMS: StadiumDef[] = STAR_PACKS.map((pack) => ({
  id: `star_${pack.id}`, name: pack.name, names: STAR_NAMES[pack.id]?.pack, city: "", country: "", story: "", rarity: "legendary", price: null,
}));

export const STADIUM_BY_ID = Object.fromEntries([...STADIUMS, ...STAR_STADIUMS].map((s) => [s.id, s])) as Record<HomeStadiumId, StadiumDef>;
