import { beforeEach, expect, it } from "vitest";
import { getAvatarPart } from "@/lib/avatars/parts";
import { readGoal, writeGoal } from "../goal";
import { SHOWN, shirtsFor } from "../shirts";

const product = (id: string, priceCents = 10_000, currency = "coins") => ({ slug: `avatar_jersey_${id}`, priceCents, currency });
const SHOP = ["barcelona", "real", "argentina_retro", "brazil_retro", "milan", "liverpool", "man_united", "mimino", "georgia_retro", "arsenal"].map((id) => product(id));
const ids = (list: ReturnType<typeof shirtsFor>) => list.map((shirt) => shirt.slug.replace("avatar_jersey_", ""));

it("starts with the club's shirt, then the country's, then popular ones, each once", () => {
  const list = shirtsFor({ club: "Liverpool", country: "ge", products: SHOP, owned: new Set() });
  expect(ids(list)).toEqual(["liverpool", "georgia_retro", "barcelona", "real", "argentina_retro", "brazil_retro"]);
  expect(list.map((shirt) => shirt.of)).toEqual(["club", "country", "popular", "popular", "popular", "popular"]);
  expect(list).toHaveLength(SHOWN);
});

it("skips what is owned, not on sale for coins, or free", () => {
  const products = [product("liverpool"), product("georgia_retro", 700, "usd"), product("barcelona", 0), product("real", 12_000)];
  expect(ids(shirtsFor({ club: "Liverpool", country: "GE", products, owned: new Set(["avatar_jersey_liverpool"]) }))).toEqual(["real"]);
});

it("still has shirts for a player without a club or a country, or with an unknown one", () => {
  for (const [club, country] of [[null, null], ["Nowhere FC", "XX"], ["constructor", "constructor"]] as const) {
    expect(ids(shirtsFor({ club, country, products: SHOP, owned: new Set() }))[0]).toBe("barcelona");
  }
});

it("draws every club's first shirt we know of", () => {
  for (const club of ["Barcelona", "Real Madrid CF", "Manchester United", "Juventus", "FC Dinamo Tbilisi", "AS Roma"]) {
    const every = { find: null, all: ["barcelona", "real", "man_united", "juve", "dinamo_tbilisi", "roma"].map((id) => product(id)) };
    const [first] = shirtsFor({ club, country: null, products: every.all, owned: new Set() });
    expect(first?.of, club).toBe("club");
    expect(getAvatarPart(first!.part.id)?.asset).toBeTruthy();
  }
});

beforeEach(() => localStorage.clear());

it("keeps a goal for its own account only, and survives a broken copy", () => {
  writeGoal("a", { partId: "jersey_real", seenCoins: 300 });
  expect(readGoal("a")).toEqual({ partId: "jersey_real", seenCoins: 300 });
  expect(readGoal("b")).toBeNull();
  writeGoal("a", null);
  expect(readGoal("a")).toBeNull();
  writeGoal("b", { partId: "jersey_milan", seenCoins: 1 });
  expect(readGoal("b")?.partId).toBe("jersey_milan");
  localStorage.setItem("qb.shirtGoal.a", "{oops");
  expect(readGoal("a")).toBeNull();
});
