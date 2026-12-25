import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AdsApiError, adsApi } from "../api/adsApi";
import type { AdvertiserAccount, Billing } from "../api/adsTypes";
import { AppShell } from "../components/Shell";
import { AdsSiteProvider } from "../context";
import { BillingScreen } from "../screens/BillingScreen";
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
    expect(screen.getByText(/pilot credit arrives once your business is checked/)).toBeInTheDocument();
    expect(screen.getByText("+$140")).toBeInTheDocument();
    expect(screen.getByText(/dollar for dollar/).textContent).toContain("$250");
  });

  it("offers a bank transfer when card payments are unavailable", async () => {
    const topup = vi.spyOn(adsApi, "topup").mockImplementation(async (_aid, amountCents, method) => {
      if (method === "card") throw new AdsApiError("Card payments are not configured", 503, "CARD_UNAVAILABLE", { code: "CARD_UNAVAILABLE" });
      return { topup: { id: "t2", amountCents, method, status: "pending", reference: "QBA-AB12CD", createdAt: null, paidAt: null }, checkoutUrl: null };
    });
    renderWith(signedIn, <AppShell><BillingScreen /></AppShell>);
    fireEvent.click((await screen.findAllByRole("button", { name: "Add funds" }))[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Pay $250 by card" }));
    expect(await screen.findByText(/You can pay by bank transfer instead/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Get the reference for $250" }));
    expect(await screen.findByText("QBA-AB12CD")).toBeInTheDocument();
    expect(screen.getByText(/balance is added when the money arrives/)).toBeInTheDocument();
    await waitFor(() => expect(topup).toHaveBeenLastCalledWith("adv-1", 25000, "bank"));
  });
});
