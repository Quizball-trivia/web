import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AdsApiError, adsApi } from "../api/adsApi";
import type { AdvertiserAccount, Billing, Campaign, Catalogue, Proposal, Quote } from "../api/adsTypes";
import { AppShell } from "../components/Shell";
import { AdsSiteProvider, useAdsMemory } from "../context";
import { BillingScreen } from "../screens/BillingScreen";
import { BuilderScreen } from "../screens/BuilderScreen";
import { CustomDealsScreen } from "../screens/CustomDealsScreen";
import { RulesScreen } from "../screens/RulesScreen";
import { PlacementsScreen } from "../screens/PlacementsScreen";
import { TeamScreen } from "../screens/TeamScreen";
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

describe("billing: money that moves", () => {
  afterEach(() => window.history.replaceState({}, "", "/"));

  it("re-reads the balance after a card payment until the payment shows", async () => {
    window.history.replaceState({}, "", "/ads-site/app/billing?topup=success");
    const card = { id: "t9", amountCents: 25000, method: "card" as const, reference: "", createdAt: "2026-12-26T10:00:00Z", paidAt: null };
    const before: Billing = { ...billing, topups: [{ ...card, status: "pending" }] };
    const after: Billing = { ...billing, wallet: { ...billing.wallet, cashCents: 39000 }, topups: [{ ...card, status: "paid" }] };
    let paid = false;
    vi.spyOn(adsApi, "billing").mockImplementation(async () => (paid ? after : before));
    const refresh = vi.fn(async () => {});
    renderWith({ ...signedIn, refresh }, <AppShell><BillingScreen /></AppShell>);
    expect(await screen.findByText(/Payment received\. We are adding it to your balance/)).toBeInTheDocument();
    // The address is cleaned so a reload does not replay the message.
    paid = true;
    expect(await screen.findByText(/is in your balance/, undefined, { timeout: 6000 })).toBeInTheDocument();
    expect(screen.getByText("$390")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  }, 10_000);

  it("says a cancelled card payment charged nothing", async () => {
    window.history.replaceState({}, "", "/ads-site/app/billing?topup=cancelled");
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    expect(await screen.findByText(/The card payment was not completed\. Nothing was charged/)).toBeInTheDocument();
  });

  it("cancels a bank transfer that is still waiting and re-reads the wallet", async () => {
    const cancel = vi.spyOn(adsApi, "cancelTopup").mockResolvedValue(undefined);
    const refresh = vi.fn(async () => {});
    renderWith({ ...signedIn, refresh }, <AppShell><BillingScreen /></AppShell>);
    fireEvent.click(await screen.findByRole("button", { name: /Cancel the transfer request of \$1,000, reference QBA-7F3K2M/ }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith("adv-1", "t1"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("shows the invoice details read-only to everyone but the owner", async () => {
    renderWith({ ...signedIn, account: { ...account, role: "billing" } }, <AppShell><BillingScreen /></AppShell>);
    expect(await screen.findByLabelText("Legal name")).toBeDisabled();
    expect(screen.getByLabelText("VAT or tax number")).toBeDisabled();
    expect(screen.getByText("Only the account owner can change these details.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save details" })).toBeNull();
  });

  it("reads a typed amount as dollars and refuses one it would have to guess", async () => {
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    fireEvent.click((await screen.findAllByRole("button", { name: "Add funds" }))[0]);
    const field = await screen.findByLabelText("Another amount, in US dollars");
    fireEvent.change(field, { target: { value: "50,00" } });
    expect(screen.getByRole("button", { name: "Pay $50 by card" })).toBeEnabled();
    fireEvent.change(field, { target: { value: "1,000" } });
    expect(screen.getByText(/Type the amount as dollars, like 50 or 50\.00/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay by card" })).toBeDisabled();
  });
});

describe("accepting a proposal", () => {
  const proposal: Proposal = { id: "p1", title: "The Lumo Cup", items: ["Weekend knockout"], priceCents: 10000, state: "sent", createdAt: null };

  it("asks first, naming the amount and the balance after", async () => {
    vi.spyOn(adsApi, "proposals").mockResolvedValue([proposal]);
    vi.spyOn(adsApi, "leads").mockResolvedValue([]);
    const accept = vi.spyOn(adsApi, "acceptProposal").mockResolvedValue(undefined);
    renderWith(signedIn, <CustomDealsScreen catalogue={null} />);
    fireEvent.click(await screen.findByRole("button", { name: "Accept and pay from balance" }));
    expect(accept).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog", { name: "Accept this proposal?" });
    expect(dialog.textContent).toContain("Balance now$140");
    expect(dialog.textContent).toContain("Balance after$40");
    fireEvent.click(screen.getByRole("button", { name: "Accept and pay $100" }));
    await waitFor(() => expect(accept).toHaveBeenCalledWith("p1"));
  });

  it("offers to add funds instead when the balance does not cover it", async () => {
    vi.spyOn(adsApi, "proposals").mockResolvedValue([{ ...proposal, priceCents: 150000 }]);
    vi.spyOn(adsApi, "leads").mockResolvedValue([]);
    renderWith(signedIn, <CustomDealsScreen catalogue={null} />);
    fireEvent.click(await screen.findByRole("button", { name: "Accept and pay from balance" }));
    const dialog = await screen.findByRole("dialog", { name: "Accept this proposal?" });
    expect(dialog.textContent).toContain("$1,360 short");
    expect(screen.queryByRole("button", { name: /Accept and pay \$/ })).toBeNull();
  });
});

describe("the published counting rule", () => {
  it("says what the game measures, including what it does not subtract yet", () => {
    renderWith(signedOut, <RulesScreen />);
    const page = document.body.textContent ?? "";
    for (const phrase of [
      "At least half of one of your board panels is on screen and faces the camera, within 55°",
      "together cover at least 1.5% of the game picture",
      "one continuous second. We check five times a second",
      "Counted once per game screen. A match and its search screen are separate screens",
      "are not subtracted in this version, so a board can count while it is partly covered",
      "screens left within five seconds count nothing",
      "test accounts are not filtered out separately",
      "It is not accredited",
      "Covered boards are the known gap",
    ]) expect(page).toContain(phrase);
    expect(page).not.toMatch(/after anything in front of it is taken away|once per person per match/);
  });
});

describe("what one person leaves in the browser", () => {
  function Probe() {
    const { draft, invite, forgetPerson } = useAdsMemory();
    return <button type="button" onClick={() => forgetPerson()}>{draft ? "draft" : "no draft"} / {invite ? "invite" : "no invite"}</button>;
  }

  it("is dropped on sign-out: the draft and the invite", async () => {
    window.sessionStorage.setItem("qb-ads-draft", JSON.stringify({ lines: [], markets: [], weeks: [] }));
    window.localStorage.setItem("qb-ads-invite", JSON.stringify({ slug: "lumo", company: "Lumo", market: "ge", creditCents: 10000, brand: null, at: 1 }));
    renderWith(signedOut, <Probe />);
    const button = await screen.findByRole("button", { name: "draft / invite" });
    fireEvent.click(button);
    expect(await screen.findByRole("button", { name: "no draft / no invite" })).toBeInTheDocument();
    expect(window.sessionStorage.getItem("qb-ads-draft")).toBeNull();
    expect(window.localStorage.getItem("qb-ads-invite")).toBeNull();
  });
});

describe("the team page of a company still being checked", () => {
  it("says invitations open after the business check and sends nothing", async () => {
    vi.spyOn(adsApi, "members").mockResolvedValue([{ userId: "u1", email: "ana@lumo.example", name: null, role: "owner", pending: false }]);
    const invite = vi.spyOn(adsApi, "inviteMember");
    renderWith(signedIn, <TeamScreen />);
    expect(await screen.findByText(/You can invite colleagues once we have checked your business/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invite" })).toBeDisabled();
    expect(screen.getByPlaceholderText("colleague@company.com")).toBeDisabled();
    expect(invite).not.toHaveBeenCalled();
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

  it("drops a placement the catalogue no longer sells from a kept draft", async () => {
    window.sessionStorage.setItem("qb-ads-draft", JSON.stringify({ ...draft, lines: [...draft.lines, { placementId: "daily", slots: 1 }] }));
    const quote = vi.spyOn(adsApi, "quote").mockResolvedValue(quoteOf(24000));
    renderWith(withStatus("active", 50000), <BuilderScreen />);
    // Back on the placements step, with only what is on sale.
    expect(await screen.findByRole("heading", { name: "Choose placements" })).toBeInTheDocument();
    expect(screen.queryByText("Daily game partner")).toBeNull();
    await waitFor(() => expect(quote).toHaveBeenCalled());
    expect(quote.mock.calls.at(-1)![1].lines).toEqual([{ placementId: "boards", slots: 1 }]);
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
    // The new price comes from the refusal itself, before the new quote is back.
    expect(await screen.findByText(/It was \$240 when you last saw it and is \$300 now/)).toBeInTheDocument();
    const confirm = await screen.findByRole("button", { name: "Confirm $300 and submit" });
    await waitFor(() => expect(confirm).toBeEnabled());
    fireEvent.click(confirm);
    await waitFor(() => expect(submit).toHaveBeenLastCalledWith("c9", 30000));
  });
});
