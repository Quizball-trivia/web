import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AdsApiError, adsApi } from "../api/adsApi";
import type { AdvertiserAccount, Billing, Campaign, CampaignDetail, Catalogue, Proposal, Quote, Report } from "../api/adsTypes";
import { GameMock } from "../components/GameMock";
import { OptionalPart } from "../components/OptionalPart";
import { StageBox } from "../components/Stage";
import { AreaChart } from "../components/ui";
import { AppShell } from "../components/Shell";
import { AdsSiteProvider, useAdsMemory } from "../context";
import { BillingScreen } from "../screens/BillingScreen";
import { BuilderScreen } from "../screens/BuilderScreen";
import { CampaignScreen } from "../screens/CampaignScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { OverviewScreen } from "../screens/OverviewScreen";
import { addDays, isoDay } from "../lib/format";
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
  ledger: [
    { id: "l1", kind: "topup", cashCents: 14000, creditCents: 0, note: "Card", campaignId: null, createdAt: "2026-12-20T10:00:00Z" },
    { id: "l2", kind: "hold", cashCents: -50000, creditCents: 0, note: "Budget held: Winter boards", campaignId: "c1", createdAt: "2026-12-21T10:00:00Z" },
    { id: "l3", kind: "release", cashCents: 11747, creditCents: 0, note: "Unspent budget returned: Winter boards", campaignId: "c1", createdAt: "2026-12-22T10:00:00Z" },
  ],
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
  // jsdom has no media queries; the stadium preview asks for "prefers-reduced-motion" and gets "reduce": no 3D in tests.
  window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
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

const catalogue: Catalogue = {
  traffic: { asOf: "2026-12-25", visitors7: 53168, visitors30: 143578, views7: 805095, views30: 2045362, perDay: 7595, viewsPerDay: 115013, daily: [], countries: [] },
  markets: [{ code: "gb", name: "United Kingdom", tier: 0, weekVisitors: 4004 }, { code: "tr", name: "Türkiye", tier: 1, weekVisitors: 8030 }, { code: "br", name: "Brazil", tier: 2, weekVisitors: 5580 }],
  placements: [
    { id: "boards", name: "Stadium boards", kind: "board", mode: "self", cpmCents: { gb: 3200, tr: 2400, br: 1400 }, weeklyImpressions: { gb: 5033, tr: 10082, br: 7006 } },
    { id: "home", name: "Home billboard", kind: "card", mode: "self", cpmCents: { gb: 1000, tr: 700, br: 400 }, weeklyImpressions: { gb: 2500, tr: 5000, br: 3500 } },
  ],
  loop: { slots: 8, seconds: 6 },
  pricing: { minBudgetCents: 5000, maxBudgetCents: 5000000, minDays: 3, maxDays: 56, leadDays: 2, horizonDays: 90 },
  credits: { pilotDefaultCents: 10000, matchCapCents: 25000, validDays: 30 },
  estimate: { low: 0.8, high: 1.15, inViewRate: 0.93 },
};

