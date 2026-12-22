import { describe, expect, it } from "vitest";
import { findDemoMode, type DemoModeCard } from "@/features/demos/demoModes";
import { allTextsOf } from "@/features/demos/texts/all";
import { es } from "@/features/demos/texts/es";
import { ka } from "@/features/demos/texts/ka";
import { findPublicGameForCard, guestCardHref } from "@/lib/seo/public-games";
import { dailyChallengePlayPath } from "@/lib/domain/dailyChallengeSlugs";
import {
  GUEST_APP_SLUGS,
  DAILY_CHALLENGE_MODES,
  formatCountdown,
  formatUnlockIn,
  hasRealRoute,
  hrefFor,
  inOrder,
  matchesQuery,
  msUntilUtcReset,
  playCardGroup,
  playCardHref,
  resolveCardClick,
  searchKey,
} from "../playCards";
import { DAILY_CHALLENGE_SLUGS } from "../playCatalog";

const mode = (slug: string): DemoModeCard => {
  const found = findDemoMode(slug);
  if (!found) throw new Error(`no demo mode ${slug}`);
  return found;
};

describe("hrefFor / hasRealRoute", () => {
  it("sends a daily card to its daily route and a shipped game to its page", () => {
    const daily = mode("daily-trueFalse");
    expect(hrefFor(daily)).toBe(dailyChallengePlayPath("trueFalse"));
    expect(hasRealRoute(daily)).toBe(true);
    expect(hrefFor(mode("minuto"))).toBe("/minuto");
    expect(hrefFor(mode("tenable"))).toBe("/football-tenable");
  });

  it("falls back to the demo preview for a prototype with no route", () => {
    const proto: DemoModeCard = { slug: "lab-unknown", title: "X", description: "", group: "featured" };
    expect(hrefFor(proto)).toBe("/demos/lab-unknown?from=/play");
    expect(hasRealRoute(proto)).toBe(false);
  });
});

describe("catalog rows", () => {
  it("resolves every daily slug it can and keeps the hand-made order", () => {
    expect(DAILY_CHALLENGE_MODES.map((entry) => entry.slug)).toEqual(DAILY_CHALLENGE_SLUGS.filter((slug) => findDemoMode(slug)));
  });

  it("puts a row in the server's order and keeps unlisted games at the end", () => {
    const row = [mode("minuto"), mode("pistas"), mode("buscaminas")];
    expect(inOrder(row, null)).toBe(row);
    expect(inOrder(row, ["buscaminas", "minuto"]).map((entry) => entry.slug)).toEqual(["buscaminas", "minuto", "pistas"]);
  });

  it("names each card's group for analytics", () => {
    expect(playCardGroup("mini-final-third")).toBe("coins");
    expect(playCardGroup("minuto")).toBe("daily");
    expect(playCardGroup("auction")).toBe("other");
  });
});

describe("resolveCardClick / playCardHref", () => {
  it("lets a member through to the route, or to the mode's own dialog", () => {
    expect(resolveCardClick({ mode: mode("minuto"), isGuest: false, locale: "en", hasModal: false })).toEqual({ kind: "route" });
    expect(resolveCardClick({ mode: mode("lab-missing-xi"), isGuest: false, locale: "en", hasModal: true })).toEqual({ kind: "modal" });
    expect(playCardHref(mode("minuto"), false, "en")).toBe("/minuto");
  });

  it("sends a guest to the public page when there is one, otherwise to sign-in with the route remembered", () => {
    for (const slug of DAILY_CHALLENGE_SLUGS) {
      const card = findDemoMode(slug);
      if (!card) continue;
      const action = resolveCardClick({ mode: card, isGuest: true, locale: "en", hasModal: false });
      const publicHref = guestCardHref(card, "en");
      if (publicHref && findPublicGameForCard(card)) {
        expect(action).toEqual({ kind: "public_page" });
        expect(playCardHref(card, true, "en")).toBe(publicHref);
      } else if (GUEST_APP_SLUGS.has(slug)) {
        // Guests play its past days in the app itself (Sky Shot).
        expect(action).toEqual({ kind: "route" });
        expect(playCardHref(card, true, "en")).toBe(hrefFor(card));
      } else {
        expect(action).toEqual({ kind: "auth", redirect: hrefFor(card) });
        expect(playCardHref(card, true, "en")).toBe(hrefFor(card));
      }
    }
  });

  it("never opens a dialog for a guest", () => {
    expect(resolveCardClick({ mode: mode("lab-missing-xi"), isGuest: true, locale: "en", hasModal: true }).kind).not.toBe("modal");
  });
});

describe("daily reset clock", () => {
  it("counts down to the next 00:00 UTC", () => {
    expect(msUntilUtcReset(new Date("2026-11-25T21:30:00Z"))).toBe(2.5 * 3600_000);
    expect(formatCountdown(2.5 * 3600_000 + 9_000)).toBe("02:30:09");
    expect(formatUnlockIn(2.5 * 3600_000)).toBe("2h 30m");
    expect(formatUnlockIn(59_000)).toBe("0m");
  });

  it("writes the units in the reader's language outside English (Arabic keeps Latin digits)", () => {
    const left = (11 * 60 + 37) * 60_000;
    expect(formatUnlockIn(left, "en")).toBe("11h 37m");
    expect(formatUnlockIn(left, "ar")).toBe("11 س 37 د");
    expect(formatUnlockIn(left, "ru")).toBe("11 ч 37 мин");
    expect(formatUnlockIn(left, "es")).toBe("11 h 37 min");
    expect(formatUnlockIn(5 * 60_000, "ka")).toBe("5 წთ");
    expect(formatUnlockIn(left, "ar")).not.toMatch(/[a-z]/i);
  });
});

describe("search", () => {
  it("ignores case and accents, and finds a game under any language's name", () => {
    expect(searchKey("  Şut ")).toBe("sut");
    expect(searchKey("Golü")).toBe("golu");
    const minuto = mode("minuto");
    expect(matchesQuery(minuto, "")).toBe(true);
    expect(matchesQuery(minuto, "MINUTO")).toBe(true);
    expect(matchesQuery(minuto, ka.minuto!.title!, ka)).toBe(true);
    // Another language than the one on screen: found once the search has loaded them all.
    expect(matchesQuery(minuto, ka.minuto!.title!, es)).toBe(false);
    expect(matchesQuery(minuto, ka.minuto!.title!, es, allTextsOf)).toBe(true);
    expect(matchesQuery(minuto, "zzzz-no-such-game")).toBe(false);
  });
});
