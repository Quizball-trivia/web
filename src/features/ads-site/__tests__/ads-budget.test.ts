import { describe, expect, it } from "vitest";
import type { CataloguePlacement, Market, QuoteDates } from "../api/adsTypes";
import {
  budgetEstimate, budgetPresets, budgetProblem, costOf, dateLimits, defaultFlight, earliestEnd, endFor, flightProblems, fromCpm, impressionsFor,
  latestEnd, priceGroups, problemField, spendShare, suggestedEnd, weeklyViewable,
} from "../lib/budget";
import { ledgerText } from "../lib/copy";
import { STEP, defaultBudgetCents, migrateDraft } from "../lib/draft";
import { boardName, owedCents, payFrom } from "../lib/wallet";

const boards: CataloguePlacement = {
  id: "boards", name: "Stadium boards", kind: "board", mode: "self",
  cpmCents: { gb: 3200, us: 3200, tr: 2400, ge: 2400, br: 1400, row: 1400, xx: 0 },
  weeklyImpressions: { gb: 5033, us: 3473, tr: 10082, ge: 2923, br: 7006, row: 20000 },
};
const market = (code: string, weekVisitors: number): Market => ({ code, name: code.toUpperCase(), tier: 0, weekVisitors });
const LIMITS: QuoteDates = { minStart: "2026-12-28", maxEnd: "2027-03-26", minDays: 3, maxDays: 56 };
const PRICING = { minBudgetCents: 5000, maxBudgetCents: 5_000_000, minDays: 3, maxDays: 56, leadDays: 2, horizonDays: 90 };

describe("a budget and a price per 1,000", () => {
  it("buys whole impressions, and impressions cost whole cents", () => {
    expect(impressionsFor(50_000, 2400)).toBe(20_833);
    expect(impressionsFor(5000, 3200)).toBe(1562);
    expect(impressionsFor(0, 2400)).toBe(0);
    expect(impressionsFor(50_000, 0)).toBe(0);
    expect(costOf(20_833, 2400)).toBe(49_999);
    expect(costOf(999, 1400)).toBe(1398);
    expect(costOf(0, 1400)).toBe(0);
  });

  it("finds the lowest real price, ignoring a country with none", () => {
    expect(fromCpm(boards)).toBe(1400);
    expect(fromCpm({ ...boards, cpmCents: {} })).toBeNull();
  });

  it("turns last week's times shown into viewable impressions", () => {
    expect(weeklyViewable(boards, "tr", 0.93)).toBe(9376);
    expect(weeklyViewable(boards, "de", 0.93)).toBe(0);
    // A catalogue without an in-view rate is not read as "nothing is ever in view".
    expect(weeklyViewable(boards, "tr", 0)).toBe(10082);
  });

  it("estimates what a budget buys in one country and how long last week's audience would take over it", () => {
    expect(budgetEstimate(boards, "tr", 50_000, 0.93)).toEqual({ cpmCents: 2400, impressions: 20_833, weekly: 9376, days: 16 });
    expect(budgetEstimate(boards, "tr", 5000, 0.93)?.days).toBe(2);
    expect(budgetEstimate(boards, "xx", 50_000, 0.93)).toBeNull();
    expect(budgetEstimate({ ...boards, weeklyImpressions: {} }, "tr", 50_000, 0.93)).toMatchObject({ impressions: 20_833, weekly: 0, days: null });
  });

  it("groups countries by price, dearest first, the bigger audience first inside a group", () => {
    const groups = priceGroups(boards, [market("br", 5580), market("tr", 8030), market("gb", 4004), market("ge", 2328), market("us", 2763), market("xx", 9), market("de", 1527)]);
    expect(groups.map((group) => [group.cpmCents, group.markets.map((item) => item.code)])).toEqual([
      [3200, ["gb", "us"]], [2400, ["tr", "ge"]], [1400, ["br"]],
    ]);
  });

  it("offers round budgets inside the allowed range and checks a typed one against it", () => {
    expect(budgetPresets(PRICING)).toEqual([5000, 10_000, 25_000, 50_000, 100_000]);
    expect(budgetPresets({ minBudgetCents: 20_000, maxBudgetCents: 100_000 })).toEqual([25_000, 50_000, 100_000]);
    expect(budgetPresets(null)).toHaveLength(5);
    expect(budgetProblem(4999, PRICING)).toBe("BUDGET_TOO_LOW");
    expect(budgetProblem(5000, PRICING)).toBeNull();
    expect(budgetProblem(5_000_001, PRICING)).toBe("BUDGET_TOO_HIGH");
    expect(budgetProblem(1, null)).toBeNull();
    expect(defaultBudgetCents({ pricing: PRICING } as never)).toBe(10_000);
    expect(defaultBudgetCents({ pricing: { ...PRICING, minBudgetCents: 20_000 } } as never)).toBe(25_000);
  });

  it("measures how much of a budget is used", () => {
    expect(spendShare(12_500, 50_000)).toBe(0.25);
    expect(spendShare(60_000, 50_000)).toBe(1);
    expect(spendShare(100, 0)).toBe(0);
  });
});

