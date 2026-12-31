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
  it("the club's, then the country's, then the best known", () => {
    const picks = starPicksFor("galatasaray", "TR");
    const why = picks.map((pick) => pick.why);
    expect(why.slice(0, 2)).toEqual(["club", "club"]);
    expect(why).toEqual([...why].sort((a, b) => ["club", "country", "popular"].indexOf(a) - ["club", "country", "popular"].indexOf(b)));
    expect(new Set(picks.map((pick) => pick.pack.id)).size).toBe(STAR_PACKS.length);
    expect(picks[0]!.pack.shirts[picks[0]!.shirt]!.club).toBe("galatasaray");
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
  it("outside the Store: the goal, else the first of theirs, never one they have", () => {
    const show = (claimed: string[], goal: string | null) => starToShow(dealsOf(answer(claimed, "liverpool")), goal)?.pack.id;
    const own = show([], null)!;
    expect(dealsOf(answer([], "liverpool"))[0]).toMatchObject({ why: "club", pack: { id: own } });
    expect(show([], "samba_magic")).toBe("samba_magic");
    expect(show(["samba_magic"], "samba_magic")).toBe(own);
    expect(show([own], null)).not.toBe(own);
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
