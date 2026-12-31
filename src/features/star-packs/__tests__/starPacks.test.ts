import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { BALL_ITEMS, CELEBRATION_ITEMS } from "@/features/play-redesign/cosmetics/locker";
import { groundOf } from "@/features/stadium/ground/grounds";
import { STADIUM_BY_ID, STADIUMS } from "@/features/stadiums/catalog";
import { HOME_THEMES } from "@/features/stadiums/themes";
import { BALL_STYLES, ballImage } from "@/features/zone-match/zoneMatch.ballSkin";
import { fullBodyColors } from "@/features/zone-match/zoneMatch.fullBody";
import { CELEBRATION_LIST } from "@/features/zone-match/zoneMatch.celebrations";
import { customizationFromAvatarValue, decodeAvatarCustomization, encodeAvatarCustomization } from "@/lib/avatars";
import { kitColors } from "@/lib/avatars/kit";
import { FACIAL_HAIR_PARTS, getAvatarPart, HAIR_PARTS, JERSEY_PARTS, partOnSkin } from "@/lib/avatars/parts";
import { shirtName, STAR_PACKS, starItemId, starName, starPackOfSlug, starPicksFor, starSlug } from "../catalog";
import { starLook, wearStarLook } from "../look";
import { dealsOf, starToShow } from "../offers";
import { STAR_PARTS, starPackOfLook } from "../parts";

