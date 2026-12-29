import { useMemo } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { countryLabel } from "@/features/leaderboard/boards";
import type { MessageKey } from "@/lib/i18n/messages";
import type { PackLook } from "./packLook";
import type { FanKitOwner } from "./realMoney";

/**
 * How a player's Fan Kit is dressed: their club's colours and joke crest and their country's flag. Which shirts it holds
 * is the server's (backend store/fan-kit.ts); a club or country it adds without a look here gets the plain purple one.
 */

/** By canonical club id (as the leaderboard's): the name on the card, [bright, dark], and the crest where one is drawn. */
const CLUBS: Record<string, readonly [string, string, string, string?]> = {
  "fc-barcelona": ["FC Barcelona", "#D0104C", "#16367A", "barcelona"],
  "real-madrid-cf": ["Real Madrid", "#C9A227", "#3D1F6E", "real"],
  "manchester-united": ["Manchester United", "#DA291C", "#1A1A1A", "man_united"],
  arsenal: ["Arsenal", "#DB0007", "#0B2A5B", "arsenal"],
  liverpool: ["Liverpool", "#C8102E", "#00655E", "liverpool"],
  chelsea: ["Chelsea", "#1F63D6", "#0A2A66", "chelsea"],
  "boca-juniors": ["Boca Juniors", "#F4B400", "#0B3A8C", "boca"],
  "manchester-city": ["Manchester City", "#6CABDD", "#1C2C5B", "man_city"],
  "river-plate": ["River Plate", "#D71920", "#1A1A1A", "river"],
  galatasaray: ["Galatasaray", "#FDB912", "#A90432", "galatasaray"],
  "fc-bayern-munich": ["Bayern Munich", "#DC052D", "#0B3F86", "bayern"],
  "ac-milan": ["AC Milan", "#D71920", "#141414", "milan"],
  fenerbahce: ["Fenerbahçe", "#F5C500", "#13235B", "fenerbahce"],
  "paris-saint-germain": ["Paris Saint-Germain", "#D71920", "#0B1F4F", "psg"],
  "tottenham-hotspur": ["Tottenham", "#5B76C9", "#132257", "tottenham"],
  flamengo: ["Flamengo", "#C8102E", "#141414", "flamengo"],
  besiktas: ["Beşiktaş", "#8A93A0", "#141414", "besiktas"],
  "aston-villa": ["Aston Villa", "#8FC3E8", "#7A1E3C", "aston_villa"],
  corinthians: ["Corinthians", "#8A93A0", "#141414", "corinthians"],
  "atletico-de-madrid": ["Atlético Madrid", "#CB3524", "#272E61", "atletico"],
  juventus: ["Juventus", "#C9A227", "#141414", "juventus"],
  "inter-milan": ["Inter Milan", "#0A78C2", "#141414", "inter"],
  "real-betis": ["Real Betis", "#00A65A", "#0B4A2B", "betis"],
  "as-roma": ["AS Roma", "#F0BC42", "#8E1F2F", "roma"],
  "athletic-club": ["Athletic Club", "#EE2523", "#141414", "athletic"],
  "ssc-napoli": ["SSC Napoli", "#12A0D7", "#0B3D66", "napoli"],
  "borussia-dortmund": ["Borussia Dortmund", "#FFDC00", "#141414"],
  "sl-benfica": ["Benfica", "#E0202B", "#6B0F16"],
  "fc-porto": ["FC Porto", "#1A5FD0", "#0B2A66"],
  "newcastle-united": ["Newcastle", "#8A93A0", "#141414"],
  "sporting-cp": ["Sporting CP", "#149A4F", "#0B3A20"],
  "fc-dinamo-tbilisi": ["Dinamo Tbilisi", "#3A62BD", "#10245A"],
  "afc-ajax": ["Ajax", "#E0202B", "#6B0F16"],
  celtic: ["Celtic", "#1E9E5A", "#0B4A2B"],
  "olympique-de-marseille": ["Marseille", "#5BB4E5", "#0B3D66"],
};

