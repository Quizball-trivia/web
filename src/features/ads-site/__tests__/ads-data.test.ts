import { describe, expect, it } from "vitest";
import { listOf, toCampaignDetail, toCatalogue, toQuote } from "../api/normalize";
import { rangeText, signedUsd, upcomingMondays, usd, weekLabel } from "../lib/format";
import { safeNext } from "../screens/SignInScreen";

describe("money and dates", () => {
  it("formats cents as dollars", () => {
    expect(usd(4000)).toBe("$40");
    expect(usd(1250)).toBe("$12.50");
    expect(usd(125000)).toBe("$1,250");
    expect(usd(null)).toBe("–");
    expect(signedUsd(-2050)).toBe("−$20.50");
    expect(signedUsd(0)).toBe("");
  });

  it("rounds API ranges for display without changing them", () => {
    expect(rangeText({ low: 7551.2, high: 10854.9 })).toBe("7,600 – 11,000");
    expect(rangeText(null)).toBe("–");
  });

  it("names a week by its Monday and lists the coming Mondays", () => {
    expect(weekLabel("2027-01-04")).toBe("4 Jan – 10 Jan");
    expect(upcomingMondays(new Date("2026-12-25T10:00:00Z"), 2)).toEqual(["2026-12-28", "2027-01-04"]);
    expect(upcomingMondays(new Date("2026-12-28T10:00:00Z"), 1)).toEqual(["2027-01-04"]);
  });
});

describe("reading API answers", () => {
  it("refuses something that is not a catalogue", () => {
    expect(toCatalogue({ message: "Service unavailable" })).toBeNull();
    expect(toCatalogue(null)).toBeNull();
  });

  it("reads a campaign in camelCase or in the database's snake_case", () => {
    const camel = toCampaignDetail({ campaign: { id: "c1", name: "A", status: "running", priceCents: 7000, startsOn: "2027-01-04", weeks: ["2027-01-04"] }, lines: [{ placementId: "boards", slots: 2 }] });
    const snake = toCampaignDetail({ campaign: { id: "c1", name: "A", status: "running", price_cents: 7000, starts_on: "2027-01-04T00:00:00Z", weeks: ["2027-01-04"] }, lines: [{ placement_id: "boards", slots: 2 }] });
    expect(snake.campaign.priceCents).toBe(7000);
    expect(snake.campaign.startsOn).toBe("2027-01-04");
    expect(snake.lines).toEqual([{ placementId: "boards", slots: 2 }]);
    expect(snake.campaign).toEqual(camel.campaign);
  });

  it("accepts a bare list or a wrapped one", () => {
    expect(listOf([1, 2])).toEqual([1, 2]);
    expect(listOf({ campaigns: [1] }, "campaigns")).toEqual([1]);
    expect(listOf({ nothing: true }, "campaigns")).toEqual([]);
  });

  it("keeps the week calendar of a quote", () => {
    const quote = toQuote({ rows: [], totalCents: 4000, impressions: { low: 1, high: 2 }, weeks: [{ weekStart: "2027-01-04", bookable: false, reason: "sold_out" }, { weekStart: "2027-01-11", bookable: true, boardSlotsOpen: 3 }] });
    expect(quote.weeks).toEqual([
      { weekStart: "2027-01-04", bookable: false, reason: "sold_out", boardSlotsOpen: null },
      { weekStart: "2027-01-11", bookable: true, reason: null, boardSlotsOpen: 3 },
    ]);
  });
});

describe("where sign-in returns to", () => {
  it("only ever goes to a path inside the site", () => {
    expect(safeNext("/app/billing")).toBe("/app/billing");
    expect(safeNext("/join?token=abc")).toBe("/join?token=abc");
    for (const bad of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "app"]) expect(safeNext(bad)).toBe("/app");
  });
});
