import { describe, expect, it } from "vitest";
import { AdsApiError, errorText, newTotalCentsOf, shortCentsOf } from "../api/adsApi";
import { listUnder, toAccount, toCampaignDetail, toCatalogue, toLeads, toMembers, toProposals, toQuote } from "../api/normalize";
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

  it("reads a campaign exactly as the API sends it, and nothing else", () => {
    const detail = toCampaignDetail({
      campaign: { id: "c1", name: "A", status: "running", priceCents: 7000, startsOn: "2027-01-04", weeks: ["2027-01-04"], estimate: { impressions: { low: 9, high: 9 } } },
      lines: [{ id: "l1", placementId: "boards", slots: 2 }],
      creative: null,
      estimate: { impressions: { low: 100, high: 150 }, people: { low: 40, high: 60 }, hours: { low: 1, high: 2 } },
    });
    expect(detail.campaign).toMatchObject({ id: "c1", status: "running", priceCents: 7000, startsOn: "2027-01-04", lines: [{ placementId: "boards", slots: 2 }] });
    expect(detail.estimate.people).toEqual({ low: 40, high: 60 });
    // A second spelling is not tried: a renamed field shows as a gap instead of being papered over.
    const snake = toCampaignDetail({ campaign: { id: "c1", price_cents: 7000, starts_on: "2027-01-04" }, lines: [{ placement_id: "boards", slots: 2 }] });
    expect(snake.campaign.priceCents).toBe(0);
    expect(snake.campaign.startsOn).toBeNull();
    expect(snake.lines).toEqual([]);
  });

  it("reads a list from under its own key only", () => {
    expect(listUnder({ campaigns: [1] }, "campaigns")).toEqual([1]);
    expect(listUnder([1, 2], "campaigns")).toEqual([]);
    expect(listUnder({ items: [1] }, "campaigns")).toEqual([]);
  });

  it("keeps the week calendar of a quote", () => {
    const quote = toQuote({ rows: [], totalCents: 4000, impressions: { low: 1, high: 2 }, weeks: [{ weekStart: "2027-01-04", bookable: false, reason: "SOLD_OUT" }, { weekStart: "2027-01-11", bookable: true, boardSlotsOpen: 3 }] });
    expect(quote.weeks).toEqual([
      { weekStart: "2027-01-04", bookable: false, reason: "SOLD_OUT", boardSlotsOpen: null },
      { weekStart: "2027-01-11", bookable: true, reason: null, boardSlotsOpen: 3 },
    ]);
  });

  it("reads the account with the pilot credit that is on its way", () => {
    const account = toAccount({ advertiser: { id: "a1", name: "Co", status: "pending" }, role: "owner", wallet: { cashCents: 0, creditCents: 0 }, pendingPilotCreditCents: 25000 });
    expect(account).toMatchObject({ role: "owner", pendingPilotCreditCents: 25000, advertiser: { status: "pending" } });
  });

  it("reads members and open invitations, proposals and the company's own requests from their wrappers", () => {
    expect(toMembers({ members: [{ userId: "u1", email: "a@x.io", name: null, role: "owner" }], invites: [{ id: "i1", email: "b@x.io", role: "viewer" }] })).toEqual([
      { userId: "u1", email: "a@x.io", name: null, role: "owner", pending: false },
      { userId: "", email: "b@x.io", name: null, role: "viewer", pending: true },
    ]);
    expect(toProposals({ proposals: [{ id: "p1", title: "Cup", items: ["x"], priceCents: 30000, state: "sent" }] })).toMatchObject([{ id: "p1", priceCents: 30000, state: "sent" }]);
    expect(toLeads({ leads: [{ id: "l1", wants: ["cup"], budget: "b", notes: "n", stage: "proposal", createdAt: "2026-12-25T10:00:00Z" }] })).toEqual([
      { id: "l1", wants: ["cup"], budget: "b", notes: "n", stage: "proposal", createdAt: "2026-12-25T10:00:00Z" },
    ]);
  });
});

describe("reading API errors", () => {
  const error = (code: string, details: unknown) => new AdsApiError("m", 409, code, { code, message: "m", details, request_id: "r" });

  it("takes what an error adds from `details`", () => {
    expect(shortCentsOf(error("INSUFFICIENT_FUNDS", { shortCents: 12000 }))).toBe(12000);
    expect(newTotalCentsOf(error("PRICE_CHANGED", { totalCents: 30000 }))).toBe(30000);
    // Not from the top of the body, and never from something that is not an API error.
    expect(shortCentsOf(new AdsApiError("m", 409, "INSUFFICIENT_FUNDS", { code: "INSUFFICIENT_FUNDS", shortCents: 12000 }))).toBe(0);
    expect(shortCentsOf(new Error("x"))).toBe(0);
  });

  it("explains the business check instead of a bare refusal", () => {
    expect(errorText(error("ADVERTISER_NOT_VERIFIED", null), "fallback")).toMatch(/still checking your business/);
  });
});

describe("where sign-in returns to", () => {
  it("only ever goes to a path inside the site", () => {
    expect(safeNext("/app/billing")).toBe("/app/billing");
    expect(safeNext("/join?token=abc")).toBe("/join?token=abc");
    for (const bad of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "app"]) expect(safeNext(bad)).toBe("/app");
  });
});
