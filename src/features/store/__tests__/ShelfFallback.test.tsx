import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { StoreStickers } from "@/features/stickers/StoreStickers";
import { CoinsSection } from "../coins/CoinsSection";

vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), STICKERS_ENABLED: true }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/store", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/queries/store.queries", () => ({ useStoreWallet: () => ({}), useStoreProducts: () => ({ data: { items: [] } }) }));
vi.mock("@/features/stickers/stickers.api", () => ({ useStickerAlbum: () => ({ data: null }), useStickerActions: () => ({}) }));
vi.mock("../coins/realMoney", async (orig) => ({ ...(await orig<typeof import("../coins/realMoney")>()), useRealMoneyOffers: () => ({}) }));

afterEach(() => vi.unstubAllEnvs());

it("shows demo openings and disabled coin prices locally when the Season 3 catalogue is off", () => {
  vi.stubEnv("NODE_ENV", "development");
  render(<QueryClientProvider client={new QueryClient()}><StoreStickers /><CoinsSection /></QueryClientProvider>);
  expect(screen.getAllByText("Preview opening")).toHaveLength(2);
  for (const price of ["$4.99", "$9.99", "$19.99"]) {
    expect(screen.getByRole("button", { name: new RegExp(`${price.replace(/[$.]/g, "\\$&")}$`) }).hasAttribute("disabled")).toBe(true);
  }
});

it("keeps preview offers out of the live store", () => {
  vi.stubEnv("NODE_ENV", "production");
  render(<QueryClientProvider client={new QueryClient()}><StoreStickers /><CoinsSection /></QueryClientProvider>);
  expect(screen.getAllByRole("status")).toHaveLength(2);
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});
