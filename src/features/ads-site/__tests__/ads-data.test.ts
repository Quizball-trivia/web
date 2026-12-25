import { describe, expect, it } from "vitest";
import { AdsApiError, errorText, newTotalCentsOf, shortCentsOf } from "../api/adsApi";
import { listUnder, toAccount, toCampaignDetail, toCatalogue, toLeads, toMembers, toProposals, toQuote, toReport } from "../api/normalize";
import { rangeText, signedUsd, upcomingMondays, usd, weekLabel } from "../lib/format";
import { MAX_IMAGE_DATA_URL, fitImage, normaliseLink, parseDollars, safeNext } from "../lib/inputs";
import { redirectErrorText } from "../screens/SignInScreen";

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

describe("reading a report", () => {
  it("keeps the paused time and the promise it leaves", () => {
    const report = toReport({ totals: { people: 2, impressions: 2 }, promiseImpressions: 6844, pausedSeconds: 432000, promiseDueImpressions: 1955, daysElapsed: 7, daysTotal: 7, daily: [] });
    expect(report).toMatchObject({ promiseImpressions: 6844, pausedSeconds: 432000, promiseDueImpressions: 1955, totals: { people: 2, impressions: 2, clicks: 0 } });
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
