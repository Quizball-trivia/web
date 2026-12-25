import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AdsApiError, adsApi } from "../api/adsApi";
import type { AdvertiserAccount, Billing, Campaign, Catalogue, Quote } from "../api/adsTypes";
import { AppShell } from "../components/Shell";
import { AdsSiteProvider } from "../context";
import { BillingScreen } from "../screens/BillingScreen";
import { BuilderScreen } from "../screens/BuilderScreen";
import { PlacementsScreen } from "../screens/PlacementsScreen";
import { AdsSessionContext, type AdsSession } from "../session";

vi.mock("next/navigation", () => ({
  usePathname: () => "/ads-site/app/billing",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const account: AdvertiserAccount = {
  advertiser: { id: "adv-1", name: "Lumo Mobile", country: "GE", industry: "telecom", website: null, taxId: null, status: "pending" },
  role: "owner",
  wallet: { cashCents: 14000, creditCents: 0, creditExpiresOn: null, matchCapCents: 25000, matchUsedCents: 0 },
  pendingPilotCreditCents: 25000,
};
const billing: Billing = {
  wallet: account.wallet,
  ledger: [{ id: "l1", kind: "topup", cashCents: 14000, creditCents: 0, note: "Card", campaignId: null, createdAt: "2026-12-20T10:00:00Z" }],
  topups: [{ id: "t1", amountCents: 100000, method: "bank", status: "pending", reference: "QBA-7F3K2M", createdAt: "2026-12-24T10:00:00Z", paidAt: null }],
};

const signedOut: AdsSession = {
  status: "signed-out", user: null, advertisers: [], account: null, error: null,
  retry: () => {}, selectAdvertiser: () => {}, refresh: async () => {}, signOut: async () => {},
};
const signedIn: AdsSession = {
  ...signedOut, status: "ready", user: { id: "u1", email: "ana@lumo.example" },
  advertisers: [{ id: "adv-1", name: "Lumo Mobile", status: "pending", role: "owner" }], account,
};

/** Any screen can be rendered with a session of the test's choosing: no sign-in, no bypass in the shipped code. */
function renderWith(session: AdsSession, ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdsSiteProvider base="/ads-site" staging={false}>
        <AdsSessionContext.Provider value={session}>{ui}</AdsSessionContext.Provider>
      </AdsSiteProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.spyOn(adsApi, "catalogue").mockRejectedValue(new AdsApiError("down", 0, "NETWORK", null));
  vi.spyOn(adsApi, "campaigns").mockResolvedValue([]);
  vi.spyOn(adsApi, "proposals").mockResolvedValue([]);
  vi.spyOn(adsApi, "billing").mockResolvedValue(billing);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("public pages without the API", () => {
  it("keeps the page and says the numbers are unavailable", async () => {
    renderWith(signedOut, <PlacementsScreen catalogue={null} />);
    expect(screen.getByRole("heading", { name: "Placements and prices" })).toBeInTheDocument();
    expect(screen.getByText(/Numbers are unavailable right now/)).toBeInTheDocument();
    // The custom deals are words, not numbers: they still show.
    expect(screen.getByText("Sponsored cup")).toBeInTheDocument();
    expect(screen.queryByText(/\$\d/)).toBeNull();
  });
});

describe("billing, signed in", () => {
  it("shows cents as dollars, the pending account and the bank transfer being waited for", async () => {
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    expect(await screen.findByText("QBA-7F3K2M")).toBeInTheDocument();
    expect(screen.getAllByText("$140").length).toBeGreaterThan(0);
    // The pilot credit is not in the wallet yet, but its size is said: in the side bar and on the credit tile.
    expect(screen.getByText(/\$250 pilot credit arriving after the business check/)).toBeInTheDocument();
    expect(screen.getByText(/arriving after the business check, usually the same working day/)).toBeInTheDocument();
    expect(screen.getByText(/We email the invoice with our bank details within one working day/)).toBeInTheDocument();
    expect(screen.getByText("+$140")).toBeInTheDocument();
    expect(screen.getByText(/dollar for dollar/).textContent).toContain("$250");
  });

  it("offers a bank transfer when card payments are unavailable", async () => {
    const topup = vi.spyOn(adsApi, "topup").mockImplementation(async (_aid, amountCents, method) => {
      if (method === "card") throw new AdsApiError("Card payments are not configured", 503, "CARD_UNAVAILABLE", { code: "CARD_UNAVAILABLE", message: "x", details: null });
      return { topup: { id: "t2", amountCents, method, status: "pending", reference: "QBA-AB12CD", createdAt: null, paidAt: null }, checkoutUrl: null };
    });
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    fireEvent.click((await screen.findAllByRole("button", { name: "Add funds" }))[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Pay $250 by card" }));
    expect(await screen.findByText(/You can pay by bank transfer instead/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Get the reference for $250" }));
    expect(await screen.findByText("QBA-AB12CD")).toBeInTheDocument();
    // Honest about what happens next: a person sends the invoice, nothing is charged, the balance follows the money.
    expect(screen.getByText(/Nothing has been charged/)).toBeInTheDocument();
    expect(screen.getByText(/emails the invoice with our bank details to ana@lumo.example within one working day/)).toBeInTheDocument();
    expect(screen.getByText(/balance is added when the transfer arrives\. Until then/)).toBeInTheDocument();
    await waitFor(() => expect(topup).toHaveBeenLastCalledWith("adv-1", 25000, "bank"));
  });
});

describe("the last step of the campaign builder", () => {
  const catalogue: Catalogue = {
    traffic: { asOf: "2026-12-25", visitors7: 1, visitors30: 1, views7: 1, views30: 1, perDay: 1, viewsPerDay: 1, daily: [], countries: [] },
    markets: [{ code: "tr", name: "Türkiye", tier: 1, weekVisitors: 8030 }],
    placements: [{ id: "boards", name: "Stadium boards", kind: "board", mode: "self", capacity: 8, unitPrices: { tr: 24000 }, weeklyImpressions: { tr: 10082 } }],
    loop: { slots: 8, seconds: 6 },
    shares: [{ slots: 1, mult: 1 }],
    pricing: { minCents: 4000, roundCents: 500, multiMarketMin: 5, multiMarketDiscount: 0.15 },
    credits: { pilotDefaultCents: 10000, matchCapCents: 25000, validDays: 30 },
    estimate: { low: 0.8, high: 1.15, inViewRate: 0.93 },
  };
  const WEEK = "2027-01-11";
  const quoteOf = (totalCents: number): Quote => ({
    rows: [{ placementId: "boards", slots: 1, market: "tr", weekPriceCents: totalCents, totalCents, impressions: 8500, people: 2900, hours: 112 }],
    grossCents: totalCents, discountCents: 0, totalCents, impressions: { low: 6800, high: 9800 }, people: { low: 2300, high: 3400 }, hours: { low: 90, high: 129 },
    promiseImpressions: 6800, cpmCents: 2800, weeks: [{ weekStart: WEEK, bookable: true, reason: null, boardSlotsOpen: 8 }],
  });
  const saved = { id: "c9" } as Campaign;
  const draft = {
    campaignId: null, name: "Winter boards", goal: "seen", lines: [{ placementId: "boards", slots: 1 }], markets: ["tr"], weeks: [WEEK],
    creative: { text: "LUMO", line: "", bg: "#E4002B", fg: "#FFFFFF", imageUrl: null }, creativeId: "cr1", card: { headline: "", line: "", code: "", url: "" }, agree: true, step: 4,
  };
  const withStatus = (status: "pending" | "active", creditCents: number): AdsSession => ({
    ...signedIn,
    account: { ...account, advertiser: { ...account.advertiser, status }, wallet: { ...account.wallet, cashCents: 0, creditCents }, pendingPilotCreditCents: status === "pending" ? 25000 : 0 },
  });

  beforeEach(() => {
    window.sessionStorage.setItem("qb-ads-draft", JSON.stringify(draft));
    vi.spyOn(adsApi, "catalogue").mockResolvedValue(catalogue);
    vi.spyOn(adsApi, "creatives").mockResolvedValue([]);
    vi.spyOn(adsApi, "createCampaign").mockResolvedValue(saved);
    vi.spyOn(adsApi, "updateCampaign").mockResolvedValue(saved);
  });
  afterEach(() => window.sessionStorage.clear());

  it("lets a company that is still being checked save the draft, and says why it cannot submit yet", async () => {
    vi.spyOn(adsApi, "quote").mockResolvedValue(quoteOf(24000));
    const submit = vi.spyOn(adsApi, "submitCampaign");
    renderWith(withStatus("pending", 0), <BuilderScreen />);
    expect(await screen.findByText(/One step before you can submit: our business check/)).toBeInTheDocument();
    // The numbers are all there to look at.
    expect(await screen.findByText("Est. impressions a week")).toBeInTheDocument();
    expect(screen.getByText(/The rows show one week\. Over the whole campaign: 6,800 – 9,800 viewable impressions/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit for review" })).toBeDisabled();
    expect(screen.getByText(/Submit opens when the business check is done/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save the draft" }));
    await waitFor(() => expect(adsApi.createCampaign).toHaveBeenCalledWith("adv-1", expect.objectContaining({ name: "Winter boards", weeks: [WEEK], creativeId: "cr1" })));
    expect(await screen.findByText(/Draft saved\. It waits under Campaigns until your business is checked/)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("sends the price it showed and asks again when the price has moved", async () => {
    const quote = vi.spyOn(adsApi, "quote").mockResolvedValue(quoteOf(24000));
    const submit = vi.spyOn(adsApi, "submitCampaign").mockImplementation(async (_cid, expected) => {
      if (expected === 24000) throw new AdsApiError("The price has changed", 409, "PRICE_CHANGED", { code: "PRICE_CHANGED", message: "x", details: { totalCents: 30000 } });
      return saved;
    });
    renderWith(withStatus("active", 50000), <BuilderScreen />);
    const button = await screen.findByRole("button", { name: "Submit for review" });
    await waitFor(() => expect(button).toBeEnabled());
    quote.mockResolvedValue(quoteOf(30000));
    fireEvent.click(button);
    await waitFor(() => expect(submit).toHaveBeenCalledWith("c9", 24000));
    // Nothing went through: the new price is shown and has to be confirmed.
    const confirm = await screen.findByRole("button", { name: "Confirm $300 and submit" });
    expect(screen.getByText(/It was \$240 when you last saw it and is \$300 now/)).toBeInTheDocument();
    fireEvent.click(confirm);
    await waitFor(() => expect(submit).toHaveBeenLastCalledWith("c9", 30000));
  });
});