describe("a campaign's dates", () => {
  it("takes the earliest start and the latest end from the catalogue's rules", () => {
    expect(dateLimits(PRICING, new Date("2026-12-26T21:30:00Z"))).toEqual(LIMITS);
    // Without the catalogue the builder still opens, with the usual rules.
    expect(dateLimits(null, new Date("2026-12-26T00:00:00Z"))).toEqual(LIMITS);
  });

  it("opens a new campaign on the earliest start, two weeks long", () => {
    expect(defaultFlight(LIMITS)).toEqual({ startsOn: "2026-12-28", endsOn: "2027-01-10" });
    expect(defaultFlight({ ...LIMITS, maxDays: 7 })).toEqual({ startsOn: "2026-12-28", endsOn: "2027-01-03" });
  });

  it("keeps an end date inside the shortest and the longest campaign and the last bookable day", () => {
    expect(earliestEnd("2027-01-04", LIMITS)).toBe("2027-01-06");
    expect(latestEnd("2027-01-04", LIMITS)).toBe("2027-02-28");
    expect(latestEnd("2027-03-20", LIMITS)).toBe("2027-03-26");
    expect(endFor("2027-01-04", 7, LIMITS)).toBe("2027-01-10");
    expect(endFor("2027-01-04", 1, LIMITS)).toBe("2027-01-06");
    expect(endFor("2027-01-04", 400, LIMITS)).toBe("2027-02-28");
  });

  it("names what is wrong with a pair of dates by the API's own codes", () => {
    expect(flightProblems("2027-01-04", "2027-01-17", LIMITS)).toEqual([]);
    expect(flightProblems("2026-12-27", "2027-01-17", LIMITS)).toEqual(["START_TOO_SOON"]);
    expect(flightProblems("2027-01-04", "2027-01-05", LIMITS)).toEqual(["TOO_SHORT"]);
    expect(flightProblems("2027-01-10", "2027-01-04", LIMITS)).toEqual(["TOO_SHORT"]);
    expect(flightProblems("2027-01-04", "2027-03-10", LIMITS)).toEqual(["TOO_LONG"]);
    expect(flightProblems("2027-03-20", "2027-03-30", LIMITS)).toEqual(["END_TOO_FAR"]);
    expect(flightProblems("", "", LIMITS)).toEqual([]);
  });

  it("puts each problem next to the field it is about", () => {
    expect(["BUDGET_TOO_LOW", "BUDGET_TOO_HIGH", "START_TOO_SOON", "END_TOO_FAR", "TOO_SHORT", "TOO_LONG", "NO_INVENTORY", "SOMETHING_NEW"].map(problemField))
      .toEqual(["budget", "budget", "start", "end", "end", "end", "inventory", "other"]);
  });

  it("suggests a longer campaign when the audience cannot use the budget, never past the limits", () => {
    // 14 days can use $250 of $500: about 28 days could use all of it.
    expect(suggestedEnd({ budgetCents: 50_000, expectedSpendCents: 25_000, days: 14 }, "2027-01-04", "2027-01-17", LIMITS)).toBe("2027-01-31");
    // Ten times too much: as long as a campaign may run, and no longer.
    expect(suggestedEnd({ budgetCents: 500_000, expectedSpendCents: 50_000, days: 14 }, "2027-01-04", "2027-01-17", LIMITS)).toBe("2027-02-28");
    // Already as long as it may be, nothing spent at all, or nothing left over: no suggestion.
    expect(suggestedEnd({ budgetCents: 500_000, expectedSpendCents: 50_000, days: 56 }, "2027-01-04", "2027-02-28", LIMITS)).toBeNull();
    expect(suggestedEnd({ budgetCents: 50_000, expectedSpendCents: 0, days: 14 }, "2027-01-04", "2027-01-17", LIMITS)).toBeNull();
    expect(suggestedEnd({ budgetCents: 50_000, expectedSpendCents: 50_000, days: 14 }, "2027-01-04", "2027-01-17", LIMITS)).toBeNull();
  });
});

