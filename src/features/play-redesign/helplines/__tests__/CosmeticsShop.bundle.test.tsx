import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";

import type { CosmeticBundle, CosmeticItem, CosmeticKind } from "../locker";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/features/zone-match/zoneMatch3d.webgl", () => ({ useWebGL: () => false }));

/** Every single ball costs 5,000 here: the old local sum (four balls less 25%) would say 15,000. */
const ITEM_PRICE = 5000;
let quote: { data?: { price: number; owned: boolean }; isError: boolean } = { isError: false };
vi.mock("@/features/zone-match/api/zoneItems", () => ({ useBundleQuote: () => quote }));
vi.mock("../quizMatchItems", () => ({
  BUY_ERROR: {},
  useQuizMatchItems: () => ({
    server: true,
    signedIn: true,
    ready: true,
    failed: false,
    coins: 1000,
    owned: {},
    my: { balls: [], celebrations: [], tifos: [], owns: () => false, ball: "classic" },
    helplinePrice: () => null,
    packPrice: () => null,
    itemPrice: (_kind: CosmeticKind, item: CosmeticItem) => (item.rarity === "free" ? null : ITEM_PRICE),
    bundleSlug: (bundle: CosmeticBundle) => `zm_bundle_${bundle.id}`,
    bundleListPrice: () => 15000,
    offers: (_kind: CosmeticKind, item: CosmeticItem) => item.id === "aztec86",
    offersBundle: (bundle: CosmeticBundle) => bundle.id === "worldClassics",
    buyHelpline: vi.fn(),
    buyPack: vi.fn(),
    buyItem: vi.fn(),
    buyBundle: vi.fn(),
    equip: vi.fn(),
    busy: false,
  }),
}));

import { StoreSearchProvider } from "@/features/store/search/StoreSearchProvider";
import { CosmeticsSections } from "../CosmeticsShop";

describe("bundle buy confirm", () => {
  it("shows every ball in the bundle, not just its name and price", async () => {
    quote = { data: { price: 900, owned: false }, isError: false };
    render(
      <StoreSearchProvider enabled parts={{}} kitIds="">
        <CosmeticsSections only="ball" canvasHost={null} />
      </StoreSearchProvider>,
    );
    await waitFor(() => expect(document.querySelector('[data-store-card="bundle-worldClassics"]')).not.toBeNull());
    const buttons = document.querySelectorAll<HTMLButtonElement>('[data-store-card="bundle-worldClassics"] button');
    fireEvent.click(buttons[buttons.length - 1]!);
    await waitFor(() => expect(document.querySelectorAll('[data-confirm-preview="worldClassics"] img')).toHaveLength(4));
  });
});

describe("a refused bundle under an ordinary search", () => {
  it("doesn't keep its group (or section) open for a search that only it matched", async () => {
    quote = { isError: true };
    const navigation = await import("next/navigation");
    vi.spyOn(navigation, "useSearchParams").mockReturnValue(new URLSearchParams({ q: "world classics" }) as never);
    const { container } = render(
      <StoreSearchProvider enabled parts={{}} kitIds="">
        <CosmeticsSections only="ball" canvasHost={null} />
      </StoreSearchProvider>,
    );
    await waitFor(() => expect(container.querySelector('[data-shop-section="cosmetic-bundles"]')?.closest("[hidden]")).not.toBeNull());
  });
});
