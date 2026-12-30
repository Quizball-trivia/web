import { describe, expect, it } from "vitest";
import { AdsApiError, errorText, isCampaignRuleError, shortCentsOf } from "../api/adsApi";
import { listUnder, toAccount, toCampaignDetail, toCatalogue, toLeads, toMembers, toProposals, toQuote, toReport } from "../api/normalize";
import { dayRangeYear, daysInclusive, isDay, rangeText, signedUsd, usd } from "../lib/format";
import { MAX_IMAGE_DATA_URL, fitImage, normaliseLink, parseDollars, safeNext } from "../lib/inputs";
import { redirectErrorText } from "../screens/SignInScreen";
import { companyFor } from "../metadata";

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
    expect(rangeText({ low: 7551.2, high: 10854.9 })).toBe("7,600–11,000");
    expect(rangeText(null)).toBe("–");
  });

  it("counts a campaign's days with both ends in, and knows a real day from a typed one", () => {
    expect(daysInclusive("2027-01-04", "2027-01-10")).toBe(7);
    expect(daysInclusive("2027-01-04", "2027-01-04")).toBe(1);
    expect(daysInclusive("2027-01-10", "2027-01-04")).toBe(0);
    expect(daysInclusive("", "2027-01-04")).toBe(0);
    expect(dayRangeYear("2026-12-28", "2027-01-10")).toBe("28 Dec – 10 Jan 2027");
    expect(isDay("2027-02-28")).toBe(true);
    for (const bad of ["2027-02-30", "2027-1-4", "04/01/2027", "", null, 20270104]) expect(isDay(bad)).toBe(false);
  });
});