/** A kit with no club in it is in its country's: [bright, dark]. */
const COUNTRIES: Record<string, readonly [string, string]> = {
  GE: ["#DA291C", "#6B0F16"], AR: ["#74ACDF", "#1F3F78"], BR: ["#FFDC02", "#00693A"], ES: ["#FFC400", "#A30B1A"], TR: ["#E30A17", "#6B0F16"], US: ["#C8102E", "#0A2463"],
  GB: ["#C8102E", "#0A2463"], IN: ["#FF9933", "#1F4FA8"], CO: ["#FCD116", "#003893"], MX: ["#CE1126", "#005238"], CL: ["#D52B1E", "#0039A6"], GR: ["#2F7FD0", "#0B3A70"],
  PE: ["#D91023", "#6B0F16"], DE: ["#FFCE00", "#141414"], PT: ["#D5202F", "#0B5A2B"], IT: ["#2F7FD0", "#0B2A66"], FR: ["#D8202F", "#1B2F78"], NL: ["#F26522", "#1B2F78"],
  UY: ["#74B4EA", "#141414"], MA: ["#C1272D", "#0B4A2B"], HR: ["#D71920", "#1F3FA0"], JP: ["#D5202F", "#0F2F8C"], NG: ["#0F9A4E", "#0B3A20"],
};
const PLAIN = ["#BA02E8", "#3B0764"] as const;

/** Home nations are not ISO countries: the browser has no names for them. */
const HOME_NATIONS: Record<string, MessageKey> = {
  "GB-ENG": "store.rm.fan.england", "GB-SCT": "store.rm.fan.scotland", "GB-WLS": "store.rm.fan.wales", "GB-NIR": "store.rm.fan.northernIreland",
};
export function placeName(code: string, t: (key: MessageKey) => string, locale: string): string {
  const home = HOME_NATIONS[code];
  return home ? t(home) : countryLabel(code, locale);
}

const own = <T,>(record: Record<string, T>, key: string | null): T | undefined => (key !== null && Object.hasOwn(record, key) ? record[key] : undefined);

/** A club's id as a name, for one the server knows and this web doesn't. */
const spelled = (id: string) => id.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

export const fanClubName = (id: string): string => own(CLUBS, id)?.[0] ?? spelled(id);

/** Darkens a colour towards black: the card's floor must carry white text. */
function darker(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `#${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, "0")).join("")}`;
}

export function fanKitLook(kit: FanKitOwner | null | undefined, t: (key: MessageKey) => string, locale: string): PackLook {
  const club = own(CLUBS, kit?.club ?? null);
  const [main, deep] = club ? [club[1], club[2]] : kit?.club ? PLAIN : own(COUNTRIES, kit?.country ?? null) ?? PLAIN;
  const sides = [kit?.club && fanClubName(kit.club), kit?.country && placeName(kit.country, t, locale)].filter(Boolean);
  return {
    main, deep, floor: darker(deep, 0.55), band: main, edge: "#FFFFFF",
    // Signed out there is no kit yet, only what it will be made of.
    subtitle: !kit ? t("store.rm.fan.yours") : sides.length > 0 ? sides.join(" × ") : t("store.rm.fan.classics"),
    crest: club?.[3] ? `/assets/store/crests/${club[3]}.webp` : null,
    flag: kit?.country ?? null,
  };
}

/** The look of a Fan Kit (`owner`: none for a guest), or null for another bundle. */
export function useFanKitLook(isFanKit: boolean, owner: FanKitOwner | null | undefined): PackLook | null {
  const { t, locale } = useLocale();
  const known = Boolean(owner);
  const club = owner?.club ?? null;
  const country = owner?.country ?? null;
  return useMemo(() => (isFanKit ? fanKitLook(known ? { club, country } : null, t, locale) : null), [isFanKit, known, club, country, t, locale]);
}