describe("public prices", () => {
  it("lists every placement's price per 1,000 by country, dearest first, with no weekly price anywhere", () => {
    renderWith(signedOut, <PlacementsScreen catalogue={catalogue} />);
    const card = screen.getByRole("table", { name: "Stadium boards: price per 1,000 viewable impressions by country" });
    const rows = Array.from(card.querySelectorAll("tbody tr")).map((row) => row.textContent);
    expect(rows).toEqual(["United Kingdomabout 4,700$32", "Türkiyeabout 9,400$24", "Brazilabout 6,500$14"]);
    expect(screen.getAllByText(/You are charged only for impressions that were counted\. Unspent budget is returned to your balance\./).length).toBeGreaterThan(0);
    expect(screen.getByText("minimum campaign budget").previousSibling?.textContent).toBe("$50");
    expect(document.body.textContent).not.toMatch(/slot|share of|a week in one country|promise|shortfall/i);
  });

  it("opens the home page on the lowest price of the stadium boards and works out what a budget buys", () => {
    renderWith(signedOut, <HomeScreen catalogue={catalogue} />);
    expect(screen.getByText(/pay only for viewable impressions\s*, from \$14 per 1,000/)).toBeInTheDocument();
    // $500 in Türkiye (the biggest audience) on the boards at $24 per 1,000.
    const result = screen.getByText("Estimate · Stadium boards · Türkiye").parentElement!;
    expect(result.textContent).toContain("about 21,000");
    expect(result.textContent).toContain("Price per 1,000 in Türkiye$24");
    expect(result.textContent).toContain("about 16 days");
    // The headline carries the brand as it is typed, and the sample report says it is an example.
    fireEvent.change(screen.getByLabelText("Brand name"), { target: { value: "Lumo" } });
    expect(screen.getByRole("heading", { level: 1, name: "Put Lumo pitchside." })).toBeInTheDocument();
    expect(screen.getByText("Example data")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Country"), { target: { value: "br" } });
    fireEvent.change(screen.getByLabelText("Budget, in US dollars"), { target: { value: "100" } });
    expect(result.textContent).toContain("about 7,100");
    fireEvent.change(screen.getByLabelText("Budget, in US dollars"), { target: { value: "20" } });
    expect(screen.getByText("Campaign budgets start at $50.")).toBeInTheDocument();
    expect(result.textContent).not.toMatch(/about \d/);
  });
});

describe("billing, signed in", () => {
  it("shows cents as dollars, the pending account and the bank transfer being waited for", async () => {
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    expect(await screen.findByText("QBA-7F3K2M")).toBeInTheDocument();
    expect(screen.getAllByText("$140.00").length).toBeGreaterThan(0);
    // The pilot credit is not in the wallet yet, but its size is said: in the side bar and on the credit tile.
    expect(screen.getByText(/\$250 pilot credit once your business is verified/)).toBeInTheDocument();
    expect(screen.getByText(/added once the business is verified, usually the same working day/)).toBeInTheDocument();
    expect(screen.getByText(/We email the invoice with our bank details within one working day/)).toBeInTheDocument();
    expect(screen.getByText("+$140.00")).toBeInTheDocument();
    expect(screen.getByText(/dollar for dollar/).textContent).toContain("$250");
  });

  it("names a held budget and the unspent part coming back", async () => {
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    const rows = Array.from((await screen.findByText("+$117.47")).closest("tbody")!.querySelectorAll("tr")).map((row) => row.children[1].textContent);
    // The API's own notes are read once: not "Budget held · Budget held: Winter boards".
    expect(rows).toEqual(["Unspent budget returned · Winter boards", "Budget held · Winter boards", "Top-up · Card"]);
    expect(screen.getByText("−$500.00")).toBeInTheDocument();
    expect(screen.getByText("+$117.47")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/shortfall|promise/i);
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
    expect(screen.getByText("$390.00")).toBeInTheDocument();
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

describe("a balance below zero, after a returned card payment", () => {
  const owing: AdsSession = { ...signedIn, account: { ...account, advertiser: { ...account.advertiser, status: "active" }, wallet: { ...account.wallet, cashCents: -10547, creditCents: 20000 }, pendingPilotCreditCents: 0 } };

  it("is called owed in the side bar and on the billing page, not refundable", async () => {
    vi.spyOn(adsApi, "billing").mockResolvedValue({ ...billing, wallet: owing.account!.wallet });
    renderWith(owing, <AppShell><BillingScreen /></AppShell>);
    expect(await screen.findByText("Owed for a returned card payment. Your next top-up covers it first.")).toBeInTheDocument();
    expect(screen.queryByText("Refundable on request")).toBeNull();
    expect(screen.getByText("$105.47 owed for a returned payment · $200 ad credit")).toBeInTheDocument();
  });

  it("blocks a proposal that the ad credit alone would cover, as the server does", async () => {
    vi.spyOn(adsApi, "proposals").mockResolvedValue([{ id: "p1", title: "The Lumo Cup", items: ["Weekend knockout"], priceCents: 7000, state: "sent", createdAt: null }]);
    vi.spyOn(adsApi, "leads").mockResolvedValue([]);
    renderWith(owing, <CustomDealsScreen catalogue={null} />);
    fireEvent.click(await screen.findByRole("button", { name: "Accept and pay from balance" }));
    expect((await screen.findByRole("dialog", { name: "Accept this proposal?" })).textContent).toContain("You owe $105.47 for a returned card payment, so you are $105.47 short.");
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
      "not accredited by an independent body",
      "Known limitations",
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

  function Brand({ since }: { since?: number }) {
    const { brand, setBrand, forgetPerson } = useAdsMemory();
    return (
      <>
        <p>brand: {brand.text || "none"}</p>
        <button type="button" onClick={() => setBrand({ ...brand, text: "Visitor" }, true)}>visitor</button>
        <button type="button" onClick={() => setBrand({ ...brand, text: "Campaign" })}>campaign</button>
        <button type="button" onClick={() => forgetPerson(since)}>forget</button>
      </>
    );
  }

  it("drops the brand of the last company, on sign-out and when someone else signs in", async () => {
    window.localStorage.setItem("qb-ads-brand", JSON.stringify({ text: "Lumo", line: "", bg: "#FFFFFF", fg: "#0B1430", imageUrl: null }));
    const first = renderWith(signedOut, <Brand />);
    expect(await screen.findByText("brand: Lumo")).toBeInTheDocument();
    fireEvent.click(screen.getByText("forget"));
    expect(await screen.findByText("brand: none")).toBeInTheDocument();
    expect(window.localStorage.getItem("qb-ads-brand")).toBeNull();
    expect(window.sessionStorage.getItem("qb-ads-brand")).toBeNull();
    first.unmount();
    renderWith(signedOut, <Brand since={1} />);
    fireEvent.click(await screen.findByText("campaign"));
    fireEvent.click(screen.getByText("forget"));
    expect(await screen.findByText("brand: none")).toBeInTheDocument();
  });

  it("keeps a brand typed on the home page since the last person, also after a reload", async () => {
    const first = renderWith(signedOut, <Brand />);
    fireEvent.click(await screen.findByText("visitor"));
    first.unmount();
    renderWith(signedOut, <Brand since={1} />);
    expect(await screen.findByText("brand: Visitor")).toBeInTheDocument();
    fireEvent.click(screen.getByText("forget"));
    expect(await screen.findByText("brand: Visitor")).toBeInTheDocument();
    window.localStorage.removeItem("qb-ads-brand");
    window.sessionStorage.removeItem("qb-ads-brand");
  });
});

describe("the team page of a company still being checked", () => {
  it("says invitations open after the business check and sends nothing", async () => {
    vi.spyOn(adsApi, "members").mockResolvedValue([{ userId: "u1", email: "ana@lumo.example", name: null, role: "owner", pending: false }]);
    const invite = vi.spyOn(adsApi, "inviteMember");
    renderWith(signedIn, <TeamScreen />);
    expect(await screen.findByText(/You can invite colleagues once we have verified your business/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invitation" })).toBeDisabled();
    expect(screen.getByPlaceholderText("colleague@company.com")).toBeDisabled();
    expect(invite).not.toHaveBeenCalled();
  });
});

describe("the campaign builder", () => {
  const TODAY = isoDay(new Date());
  const START = addDays(TODAY, 10), END = addDays(TODAY, 23);
  const DATES = { minStart: addDays(TODAY, 2), maxEnd: addDays(TODAY, 90), minDays: 3, maxDays: 56 };
  const quoteOf = (budgetCents: number, extra: Partial<Quote> = {}): Quote => {
    const planned = Math.floor((budgetCents * 1000) / 2400);
    return {
      rows: [{ placementId: "boards", market: "tr", cpmCents: 2400, budgetCents, boughtImpressions: planned, forecastImpressions: 18752, openImpressions: 15939, plannedImpressions: planned }],
      budgetCents, expectedSpendCents: Math.floor((planned * 2400) / 1000), limited: false, maxUsefulBudgetCents: 38300, blendedCpmCents: 2400, days: 14,
      impressions: { low: Math.floor(planned * 0.8), high: planned }, people: { low: 2300, high: 3400 }, dates: DATES, problems: [], ...extra,
    };
  };
  const saved = { id: "c9" } as Campaign;
  const draft = {
    campaignId: null, name: "Winter boards", goal: "seen", lines: [{ placementId: "boards" }], markets: ["tr"], startsOn: START, endsOn: END, budgetCents: 25000,
    creative: { text: "LUMO", line: "", bg: "#E4002B", fg: "#FFFFFF", imageUrl: null }, creativeId: "cr1", card: { headline: "", line: "", code: "", url: "" }, agree: true, step: 5,
  };
  const withStatus = (status: "pending" | "active", creditCents: number, cashCents = 0): AdsSession => ({
    ...signedIn,
    account: { ...account, advertiser: { ...account.advertiser, status }, wallet: { ...account.wallet, cashCents, creditCents }, pendingPilotCreditCents: status === "pending" ? 25000 : 0 },
  });
  const store = (value: unknown) => window.sessionStorage.setItem("qb-ads-draft", JSON.stringify(value));
  const SLOW = { timeout: 4000 };

  beforeEach(() => {
    store(draft);
    vi.spyOn(adsApi, "catalogue").mockResolvedValue(catalogue);
    vi.spyOn(adsApi, "creatives").mockResolvedValue([]);
    vi.spyOn(adsApi, "createCampaign").mockResolvedValue(saved);
    vi.spyOn(adsApi, "updateCampaign").mockResolvedValue(saved);
  });
  afterEach(() => window.sessionStorage.clear());

  it("lets a company that is still being checked save the draft, and says why it cannot submit yet", async () => {
    vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    const submit = vi.spyOn(adsApi, "submitCampaign");
    renderWith(withStatus("pending", 0), <BuilderScreen />);
    expect(await screen.findByText(/Your business is being verified/)).toBeInTheDocument();
    // The numbers are all there to look at.
    expect(await screen.findByText("Est. viewable impressions", undefined, SLOW)).toBeInTheDocument();
    expect(screen.getByText(/Estimates for the whole campaign: 8,300–10,000 viewable impressions, 2,300–3,400 people reached/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit for review" })).toBeDisabled();
    expect(screen.getByText(/Available once your business is verified/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save the draft" }));
    await waitFor(() => expect(adsApi.createCampaign).toHaveBeenCalledWith("adv-1", expect.objectContaining({
      name: "Winter boards", lines: [{ placementId: "boards" }], markets: ["tr"], startsOn: START, endsOn: END, budgetCents: 25000, creativeId: "cr1",
    })));
    expect(vi.mocked(adsApi.createCampaign).mock.calls[0][1]).not.toHaveProperty("weeks");
    expect(await screen.findByText(/Draft saved\. You can submit it from Campaigns once your business is verified/)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("starts from the budget and country estimated on the home page, in place of an older draft", async () => {
    window.localStorage.clear();
    const home = renderWith(signedOut, <HomeScreen catalogue={catalogue} />);
    // A budget that cannot run does not start a plan.
    fireEvent.change(screen.getByLabelText("Budget, in US dollars"), { target: { value: "5" } });
    expect(screen.getByRole("button", { name: "Plan this campaign" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Budget, in US dollars"), { target: { value: "750" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Country" }), { target: { value: "br" } });
    const plan = screen.getByRole("link", { name: "Plan this campaign" });
    // Opening the account comes back to the builder, not to the overview.
    expect(plan).toHaveAttribute("href", "/ads-site/signin?mode=signup&next=%2Fapp%2Fcampaigns%2Fnew");
    fireEvent.click(plan);
    home.unmount();
    const quote = vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    renderWith(withStatus("active", 100000), <BuilderScreen />);
    expect(await screen.findByRole("heading", { name: "Countries" })).toBeInTheDocument();
    await waitFor(() => expect(quote).toHaveBeenCalled(), SLOW);
    expect(quote.mock.calls.at(-1)![1]).toMatchObject({ lines: [{ placementId: "boards" }], markets: ["br"], budgetCents: 75000 });
    // As long as the estimate said it takes, up to the 56 days a campaign may run.
    expect(quote.mock.calls.at(-1)![1]).toMatchObject({ startsOn: addDays(TODAY, 2), endsOn: addDays(TODAY, 57) });
    // Used once: the draft holds it from here.
    expect(window.localStorage.getItem("qb-ads-plan")).toBeNull();
  });

  it("leaves a newer plan from another tab alone when it uses its own", async () => {
    window.sessionStorage.clear();
    const plan = { placementId: "boards", market: "br", budgetCents: 75000, days: null, at: Date.now() - 1000 };
    window.localStorage.setItem("qb-ads-plan", JSON.stringify(plan));
    vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    // The other tab stores its plan while this one is still loading the prices.
    vi.mocked(adsApi.catalogue).mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      window.localStorage.setItem("qb-ads-plan", JSON.stringify({ ...plan, market: "gb", at: plan.at + 500 }));
      return catalogue;
    });
    renderWith(withStatus("active", 100000), <BuilderScreen />);
    expect(await screen.findByRole("heading", { name: "Countries" })).toBeInTheDocument();
    expect(JSON.parse(window.sessionStorage.getItem("qb-ads-draft")!).markets).toEqual(["br"]);
    expect(JSON.parse(window.localStorage.getItem("qb-ads-plan")!).market).toBe("gb");
    window.localStorage.clear();
  });

  it("drops a placement the catalogue no longer sells from a kept draft", async () => {
    store({ ...draft, lines: [...draft.lines, { placementId: "daily" }] });
    const quote = vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    renderWith(withStatus("active", 50000), <BuilderScreen />);
    // Back on the placements step, with only what is on sale.
    expect(await screen.findByRole("heading", { name: "Choose placements" })).toBeInTheDocument();
    expect(screen.queryByText("Daily game partner")).toBeNull();
    await waitFor(() => expect(quote).toHaveBeenCalled(), SLOW);
    expect(quote.mock.calls.at(-1)![1]).toEqual({ lines: [{ placementId: "boards" }], markets: ["tr"], startsOn: START, endsOn: END, budgetCents: 25000 });
  });

  it("opens a draft kept from the weekly-price version instead of crashing on it", async () => {
    store({ campaignId: null, name: "", goal: "seen", lines: [{ placementId: "boards", slots: 4 }], markets: ["tr"], weeks: [], creative: draft.creative, creativeId: null, card: draft.card, agree: true, step: 4 });
    const quote = vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    renderWith(withStatus("active", 50000), <BuilderScreen />);
    // It reopens on its countries and dates: the dates are filled in from today's rules and it has the starting budget.
    expect(await screen.findByRole("heading", { name: "Countries" })).toBeInTheDocument();
    await waitFor(() => expect((screen.getByLabelText("First day") as HTMLInputElement).value).toBe(DATES.minStart));
    expect((screen.getByLabelText("Last day") as HTMLInputElement).value).toBe(addDays(DATES.minStart, 13));
    await waitFor(() => expect(quote).toHaveBeenCalled(), SLOW);
    expect(quote.mock.calls.at(-1)![1]).toEqual({ lines: [{ placementId: "boards" }], markets: ["tr"], startsOn: DATES.minStart, endsOn: addDays(DATES.minStart, 13), budgetCents: 10000 });
    expect(JSON.parse(window.sessionStorage.getItem("qb-ads-draft")!)).not.toHaveProperty("weeks");
  });

  it("holds the budget on submit and says how it is charged", async () => {
    vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    const submit = vi.spyOn(adsApi, "submitCampaign").mockResolvedValue(saved);
    renderWith(withStatus("active", 10000, 20000), <BuilderScreen />);
    const button = await screen.findByRole("button", { name: "Hold $250 and submit for review" });
    await waitFor(() => expect(button).toBeEnabled(), SLOW);
    const terms = screen.getByText("How you are charged").parentElement!.textContent ?? "";
    expect(terms).toContain("$250 is held when you submit: $100 from ad credit and $150 from cash");
    expect(terms).toContain("You are charged only for counted impressions, each at the price per 1,000 listed");
    expect(terms).toContain("Unspent budget is returned to your balance when the campaign ends");
    fireEvent.click(button);
    // The budget that was shown goes with the submit, and no weekly-price field goes anywhere.
    await waitFor(() => expect(submit).toHaveBeenCalledWith("c9", 25000));
  });

  it("sends the advertiser back to the field when the API refuses the dates at submit", async () => {
    vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
    vi.spyOn(adsApi, "submitCampaign").mockRejectedValue(new AdsApiError("Too soon", 422, "START_TOO_SOON", { code: "START_TOO_SOON", message: "x", details: null }));
    renderWith(withStatus("active", 50000), <BuilderScreen />);
    const button = await screen.findByRole("button", { name: "Hold $250 and submit for review" });
    await waitFor(() => expect(button).toBeEnabled(), SLOW);
    fireEvent.click(button);
    expect(await screen.findByRole("heading", { name: "Dates" })).toBeInTheDocument();
    expect(screen.getByText(/The start date is now too close.*Nothing was held\./)).toBeInTheDocument();
  });

  describe("the budget step", () => {
    beforeEach(() => store({ ...draft, step: 3 }));

    it("asks for the estimate again as the budget is typed, and shows where the budget goes", async () => {
      const quote = vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
      renderWith(withStatus("active", 0, 14000), <BuilderScreen />);
      const field = await screen.findByLabelText("Campaign budget, in US dollars");
      expect((field as HTMLInputElement).value).toBe("250");
      expect(await screen.findByText("Budget allocation", undefined, SLOW)).toBeInTheDocument();
      fireEvent.change(field, { target: { value: "5" } });
      fireEvent.change(field, { target: { value: "50" } });
      fireEvent.change(field, { target: { value: "500" } });
      await waitFor(() => expect(quote.mock.calls.at(-1)![1].budgetCents).toBe(50000), SLOW);
      // The keystrokes on the way were not each sent.
      expect(quote.mock.calls.map((call) => call[1].budgetCents)).toEqual([25000, 50000]);
      const table = (await screen.findByText("Whole campaign", undefined, SLOW)).closest("table")!;
      await waitFor(() => expect(table.textContent).toContain("Stadium boardsTürkiye$24$500.00 · 100%17,000–21,000"), SLOW);
      expect(screen.getByText(/Your balance is \$140\. This budget needs \$360 more; you can add funds at the last step\./)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
    });

    it("counts the pilot credit that is still on its way, and a debt that has to be made up", async () => {
      vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents));
      const { unmount } = renderWith(withStatus("pending", 0), <BuilderScreen />);
      expect(await screen.findByText("Your $250 pilot credit is added once your business is verified. It covers this budget.")).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText("Campaign budget, in US dollars"), { target: { value: "300" } });
      expect(await screen.findByText(/This budget needs \$50 more; you can add funds under Billing\./)).toBeInTheDocument();
      unmount();
      store({ ...draft, step: 3 });
      renderWith(withStatus("active", 30000, -10547), <BuilderScreen />);
      expect(await screen.findByText("You owe $105.47 for a returned card payment, and have $300 of ad credit. This budget needs $105.47 more, including the $105.47 owed; you can add funds at the last step.")).toBeInTheDocument();
    });

    it("says calmly when the audience cannot use the whole budget, with one-tap ways to use more", async () => {
      const quote = vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => (input.budgetCents > 38300
        ? quoteOf(input.budgetCents, { limited: true, expectedSpendCents: 38253, rows: [{ placementId: "boards", market: "tr", cpmCents: 2400, budgetCents: input.budgetCents, boughtImpressions: 41666, forecastImpressions: 18752, openImpressions: 15939, plannedImpressions: 15939 }] })
        : quoteOf(input.budgetCents)));
      store({ ...draft, step: 3, budgetCents: 100000 });
      renderWith(withStatus("active", 0, 200000), <BuilderScreen />);
      const note = (await screen.findByText("This budget exceeds the available audience.", undefined, SLOW)).closest(".note")!;
      expect(note.textContent).toContain("the audience can use about $383 of your $1,000 (an estimate)");
      expect(note.textContent).toContain("about $617 is returned to your balance when the campaign ends");
      // It is advice, not an error: the campaign can go on as it is.
      expect(note.getAttribute("role")).toBe("status");
      expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
      expect(screen.getByText(/audience limit: about \$383 of it can be used/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Add Brazil" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^Run until / })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Set the budget to $383" }));
      await waitFor(() => expect(quote.mock.calls.at(-1)![1].budgetCents).toBe(38300), SLOW);
      await waitFor(() => expect(screen.queryByText("This budget exceeds the available audience.")).toBeNull(), SLOW);
      expect((screen.getByLabelText("Campaign budget, in US dollars") as HTMLInputElement).value).toBe("383");
    });

    it("puts a problem next to the budget with a way out, and does not let the campaign go on", async () => {
      vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents, input.budgetCents < 5000 ? { problems: [{ code: "BUDGET_TOO_LOW", message: "min", placementId: null, market: null }] } : {}));
      store({ ...draft, step: 3, budgetCents: 2000 });
      renderWith(withStatus("active", 50000), <BuilderScreen />);
      const field = await screen.findByLabelText("Campaign budget, in US dollars");
      expect(await screen.findByText("The minimum campaign budget is $50.")).toBeInTheDocument();
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Set $50" }));
      await waitFor(() => expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled(), SLOW);
      expect(screen.queryByText("The minimum campaign budget is $50.")).toBeNull();
      fireEvent.change(field, { target: { value: "1,000" } });
      expect(screen.getByText(/Type the budget as dollars, like 500 or 500\.00/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    });
  });

  it("checks the dates against the API's limits and offers the nearest date that works", async () => {
    store({ ...draft, step: 2, startsOn: TODAY, endsOn: addDays(TODAY, 13) });
    vi.spyOn(adsApi, "quote").mockImplementation(async (_aid, input) => quoteOf(input.budgetCents, input.startsOn < DATES.minStart ? { problems: [{ code: "START_TOO_SOON", message: "soon", placementId: null, market: null }] } : {}));
    renderWith(withStatus("active", 50000), <BuilderScreen />);
    expect(await screen.findByText(/The earliest first day is .*: our team reviews every creative before it runs\./)).toBeInTheDocument();
    expect(screen.getByLabelText("First day")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("First day")).toHaveAttribute("min", DATES.minStart);
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /^Start on / }));
    // The campaign keeps its fourteen days.
    expect((screen.getByLabelText("First day") as HTMLInputElement).value).toBe(DATES.minStart);
    expect((screen.getByLabelText("Last day") as HTMLInputElement).value).toBe(addDays(DATES.minStart, 13));
    await waitFor(() => expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled(), SLOW);
    fireEvent.click(screen.getByRole("button", { name: "4 weeks" }));
    expect((screen.getByLabelText("Last day") as HTMLInputElement).value).toBe(addDays(DATES.minStart, 27));
    expect(screen.getByText("28 days")).toBeInTheDocument();
  });
});

describe("a campaign and its report", () => {
  const campaign: Campaign = {
    id: "c1", name: "Winter boards", goal: "seen", status: "running", creativeId: null, card: { headline: "", line: "", code: "", url: "" }, markets: ["tr", "br"],
    startsOn: "2027-01-04", endsOn: "2027-01-17", budgetCents: 50000, spentCents: 12345, creditCents: 10000, cashCents: 40000, impressions: 5144, plannedImpressions: 20833,
    blendedCpmCents: 2100, reviewNote: null, submittedAt: "2026-12-27T10:00:00Z", createdAt: "2026-12-27T09:00:00Z", lines: [{ placementId: "boards" }],
    estimate: { impressions: { low: 16666, high: 20833 }, people: { low: 4400, high: 5500 }, expectedSpendCents: 50000, limited: false },
  };
  const detail: CampaignDetail = {
    campaign, lines: campaign.lines, creative: null, estimate: campaign.estimate,
    cells: [
      { placementId: "boards", market: "tr", cpmCents: 2400, budgetCents: 35000, plannedImpressions: 14583, impressions: 3900, spentCents: 9360 },
      { placementId: "boards", market: "br", cpmCents: 1400, budgetCents: 15000, plannedImpressions: 6250, impressions: 2132, spentCents: 2985 },
    ],
  };
  const report: Report = {
    totals: { people: 2100, impressions: 6032, shows: 9000, secondsInView: 7200, clicks: 0, codeCopies: 0 },
    budgetCents: 50000, spentCents: 12345, remainingCents: 37655, effectiveCpmCents: 2047, plannedImpressions: 20833,
    pace: { expectedByNow: 5952, delivered: 6032, state: "on_track" }, daysElapsed: 4, daysTotal: 14, daily: [],
    byGame: [], byDevice: [],
    byMarket: [{ key: "tr", impressions: 3900, spentCents: 9360, cpmCents: 2400 }, { key: "br", impressions: 2132, spentCents: 2985, cpmCents: 1400 }],
    // As the API sends it: a row's `cpmCents` is the price fixed at submit, averaged by budget (not what was paid).
    byPlacement: [{ key: "boards", impressions: 6032, spentCents: 12345, cpmCents: 2100 }],
  };
  const active: AdsSession = { ...signedIn, account: { ...account, advertiser: { ...account.advertiser, status: "active" } } };

  beforeEach(() => {
    vi.spyOn(adsApi, "catalogue").mockResolvedValue(catalogue);
    vi.spyOn(adsApi, "campaign").mockResolvedValue(detail);
    vi.spyOn(adsApi, "report").mockResolvedValue(report);
  });

  it("shows budget against spend, what is left, the pace in plain words and spend by country", async () => {
    renderWith(active, <CampaignScreen campaignId="c1" />);
    const spend = (await screen.findByRole("heading", { name: "Budget" })).closest(".card")!;
    expect(spend.textContent).toContain("$123.45 spent of $500");
    expect(spend.textContent).toContain("$376.55 remaining");
    expect(spend.textContent).toContain("On track");
    expect(spend.textContent).toContain("At this rate the budget is used by the last day");
    expect(spend.textContent).toContain("Delivered so far: 6,032 impressions, against about 6,000 at an even pace");
    const results = screen.getByText("People reached").closest(".card")!;
    expect(results.textContent).toContain("Price per 1,000$20.47");
    expect(results.textContent).toContain("Viewable impressions6,032of about 21,000 estimated");
    expect(screen.getByRole("img", { name: "24.7% of the budget spent: $123.45 of $500" })).toBeInTheDocument();
    const byCountry = screen.getByRole("heading", { name: "By country" }).closest(".card")!;
    expect(Array.from(byCountry.querySelectorAll("tbody tr")).map((row) => row.textContent)).toEqual(["Türkiye3,90064.7%$93.60$24.00", "Brazil2,13235.3%$29.85$14.00"]);
    // One breakdown at a time, picked in its card.
    fireEvent.click(screen.getByRole("button", { name: "Placement" }));
    expect(screen.queryByRole("heading", { name: "By country" })).toBeNull();
    // The last column is what was paid (spend over counted impressions), not the budget-weighted list price the API sends.
    const byPlacement = screen.getByRole("heading", { name: "By placement" }).closest(".card")!;
    expect(Array.from(byPlacement.querySelectorAll("tbody tr")).map((row) => row.textContent)).toEqual(["Stadium boards6,032100%$123.45$20.47"]);
    fireEvent.click(screen.getByRole("button", { name: "Placement and country" }));
    const cells = screen.getByRole("heading", { name: "Placement by country" }).closest(".card")!;
    expect(cells.querySelector("tbody tr")!.textContent).toBe("Stadium boardsTürkiye$24$350.00$93.603,900 of about 15,000");
    expect(document.body.textContent).not.toMatch(/promise|shortfall|slot/i);
  });

  it("adds up spend and impressions over the same campaigns on the overview, one stopped mid-run included", async () => {
    // Stopped while it ran: charged for 4,835 impressions. Its impressions belong in the total its spend is in.
    const stopped: Campaign = { ...campaign, id: "c2", name: "Stopped early", status: "cancelled", budgetCents: 40000, spentCents: 11119, impressions: 4835 };
    vi.spyOn(adsApi, "campaigns").mockResolvedValue([campaign, stopped]);
    renderWith(active, <OverviewScreen />);
    const spent = (await screen.findByText("the only thing you are charged for")).closest(".card")!;
    await waitFor(() => expect(spent.textContent).toContain("$234.64"));
    expect(spent.textContent).toContain("Viewable impressions9,979");
    // (12345 + 11119) × 1000 / (5144 + 4835)
    expect(spent.textContent).toContain("Price per 1,000$23.51");
  });

  it("adds the campaigns' days together on the overview, with a quiet day between them as zero", async () => {
    const day = (value: string, impressions: number, spendCents: number) => ({ day: value, impressions, shows: 0, secondsInView: 0, clicks: 0, spendCents });
    const second: Campaign = { ...campaign, id: "c2", name: "Second" };
    vi.spyOn(adsApi, "campaigns").mockResolvedValue([campaign, second]);
    vi.spyOn(adsApi, "report").mockImplementation(async (id) => ({ ...report, daily: id === "c1" ? [day("2027-01-04", 1000, 2400), day("2027-01-06", 500, 1200)] : [day("2027-01-06", 300, 720)] }));
    renderWith(active, <OverviewScreen />);
    const chart = await screen.findByRole("img", { name: "Viewable impressions by day, all campaigns. Latest: 800 viewable impressions on 6 Jan." });
    fireEvent.focus(chart);
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(chart.parentElement!.querySelector(".tip")!.textContent).toBe("5 Jan0 viewable impressions");
    fireEvent.click(screen.getByRole("button", { name: "Cost" }));
    expect(screen.getByRole("img", { name: /^Cost of counted impressions by day, all campaigns\. Latest: \$19\.20 / })).toBeInTheDocument();
  });

  it("says when the overview chart covers only the latest campaigns", async () => {
    vi.spyOn(adsApi, "campaigns").mockResolvedValue(Array.from({ length: 21 }, (_, index) => ({ ...campaign, id: `c${index}`, name: `Campaign ${index}` })));
    const load = vi.spyOn(adsApi, "report").mockResolvedValue({ ...report, daily: [{ day: "2027-01-04", impressions: 100, shows: 0, secondsInView: 0, clicks: 0, spendCents: 240 }] });
    renderWith(active, <OverviewScreen />);
    expect(await screen.findByRole("heading", { name: /^Latest 20 campaigns by day/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /^Viewable impressions by day, latest 20 campaigns\./ })).toBeInTheDocument();
    expect(screen.getByText("sum of the latest 20 campaigns")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(20);
  });

  it("lets a running campaign be stopped, saying what is charged and what comes back", async () => {
    const act = vi.spyOn(adsApi, "campaignAction").mockResolvedValue(undefined);
    renderWith(active, <CampaignScreen campaignId="c1" />);
    await screen.findByRole("heading", { name: "Budget" });
    fireEvent.click(screen.getByRole("button", { name: "Stop campaign" }));
    const dialog = await screen.findByRole("dialog", { name: "Stop this campaign?" });
    expect(dialog.textContent).toContain("The campaign ends now and cannot be restarted");
    expect(dialog.textContent).toContain("$123.45 of the $500 budget at this moment");
    expect(dialog.textContent).toContain("about $376.55, is returned to your balance immediately");
    fireEvent.click(within(dialog).getByRole("button", { name: "Stop campaign" }));
    await waitFor(() => expect(act).toHaveBeenCalledWith("c1", "cancel"));
  });

  it("shows the fixed prices and the estimate of a campaign that has not started", async () => {
    vi.spyOn(adsApi, "campaign").mockResolvedValue({ ...detail, campaign: { ...campaign, status: "scheduled", spentCents: 0, impressions: 0 }, cells: detail.cells.map((cell) => ({ ...cell, impressions: 0, spentCents: 0 })) });
    const reportCall = vi.spyOn(adsApi, "report");
    renderWith(active, <CampaignScreen campaignId="c1" />);
    const table = (await screen.findByRole("heading", { name: "Budget allocation" })).closest(".card")!;
    expect(Array.from(table.querySelectorAll("tbody tr")).map((row) => row.textContent)).toEqual(["Stadium boardsTürkiye$24$350.00up to 14,583", "Stadium boardsBrazil$14$150.00up to 6,250"]);
    expect(screen.getByText("$100 of it from ad credit")).toBeInTheDocument();
    expect(screen.getByText(/Blended price: \$21 per 1,000 viewable impressions\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel campaign" }));
    expect((await screen.findByRole("dialog", { name: "Cancel this campaign?" })).textContent).toContain("the full $500 is returned to your balance");
    expect(reportCall).not.toHaveBeenCalled();
  });
});

describe("creative previews", () => {
  it("shows a booked daily game as a daily game, not as the home billboard", () => {
    render(<GameMock placementId="daily" creative={{ text: "LUMO", line: "", bg: "#FFFFFF", fg: "#0B1430", imageUrl: null }} card={{ headline: "An offer" }} brand="Lumo Mobile" />);
    expect(screen.getByRole("img", { name: "Daily game presented with Lumo Mobile" })).toBeInTheDocument();
    expect(screen.getByText("With Lumo Mobile · Sponsored")).toBeInTheDocument();
    expect(screen.queryByText("An offer")).toBeNull();
  });

  it("still shows a preview for a placement this site does not know yet", () => {
    render(<StageBox placements={["season"]} creative={null} />);
    expect(screen.getByRole("img", { name: /Play page with a sponsored card/ })).toBeInTheDocument();
  });

  it("reads out the day picked with the arrow keys", () => {
    render(<AreaChart rows={[{ date: "2026-12-01", value: 10 }, { date: "2026-12-02", value: 20 }]} label="Views" unit="views" />);
    const chart = screen.getByRole("img", { name: /^Views/ });
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("2 Dec: 20 views");
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("1 Dec: 10 views");
  });

  it("loses only the part that breaks, never the page", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onFail = vi.fn();
    const Broken = (): ReactNode => { throw new Error("chunk"); };
    render(<div>The form<OptionalPart onFail={onFail}><Broken /></OptionalPart></div>);
    expect(screen.getByText("The form")).toBeInTheDocument();
    expect(onFail).toHaveBeenCalled();
  });
});