describe("reading API answers", () => {
  it("refuses something that is not a catalogue", () => {
    expect(toCatalogue({ message: "Service unavailable" })).toBeNull();
    expect(toCatalogue(null)).toBeNull();
  });

  it("reads the catalogue's prices per 1,000 and its campaign limits", () => {
    const catalogue = toCatalogue({
      traffic: { asOf: "2026-12-25", visitors7: 1, visitors30: 2 }, markets: [{ code: "tr", name: "Türkiye", tier: 1, weekVisitors: 8030 }],
      placements: [{ id: "boards", name: "Stadium boards", kind: "board", mode: "self", cpmCents: { tr: 2400 }, weeklyImpressions: { tr: 10082 }, unitPrices: { tr: 24000 } }],
      loop: { slots: 8, seconds: 6, sponsorSlots: 6 },
      pricing: { minBudgetCents: 5000, maxBudgetCents: 5000000, minDays: 3, maxDays: 56, leadDays: 2, horizonDays: 90 },
      credits: { pilotDefaultCents: 10000, matchCapCents: 25000, validDays: 30 }, estimate: { low: 0.8, high: 1.15, inViewRate: 0.93 },
    });
    expect(catalogue?.placements[0]).toEqual({ id: "boards", name: "Stadium boards", kind: "board", mode: "self", cpmCents: { tr: 2400 }, weeklyImpressions: { tr: 10082 } });
    expect(catalogue?.pricing).toEqual({ minBudgetCents: 5000, maxBudgetCents: 5000000, minDays: 3, maxDays: 56, leadDays: 2, horizonDays: 90 });
  });

  it("reads a campaign exactly as the API sends it, and nothing else", () => {
    const detail = toCampaignDetail({
      campaign: { id: "c1", name: "A", status: "running", budgetCents: 50000, spentCents: 12345, creditCents: 10000, cashCents: 40000, startsOn: "2027-01-04", endsOn: "2027-01-17", impressions: 5144, plannedImpressions: 20833, blendedCpmCents: 2400 },
      lines: [{ id: "l1", placementId: "boards" }],
      creative: null,
      estimate: { impressions: { low: 16666, high: 20833 }, people: { low: 40, high: 60 }, plannedImpressions: 20833, expectedSpendCents: 38253, blendedCpmCents: 2400, limited: true, maxUsefulBudgetCents: 38300, days: 14 },
      cells: [{ placementId: "boards", market: "tr", cpmCents: 2400, budgetCents: 50000, plannedImpressions: 20833, impressions: 5144, spentCents: 12345 }, { market: "tr" }],
    });
    expect(detail.campaign).toMatchObject({ id: "c1", status: "running", budgetCents: 50000, spentCents: 12345, impressions: 5144, plannedImpressions: 20833, blendedCpmCents: 2400, startsOn: "2027-01-04", endsOn: "2027-01-17", lines: [{ placementId: "boards" }] });
    expect(detail.estimate).toEqual({ impressions: { low: 16666, high: 20833 }, people: { low: 40, high: 60 }, expectedSpendCents: 38253, limited: true });
    expect(detail.cells).toEqual([{ placementId: "boards", market: "tr", cpmCents: 2400, budgetCents: 50000, plannedImpressions: 20833, impressions: 5144, spentCents: 12345 }]);
    // A second spelling is not tried: a renamed field shows as a gap instead of being papered over.
    const old = toCampaignDetail({ campaign: { id: "c1", priceCents: 7000, budget_cents: 7000, starts_on: "2027-01-04", deliveredImpressions: 9 }, lines: [{ placement_id: "boards" }] });
    expect(old.campaign.budgetCents).toBe(0);
    expect(old.campaign.impressions).toBe(0);
    expect(old.campaign.startsOn).toBeNull();
    expect(old.lines).toEqual([]);
    expect(old.cells).toEqual([]);
  });

  it("reads a list from under its own key only", () => {
    expect(listUnder({ campaigns: [1] }, "campaigns")).toEqual([1]);
    expect(listUnder([1, 2], "campaigns")).toEqual([]);
    expect(listUnder({ items: [1] }, "campaigns")).toEqual([]);
  });

  it("reads a quote: the split of the budget, what the audience can use, the date limits and the problems", () => {
    const quote = toQuote({
      rows: [{ placementId: "boards", market: "tr", cpmCents: 2400, budgetCents: 50000, boughtImpressions: 20833, forecastImpressions: 18752, openImpressions: 15939.4, plannedImpressions: 15939 }],
      budgetCents: 50000, expectedSpendCents: 38253, limited: true, maxUsefulBudgetCents: 38300, blendedCpmCents: 2400, days: 14,
      impressions: { low: 12751, high: 15939 }, people: { low: 4400, high: 5500 },
      dates: { minStart: "2026-12-28", maxEnd: "2027-03-26", minDays: 3, maxDays: 56 },
      problems: [{ code: "NO_INVENTORY", message: "No audience", placementId: "tifo", market: "ge" }, { code: "BUDGET_TOO_LOW", message: "Too low" }, { message: "no code" }],
    });
    expect(quote).toMatchObject({ budgetCents: 50000, expectedSpendCents: 38253, limited: true, maxUsefulBudgetCents: 38300, blendedCpmCents: 2400, days: 14 });
    expect(quote.rows[0]).toEqual({ placementId: "boards", market: "tr", cpmCents: 2400, budgetCents: 50000, boughtImpressions: 20833, forecastImpressions: 18752, openImpressions: 15939.4, plannedImpressions: 15939 });
    expect(quote.dates).toEqual({ minStart: "2026-12-28", maxEnd: "2027-03-26", minDays: 3, maxDays: 56 });
    expect(quote.problems).toEqual([
      { code: "NO_INVENTORY", message: "No audience", placementId: "tifo", market: "ge" },
      { code: "BUDGET_TOO_LOW", message: "Too low", placementId: null, market: null },
    ]);
    // Only `true` means limited, and a quote without date limits says so instead of inventing them.
    expect(toQuote({ limited: "yes" })).toMatchObject({ limited: false, dates: null, rows: [], problems: [] });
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

describe("reading a report", () => {
  it("keeps the money, the pace and the spend of each country and placement", () => {
    const report = toReport({
      totals: { people: 2100, impressions: 5144 }, budgetCents: 50000, spentCents: 12345, remainingCents: 37655, effectiveCpmCents: 2400, plannedImpressions: 20833,
      pace: { expectedByNow: 5952, delivered: 5144, state: "on_track" }, daysElapsed: 4, daysTotal: 14, daily: [{ day: "2027-01-04", impressions: 1200, spendCents: 2880 }],
      byMarket: [{ key: "tr", impressions: 5144, spentCents: 12345, cpmCents: 2400 }], byPlacement: [{ key: "boards", impressions: 5144, spentCents: 12345, cpmCents: 2400 }],
    });
    expect(report).toMatchObject({ budgetCents: 50000, spentCents: 12345, remainingCents: 37655, effectiveCpmCents: 2400, plannedImpressions: 20833, totals: { people: 2100, impressions: 5144, clicks: 0 } });
    expect(report.daily).toEqual([{ day: "2027-01-04", impressions: 1200, shows: 0, secondsInView: 0, clicks: 0, spendCents: 2880 }]);
    expect(report.pace).toEqual({ expectedByNow: 5952, delivered: 5144, state: "on_track" });
    expect(report.byMarket).toEqual([{ key: "tr", impressions: 5144, spentCents: 12345, cpmCents: 2400 }]);
    // A pace word this site does not know is not shown as if it were one it does.
    expect(toReport({ pace: { state: "sprinting" } }).pace.state).toBe("not_started");
  });
});

describe("reading API errors", () => {
  const error = (code: string, details: unknown) => new AdsApiError("m", 409, code, { code, message: "m", details, request_id: "r" });

  it("takes what an error adds from `details`", () => {
    expect(shortCentsOf(error("INSUFFICIENT_FUNDS", { shortCents: 12000 }))).toBe(12000);
    // Not from the top of the body, and never from something that is not an API error.
    expect(shortCentsOf(new AdsApiError("m", 409, "INSUFFICIENT_FUNDS", { code: "INSUFFICIENT_FUNDS", shortCents: 12000 }))).toBe(0);
    expect(shortCentsOf(new Error("x"))).toBe(0);
  });

  it("knows the refusals a submit shares with a quote, and says nothing was held", () => {
    for (const code of ["BUDGET_TOO_LOW", "BUDGET_TOO_HIGH", "START_TOO_SOON", "END_TOO_FAR", "TOO_SHORT", "TOO_LONG", "NO_INVENTORY"]) {
      const refusal = new AdsApiError("m", 422, code, { code, message: "m", details: null });
      expect(isCampaignRuleError(refusal)).toBe(true);
      expect(errorText(refusal, "fallback")).toMatch(/Nothing was held\.$/);
    }
    expect(isCampaignRuleError(error("INSUFFICIENT_FUNDS", { shortCents: 1 }))).toBe(false);
  });

  it("explains the business check instead of a bare refusal", () => {
    expect(errorText(error("ADVERTISER_NOT_VERIFIED", null), "fallback")).toMatch(/still being verified/);
  });
});

describe("where sign-in returns to", () => {
  const ORIGIN = "https://adsmanager.quizball.io";

  it("keeps a path inside the site, with its query and fragment", () => {
    expect(safeNext("/app/billing", ORIGIN)).toBe("/app/billing");
    expect(safeNext("/join?token=abc", ORIGIN)).toBe("/join?token=abc");
    expect(safeNext("/app/campaigns/new?x=1#step", ORIGIN)).toBe("/app/campaigns/new?x=1#step");
    expect(safeNext("/app/../placements", ORIGIN)).toBe("/placements");
  });

  it.each([
    null, "", "app", "https://evil.example", "http://evil.example/app", "javascript:alert(1)",
    "//evil.example", "///evil.example", "/\\evil.example", "/\\/evil.example",
    // Browsers drop tabs and newlines inside an address, which turns these into //evil.example.
    "/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/ \t//evil.example",
    "/%09/evil.example", "/%0a/evil.example", "/%0D/evil.example", "/%5Cevil.example", "/%2F/evil.example",
    "/app\u0000", "/%E0%A4%A",
  ])("sends %j to the ads manager instead", (bad) => {
    expect(safeNext(bad, ORIGIN)).toBe("/app");
  });
});

describe("links people type", () => {
  it("adds https:// when no scheme was typed and leaves a full address alone", () => {
    expect(normaliseLink("yourbrand.com")).toEqual({ url: "https://yourbrand.com", error: null });
    expect(normaliseLink("  yourbrand.com/offer?x=1 ")).toEqual({ url: "https://yourbrand.com/offer?x=1", error: null });
    expect(normaliseLink("http://shop.example/a")).toEqual({ url: "http://shop.example/a", error: null });
    expect(normaliseLink("HTTPS://Shop.Example")).toEqual({ url: "https://shop.example", error: null });
    expect(normaliseLink("")).toEqual({ url: "", error: null });
  });

  it.each(["not a link", "yourbrand", "javascript:alert(1)", "ftp://files.example", "mailto:a@b.example", "https://", "user:pw@evil.example"])("refuses %j", (bad) => {
    expect(normaliseLink(bad).error).toMatch(/web address/);
  });
});

describe("dollar amounts people type", () => {
  it("reads 50, 50.00 and 50,00 as fifty dollars", () => {
    for (const typed of ["50", "50.00", "50,00", " $50 ", "50.0"]) expect(parseDollars(typed)).toBe(5000);
    expect(parseDollars("1250.5")).toBe(125050);
    expect(parseDollars("0,99")).toBe(99);
  });

  it.each(["1,000", "1.000", "1,000.00", "1.000,50", "50.5.0", "50,000", "fifty", "", "-50", "5e3", "50 000"])("refuses %j rather than guess", (bad) => {
    expect(parseDollars(bad)).toBeNull();
  });
});

describe("fitting a picture under the upload limit", () => {
  const dataUrl = (type: string, length: number) => `data:${type};base64,`.padEnd(length, "A");

  it("keeps a small PNG as it is", () => {
    expect(fitImage(({ type }) => dataUrl(type, 400_000))).toMatch(/^data:image\/png/);
  });

  it("moves to WebP or JPEG, then to a smaller size, when the PNG is too big", () => {
    const sizes: Record<string, number> = { "image/png": 6_000_000, "image/webp": 1_200_000, "image/jpeg": 1_500_000 };
    expect(fitImage(({ type }) => dataUrl(type, sizes[type]))).toMatch(/^data:image\/webp/);
    // A browser that cannot write WebP answers with a PNG: that answer is not taken for WebP.
    expect(fitImage(({ type }) => (type === "image/webp" ? dataUrl("image/png", 100) : dataUrl(type, sizes[type])))).toMatch(/^data:image\/jpeg/);
    const scales: number[] = [];
    const out = fitImage(({ type, scale }) => { scales.push(scale); return dataUrl(type, 4_000_000 * scale * scale); });
    expect(out).not.toBeNull();
    expect(out!.length).toBeLessThanOrEqual(MAX_IMAGE_DATA_URL);
    expect(Math.min(...scales)).toBeLessThan(1);
  });

  it("gives up with nothing when no form fits, so the form can say so at once", () => {
    expect(fitImage(({ type }) => dataUrl(type, 9_000_000))).toBeNull();
  });
});

describe("a sign-in error in the address", () => {
  const params = (query: string) => new URLSearchParams(query);
  it("is never shown word for word", () => {
    const text = redirectErrorText(params("error=server_error&error_description=%3Cb%3EYour+account+is+locked.+Call+555-0100%3C%2Fb%3E"));
    expect(text).toBe("The sign-in did not go through. Try again.");
    expect(redirectErrorText(params("error_description=Call+555-0100"))).toBe("The sign-in did not go through. Try again.");
  });
  it("uses our own words for the errors we know", () => {
    expect(redirectErrorText(params("error=access_denied&error_code=otp_expired&error_description=x"))).toMatch(/email link has run out/);
    expect(redirectErrorText(params("error=access_denied"))).toMatch(/not completed/);
    expect(redirectErrorText(params("next=/app"))).toBeNull();
  });
});

describe("the company named in the footer", () => {
  it("is Quizball LLC in Georgia and Quizball Inc. everywhere else", () => {
    expect(companyFor("GE")).toBe("Quizball LLC");
    expect(companyFor("ge")).toBe("Quizball LLC");
    expect(companyFor("US")).toBe("Quizball Inc.");
    expect(companyFor(null)).toBe("Quizball Inc.");
  });
});
