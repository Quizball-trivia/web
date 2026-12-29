import { describe, expect, it } from "vitest";
import { ka } from "@/features/demos/texts/ka";
import { findDemoMode, type DemoModeCard } from "@/features/demos/demoModes";
import { buildSeason3Cards, coinsLeftToday, ONLINE_MODE_SLUG } from "../season3Cards";
import { GAME_KINDS, isQuick, isSolo, kindOf, playsWithFriends } from "../gameKinds";
import { currentDailyStreak } from "../dailyStreak";
import { parseFavourites, toggleFavourite } from "../useFavourites";
import { DAILY_CHALLENGE_SLUGS, PLAY_WITH_COINS_SLUGS } from "../../playCatalog";

const mode = (slug: string): DemoModeCard => {
  const found = findDemoMode(slug);
  if (!found) throw new Error(`no demo mode ${slug}`);
  return found;
};

describe("kindOf", () => {
  it("sorts every game on the Play page into a kind", () => {
    const known = [...DAILY_CHALLENGE_SLUGS, ...PLAY_WITH_COINS_SLUGS, ...Object.values(ONLINE_MODE_SLUG)];
    for (const slug of known) expect(GAME_KINDS).toContain(kindOf(slug));
    expect(kindOf("match")).toBe("quiz");
    expect(kindOf("pistas")).toBe("player");
    expect(kindOf("mini-squad-spin")).toBe("coins");
    expect(kindOf("football-draft")).toBe("squads");
    expect(kindOf("auction")).toBe("squads");
    expect(kindOf("football-codenames")).toBe("lists");
  });

  it("files a game nobody sorted yet as a quick quiz", () => {
    expect(kindOf("brand-new-game")).toBe("quiz");
  });
});

describe("buildSeason3Cards", () => {
  const trueFalse = mode("daily-trueFalse");
  const careerPath = mode("daily-careerPath");
  const minuto = mode("minuto");
  const codenames = mode("football-codenames");
  const squadSpin = mode("mini-squad-spin");
  const build = (overrides: Partial<Parameters<typeof buildSeason3Cards>[0]> = {}) => buildSeason3Cards({
    online: [
      { id: "ranked", title: "Ranked Match", description: "1v1" },
      { id: "codenames", title: "Football Codenames", description: "Board" },
    ],
    dailyModes: [trueFalse, codenames, careerPath, minuto],
    coinModes: [squadSpin],
    newSlugs: ["minuto"],
    isDailyCompleted: (entry) => entry.slug === "daily-trueFalse",
    coinRewardFor: (entry) => (entry.dailyType ? 20 : undefined),
    ...overrides,
  });

  it("lists the online modes first, then the daily and coin rows in their order, each game once", () => {
    const cards = build();
    expect(cards.map((card) => card.slug)).toEqual(["match", "football-codenames", "daily-trueFalse", "daily-careerPath", "minuto", "mini-squad-spin"]);
    expect(cards.find((card) => card.slug === "football-codenames")).toMatchObject({ group: "online", online: "codenames" });
    expect(cards.find((card) => card.slug === "mini-squad-spin")).toMatchObject({ group: "coins", kind: "coins" });
  });

  it("carries daily state, new marks and the coins still to earn", () => {
    const cards = build();
    const bySlug = new Map(cards.map((card) => [card.slug, card]));
    expect(bySlug.get("daily-trueFalse")).toMatchObject({ dailyDone: true, dailyCoins: null });
    expect(bySlug.get("daily-careerPath")).toMatchObject({ dailyDone: false, dailyCoins: 20 });
    // Minuto has no daily type: no reward to show.
    expect(bySlug.get("minuto")).toMatchObject({ isNew: true, dailyCoins: null });
    expect(coinsLeftToday(cards)).toBe(20);
  });

  it("knows no coins when no reward is known (guests, list not loaded)", () => {
    expect(coinsLeftToday(build({ coinRewardFor: () => undefined }))).toBeNull();
  });

  it("puts page cards after the online cards: Treble and Chess playable and new", () => {
    const cards = build({
      pages: [
        { slug: "football-treble", title: "Football Treble", description: "Board", href: "/football-treble" },
        { slug: "football-chess", title: "Football Chess", description: "Tactics", href: "/football-chess" },
      ],
    });
    expect(cards.map((card) => card.slug).slice(0, 4)).toEqual(["match", "football-codenames", "football-treble", "football-chess"]);
    expect(cards.find((card) => card.slug === "football-treble")).toMatchObject({ group: "page", href: "/football-treble", soon: false, isNew: true, kind: "board" });
    expect(cards.find((card) => card.slug === "football-chess")).toMatchObject({ group: "page", href: "/football-chess", soon: false, isNew: true, kind: "board" });
    expect(playsWithFriends("football-treble") && !isSolo("football-treble") && !isQuick("football-treble")).toBe(true);
    expect(isSolo("football-chess") && !playsWithFriends("football-chess") && !isQuick("football-chess")).toBe(true);
  });

  it("titles catalog cards in the page's language", () => {
    const [card] = build({ online: [], dailyModes: [minuto], coinModes: [], texts: ka });
    expect(card.title).toBe(ka.minuto!.title);
  });
});

describe("currentDailyStreak", () => {
  it("is the backend's projected streak once today is played, one less before", () => {
    expect(currentDailyStreak(5, true)).toBe(5);
    expect(currentDailyStreak(5, false)).toBe(4);
    expect(currentDailyStreak(1, false)).toBe(0);
  });
});

describe("favourites", () => {
  it("reads only a list of slugs from storage", () => {
    expect(parseFavourites(null)).toEqual([]);
    expect(parseFavourites("not json")).toEqual([]);
    expect(parseFavourites('{"a":1}')).toEqual([]);
    expect(parseFavourites('["minuto", 3, "pistas"]')).toEqual(["minuto", "pistas"]);
  });

  it("toggles a slug on and off, keeping pin order", () => {
    expect(toggleFavourite(["minuto"], "pistas")).toEqual(["minuto", "pistas"]);
    expect(toggleFavourite(["minuto", "pistas"], "minuto")).toEqual(["pistas"]);
  });
});

describe("play filters", () => {
  it("tags games for the Under 5 min, On your own and With friends chips", () => {
    expect(isQuick("daily-trueFalse")).toBe(true);
    expect(isQuick("match")).toBe(false);
    expect(isSolo("pistas")).toBe(true);
    expect(isSolo("match")).toBe(false);
    expect(playsWithFriends("auction")).toBe(true);
    expect(playsWithFriends("daily-trueFalse")).toBe(false);
  });
});