describe("a draft kept in the browser", () => {
  const creative = { text: "LUMO", line: "", bg: "#E4002B", fg: "#FFFFFF", imageUrl: null };
  const card = { headline: "", line: "", code: "", url: "" };

  it("carries a draft of the weekly-price version over: placements, countries and creative stay, weeks become dates", () => {
    const old = {
      campaignId: "c9", name: "Winter boards", goal: "seen", lines: [{ placementId: "boards", slots: 4 }, { placementId: "queue", slots: 1 }], markets: ["tr", "ge"],
      weeks: ["2027-01-11", "2027-01-04"], creative, creativeId: "cr1", card, agree: true, step: 4,
    };
    expect(migrateDraft(old)).toEqual({
      campaignId: "c9", name: "Winter boards", goal: "seen", lines: [{ placementId: "boards" }, { placementId: "queue" }], markets: ["tr", "ge"],
      startsOn: "2027-01-04", endsOn: "2027-01-17", budgetCents: 10_000, creative, creativeId: "cr1", card,
      // It has a budget to look at now, so it reopens before the budget step and is agreed to again.
      agree: false, step: STEP.where,
    });
  });

  it("opens an old draft that had no weeks yet with empty dates for the builder to fill", () => {
    const draft = migrateDraft({ lines: [], markets: [], weeks: [], step: 1 });
    expect(draft).toMatchObject({ lines: [], markets: [], startsOn: "", endsOn: "", budgetCents: 10_000, step: 1, goal: "seen", campaignId: null });
    expect(draft?.creative).toEqual({ text: "", line: "", bg: "#E4002B", fg: "#FFFFFF", imageUrl: null });
  });

  it("keeps a draft of today's shape as it is", () => {
    const now = {
      campaignId: null, name: "", goal: "visit", lines: [{ placementId: "result" }], markets: ["gb"], startsOn: "2027-01-04", endsOn: "2027-01-17", budgetCents: 25_000,
      creative, creativeId: null, card: { ...card, headline: "Hello" }, agree: true, step: STEP.review,
    };
    expect(migrateDraft(now)).toEqual(now);
    expect(migrateDraft(JSON.parse(JSON.stringify(now)))).toEqual(now);
  });

  it("cleans what cannot be trusted instead of handing it to the builder", () => {
    const draft = migrateDraft({
      lines: [{ placementId: "boards" }, { placementId: "boards" }, { slots: 2 }, "boards", null], markets: ["tr", "tr", 7, ""], startsOn: "2027-01-17", endsOn: "2027-01-04",
      budgetCents: "500", goal: "win", step: 99, creative: "x", card: null, agree: "yes",
    });
    expect(draft).toMatchObject({ lines: [{ placementId: "boards" }], markets: ["tr"], startsOn: "", endsOn: "", budgetCents: 0, goal: "seen", step: STEP.review, agree: false });
  });

  it.each([null, undefined, "draft", 7, [], {}, { lines: "boards" }])("drops %j: it is not a draft", (stored) => {
    expect(migrateDraft(stored)).toBeNull();
  });
});

describe("the billing activity", () => {
  it("lets the settlement's own note speak for a returned budget", () => {
    expect(ledgerText({ kind: "release", note: "Unspent budget returned: Winter boards" })).toEqual({ label: "Unspent budget returned", note: "Winter boards" });
    expect(ledgerText({ kind: "release", note: "Unspent budget returned" })).toEqual({ label: "Unspent budget returned", note: "" });
    expect(ledgerText({ kind: "release", note: "Campaign not approved" })).toEqual({ label: "Returned to your balance", note: "Campaign not approved" });
    expect(ledgerText({ kind: "hold", note: "Budget held: Winter boards" })).toEqual({ label: "Budget held", note: "Winter boards" });
    expect(ledgerText({ kind: "hold", note: "Winter boards" })).toEqual({ label: "Budget held", note: "Winter boards" });
    expect(ledgerText({ kind: "something_new", note: "" })).toEqual({ label: "Adjustment", note: "" });
    // A row written under the earlier weekly prices still reads, without the word the site no longer uses.
    expect(ledgerText({ kind: "shortfall_credit", note: "" }).label).not.toMatch(/shortfall/i);
  });
});

describe("paying from the balance", () => {
  it("uses credit first, and a debt is made up before anything can be bought, credit or not", () => {
    expect(payFrom({ cashCents: 14000, creditCents: 5000 }, 10000)).toEqual({ credit: 5000, cash: 5000, short: 0 });
    expect(payFrom({ cashCents: 1000, creditCents: 5000 }, 10000)).toEqual({ credit: 5000, cash: 5000, short: 4000 });
    // $105.47 owed and $200 of credit: the credit covers the price, and the debt is still missing.
    expect(payFrom({ cashCents: -10547, creditCents: 20000 }, 7000)).toEqual({ credit: 7000, cash: 0, short: 10547 });
    expect(payFrom({ cashCents: -10547, creditCents: 0 }, 5000)).toEqual({ credit: 0, cash: 5000, short: 15547 });
    expect(payFrom({ cashCents: -10547, creditCents: 0 }, 0).short).toBe(0);
    expect([owedCents({ cashCents: -10547 }), owedCents({ cashCents: 10 })]).toEqual([10547, 0]);
  });
});

describe("a company name on a board", () => {
  it.each([
    ["Lumo", "Lumo"],
    ["  Lumo   Coffee ", "Lumo Coffee"],
    ["Exactly eighteen c", "Exactly eighteen c"],
    ["Caucasus Sports Equipment", "Caucasus Sports"],
    ["Exactly eighteen c and more", "Exactly eighteen c"],
    ["Smith, Jones & Partners", "Smith, Jones"],
    ["Internationalmarketing", "Internationalmarke"],
  ])("cuts %j between words: %j", (name, shown) => {
    expect(boardName(name)).toBe(shown);
  });
});