const LOCALES = ["en", "ka", "es", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"];
const file = (url: string) => existsSync(`public${url.split("?")[0]}`);
const answer = (claimed: string[] = [], club: string | null = null, country: string | null = null) =>
  ({ tier: "standard", club, country, offers: STAR_PACKS.map((pack) => ({ slug: starSlug(pack), claimed: claimed.includes(pack.id), claimRefunded: false, priceCents: 499, coinPrice: 25_000 })) }) as unknown as Parameters<typeof dealsOf>[0];

describe("the packs", () => {
  it.each(STAR_PACKS.map((pack) => [pack.id, pack] as const))("%s: every item of it can be drawn, in a match too", (_, pack) => {
    const id = starItemId(pack);
    for (const shirt of pack.shirts.keys()) {
      const look = starLook(pack, shirt);
      for (const [slot, part] of Object.entries(look)) if (slot !== "skin" && !["shorts", "socks"].includes(slot)) expect(getAvatarPart(part)?.slot).toBe(slot);
      expect(file(getAvatarPart(look.jersey)!.asset)).toBe(true);
      expect(kitColors("shorts", "shorts_team", look.jersey)).toEqual(pack.shirts[shirt]!.kit.shorts);
      expect(starPackOfLook(look)).toBe(pack);
      expect(file(getAvatarPart(look.jersey)!.mirrored!)).toBe(true);
      // Whatever a match scene's own pick would be.
      expect(fullBodyColors(look, 3)).toMatchObject({ boots: pack.boots.main, bootTrim: pack.boots.trim, shorts: pack.shirts[shirt]!.kit.shorts.main });
      for (const locale of LOCALES) expect(shirtName(pack, shirt, locale)).toMatch(new RegExp(`\\S+ ${pack.shirts[shirt]!.number}$`));
    }
    for (const part of pack.parts) {
      expect(file(part.asset)).toBe(true);
      if (part.onDark) expect(file(part.onDark.asset)).toBe(true);
    }
    expect(kitColors("boots", `boots_${id}`)).toEqual(pack.boots);
    expect(BALL_STYLES.some((ball) => ball.id === id)).toBe(true);
    expect(file(ballImage(id))).toBe(true);
    expect(CELEBRATION_LIST.filter((move) => move.id === id)).toHaveLength(1);
    expect(STADIUM_BY_ID[id].names).toBeDefined();
    expect(HOME_THEMES[id].id).toBe(id);
    expect(groundOf(id)?.side).toBeDefined();
    for (const size of ["card", "wide"]) expect(file(`/assets/stadium/shots/${id}-${size}-1.webp`)).toBe(true);
    for (const locale of LOCALES) expect(starName(pack, locale)).toBeTruthy();
  });

  it("no two share an item, and none is on a shelf of the store", () => {
    const ids = STAR_PARTS.map((part) => part.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(STAR_PARTS.every((part) => part.packOnly && part.priceCoins === undefined && !part.free)).toBe(true);
    const shelves = [...HAIR_PARTS, ...FACIAL_HAIR_PARTS, ...JERSEY_PARTS, ...BALL_ITEMS, ...CELEBRATION_ITEMS, ...STADIUMS].map((item) => item.id as string);
    expect(shelves.filter((id) => id.includes("star_") && id !== "starfinal")).toEqual([]);
  });

  it("a celebration starts and ends on its feet, and never leaves the picture", () => {
    for (const pack of STAR_PACKS) {
      const move = CELEBRATION_LIST.find((c) => c.id === starItemId(pack))!;
      for (let t = 0; t <= move.length; t += 0.05) {
        const f = move.frame(t);
        for (const n of [f.lift, f.tilt, f.spin, f.shift]) expect(Number.isFinite(n)).toBe(true);
        expect(f.lift).toBeGreaterThan(-3);
        expect(Math.abs(f.shift)).toBeLessThan(90);
      }
      expect(Math.abs(move.frame(move.length).tilt)).toBeLessThan(8);
    }
  });

  it("a light stubble is a dark one on the dark skins", () => {
    const part = STAR_PARTS.find((p) => p.onDark)!;
    expect(partOnSkin(part, "skin_male_dark")!.asset).toBe(part.onDark!.asset);
    expect(partOnSkin(part, "skin_male_white")!.asset).toBe(part.asset);
  });
});

describe("who sees which first", () => {
  const first = (club: string | null, country: string | null) => starPicksFor(club, country)[0]!;
  const order = (club: string | null, country: string | null) => starPicksFor(club, country).map(({ why }) => why);
  it("a fan of a club at home: the club's, their country's, the country's other clubs', then the best known", () => {
    const picks = starPicksFor("galatasaray", "TR");
    expect(order("galatasaray", "TR").slice(0, 7)).toEqual(["club", "club", "country", "country", "homeClub", "homeClub", "popular"]);
    expect(new Set(picks.map((pick) => pick.pack.id)).size).toBe(STAR_PACKS.length);
    expect(picks[0]!.pack.shirts[picks[0]!.shirt]!.club).toBe("galatasaray");
    expect(picks.slice(4, 6).map(({ pack, shirt }) => pack.shirts[shirt]!.club)).toEqual(["besiktas", "trabzonspor"]);
  });
  it("a fan of a club abroad: one from home and one of the club's in turn; one without a club: all of their country's", () => {
    expect(order("fc-barcelona", "GE").slice(0, 5)).toEqual(["country", "club", "country", "club", "club"]);
    expect(order("real-madrid-cf", "TR").slice(0, 7)).toEqual(["country", "club", "homeClub", "club", "homeClub", "club", "homeClub"]);
    // A star of both leads the club's.
    expect(starPicksFor("real-madrid-cf", "TR").slice(0, 2).every(({ pack }) => pack.shirts.some((shirt) => shirt.country === "TR"))).toBe(true);
    expect(order(null, "TR").slice(0, 7)).toEqual(["country", "country", "homeClub", "homeClub", "homeClub", "homeClub", "popular"]);
  });
  it("another club of their country never comes before a star of their own club", () => {
    const [one, two] = starPicksFor("real-madrid-cf", "FR");
    expect(one!.pack.shirts.some((shirt) => shirt.club === "real-madrid-cf")).toBe(true);
    expect(one!.why).toBe("club");
    expect(two!.why).toBe("homeClub");
  });
  it("the day turns at the player's own midnight", () => {
    const fan = dealsOf(answer([], "fc-barcelona", "GE"));
    const midnight = new Date(2026, 11, 31).getTime();
    const at = (ms: number) => starToShow(fan, null, null, midnight + ms)!.pack.id;
    expect(at(-60_000)).not.toBe(at(60_000));
    expect(at(60_000)).toBe(at(23 * 3_600_000));
  });
  it("in a match too the boots are the star's: no side marks, their own tongue, no laces where they have none", () => {
    const boots = (id: string) => fullBodyColors(starLook(STAR_PACKS.find((pack) => pack.id === id)!, 0));
    expect(boots("wonder_kid")).toMatchObject({ plainBoots: true, laces: null });
    expect(boots("england_mohawk").tongue).toBe("#e3262b");
    expect(boots("golden_striker").bootFade).toMatch(/^#/);
    expect(boots("number_seven")).toMatchObject({ bootFade: expect.stringMatching(/^#/), bootCollar: expect.stringMatching(/^#/) });
    expect(fullBodyColors(null).plainBoots).toBeUndefined();
  });
  it("an account without a country is of where it visits from", () => {
    expect(dealsOf(answer(), "BR")[0]).toMatchObject({ why: "country" });
    expect(dealsOf(answer([], null, "TR"), "BR")[0]!.pack.shirts.some((shirt) => shirt.country === "TR")).toBe(true);
  });
  it("in the shirt they care about; the UK's four teams are all home", () => {
    expect(first(null, "PT").pack.shirts[first(null, "PT").shirt]!.country).toBe("PT");
    expect(first(null, "GB").pack.shirts[first(null, "GB").shirt]!.country).toBe("GB-ENG");
    expect(first(null, null)).toMatchObject({ why: "popular", shirt: 0 });
  });
  it("a pack this build does not know, or one without a coin price, is left out", () => {
    const known = answer();
    known.offers.push({ ...known.offers[0]!, slug: "s3_star_from_the_future" });
    expect(dealsOf(known)).toHaveLength(STAR_PACKS.length);
    known.offers[0]!.coinPrice = null;
    expect(dealsOf(known)).toHaveLength(STAR_PACKS.length - 1);
    expect(dealsOf(known)[0]!.price).toBe(25_000);
    // Theirs stays: putting it on has no price.
    known.offers[0]!.claimed = true;
    expect(dealsOf(known)).toHaveLength(STAR_PACKS.length);
  });
  it("outside the Store: the goal, the one looked at, else one of their club or country; never one they have, none to who has neither", () => {
    const show = (claimed: string[], goal: string | null, looked: string | null = null, club: string | null = "liverpool") => starToShow(dealsOf(answer(claimed, club)), goal, looked)?.pack.id;
    const own = show([], null)!;
    expect(dealsOf(answer([], "liverpool")).find((deal) => deal.pack.id === own)).toMatchObject({ why: "club" });
    expect(show([], "samba_magic", "little_genius")).toBe("samba_magic");
    expect(show([], null, "little_genius")).toBe("little_genius");
    expect(show(["samba_magic"], "samba_magic")).toBe(own);
    expect(show([own], null)).not.toBe(own);
    expect(show([], null, null, null)).toBeUndefined();
    // A Georgian fan of Barcelona: a star of their country, then one of their club, and so on by the day.
    const fan = dealsOf(answer([], "fc-barcelona", "GE"));
    const days = Array.from({ length: 12 }, (_, day) => starToShow(fan, null, null, new Date(1970, 0, day + 1).getTime())!);
    expect(days.every((deal, day) => deal.why === (day % 2 === 0 ? "country" : "club"))).toBe(true);
    expect(new Set(days.map((deal) => deal.pack.id)).size).toBe(fan.filter((deal) => deal.why !== "popular").length);
    expect(show(STAR_PACKS.map((pack) => pack.id), "samba_magic")).toBeUndefined();
  });
});

it("a refunded pack is neither shown as the player's nor offered again", () => {
  const refunded = answer(["samba_magic"]);
  refunded.offers.find((offer) => offer.slug === "s3_star_samba_magic")!.claimRefunded = true;
  expect(dealsOf(refunded).some((deal) => deal.pack.id === "samba_magic")).toBe(false);
  expect(dealsOf(answer(["samba_magic"])).find((deal) => deal.pack.id === "samba_magic")!.offer.claimed).toBe(true);
});

it("every pack's look survives a save in the avatar editor", () => {
  for (const pack of STAR_PACKS) for (const shirt of pack.shirts.keys()) {
    const look = starLook(pack, shirt);
    expect(JSON.parse(JSON.stringify(decodeAvatarCustomization(encodeAvatarCustomization(look))))).toEqual(look);
  }
});

it("the free-text avatar value never shows a pack's items: nobody checks who owns them there", () => {
  const worn = customizationFromAvatarValue(encodeAvatarCustomization(starLook(STAR_PACKS[0]!, 0)));
  expect(Object.values(worn).filter((id) => typeof id === "string" && id.includes("_star_"))).toEqual([]);
});

it("putting a pack on keeps the player's own skin and frame, and takes off what would hide it", () => {
  const pack = starPackOfSlug("s3_star_curly_king")!;
  const worn = wearStarLook(pack, 1, { skin: "skin_male_dark", hair: "hair_boy_basic", headwear: "headwear_cap", glasses: "glasses_round", hairColor: "platinum", frame: "frame_gold" } as never) as Record<string, string>;
  expect(worn).toEqual({ skin: "skin_male_dark", frame: "frame_gold", hair: "hair_star_curly_king", facialHair: "facial_star_curly_king", jersey: "jersey_star_curly_king_2", boots: "boots_star_curly_king", shorts: "shorts_team", socks: "socks_team" });
});
