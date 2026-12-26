import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  buy: vi.fn(),
  set: vi.fn(),
  loadout: { enabled: true, stadium: { equipped: "tbilisi", owned: ["tbilisi"] } },
  wallet: { coins: 9000 },
  price: 8000,
}));

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("@/features/flair/api", () => ({
  useIdentityLoadout: () => ({ loadout: h.loadout }),
  useBuyProfileItem: () => ({ buy: h.buy, busy: false }),
  useSetIdentityLoadout: () => ({ set: h.set, busy: false }),
}));
vi.mock("@/lib/queries/store.queries", () => ({
  useStoreWallet: () => ({ data: h.wallet }),
  useStoreProducts: () => ({ isLoading: false, data: { items: ["tbilisi", "madrid"].map((id) => ({ type: "cosmetic", slug: `stadium_${id}`, priceCents: h.price, name: { en: id }, metadata: { game: "profile", slot: "stadium", itemId: id } })) } }),
}));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (pick: (s: unknown) => unknown) => pick({ status: "authenticated", user: { id: "u1" } }) }));
vi.mock("@/features/store/search/StoreSearchProvider", () => ({ SearchItem: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("../StadiumTour", () => ({ StadiumTour: ({ id, partyAt }: { id: string; partyAt?: number }) => <div data-testid="tour" data-id={id} data-party={partyAt !== undefined} /> }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { StadiumsStoreSection } from "../store/StadiumsStoreSection";

const look = (id: string) => fireEvent.click(document.querySelector(`[data-store-stadium-look="${id}"]`)!);

describe("StadiumsStoreSection", () => {
  beforeEach(() => {
    h.buy.mockReset().mockResolvedValue({ ok: true });
    h.set.mockReset().mockResolvedValue({ ok: true });
    h.wallet.coins = 9000;
    h.price = 8000;
  });

  it("shows the ground before buying, then stays on it to equip it", async () => {
    render(<StadiumsStoreSection />);
    look("madrid");
    expect(screen.getByTestId("tour")).toMatchObject({ dataset: { id: "madrid", party: "false" } });
    fireEvent.click(screen.getByText("profile.purchase.confirm"));
    await waitFor(() => expect(screen.getByTestId("tour").dataset.party).toBe("true"));
    expect(h.buy).toHaveBeenCalledExactlyOnceWith("stadium_madrid", 8000);
    expect(h.set).not.toHaveBeenCalled();
    fireEvent.click(within(document.querySelector(".fixed") as HTMLElement).getByText("cosmetics.equip"));
    await waitFor(() => expect(h.set).toHaveBeenCalledExactlyOnceWith({ stadium: "madrid" }));
    expect(h.buy).toHaveBeenCalledTimes(1);
  });

  it("stays yours after the window is closed, before the server's list has been read again", async () => {
    render(<StadiumsStoreSection />);
    look("madrid");
    fireEvent.click(screen.getByText("profile.purchase.confirm"));
    await waitFor(() => expect(screen.getByTestId("tour").dataset.party).toBe("true"));
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("tour")).toBeNull());
    expect(document.querySelector('[data-store-stadium-buy="madrid"]')).toBeNull();
    look("madrid");
    expect(screen.queryByText("profile.purchase.confirm")).toBeNull();
    expect(h.buy).toHaveBeenCalledTimes(1);
  });

  it("buys at the price it was opened with", async () => {
    const { rerender } = render(<StadiumsStoreSection />);
    look("madrid");
    h.price = 9000;
    rerender(<StadiumsStoreSection />);
    fireEvent.click(screen.getByText("profile.purchase.confirm"));
    await waitFor(() => expect(h.buy).toHaveBeenCalledExactlyOnceWith("stadium_madrid", 8000));
  });

  it("never sells an owned stadium again", async () => {
    render(<StadiumsStoreSection />);
    look("tbilisi");
    const dialog = within(document.querySelector(".fixed") as HTMLElement);
    expect(dialog.queryByText("profile.purchase.price")).toBeNull();
    fireEvent.click(dialog.getByText("cosmetics.equipped"));
    await waitFor(() => expect(screen.queryByTestId("tour")).toBeNull());
    expect(h.buy).not.toHaveBeenCalled();
    expect(h.set).not.toHaveBeenCalled();
  });

  it("can be looked at without the coins, not bought", () => {
    h.wallet.coins = 10;
    render(<StadiumsStoreSection />);
    look("madrid");
    expect(screen.getByTestId("tour")).toBeTruthy();
    expect((screen.getByText("store.needMoreCoins") as HTMLButtonElement).disabled).toBe(true);
  });
});
