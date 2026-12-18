import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AuctionPacksPanel } from "../AuctionPacksPanel";

const retry = vi.hoisted(() => vi.fn());
vi.mock("@/features/store/nativeBilling", () => ({
  nativeStore: true,
  useDeviceStore: () => ({ canRestore: false, price: () => undefined, loading: false, retry }),
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("../PackWrapper", () => ({ PackWrapper: () => null, Snowfall: () => null }));

it("lets only the host retry paid pack prices before restore capability is known", () => {
  const pack = { slug: "legends", title: { en: "Legends" }, paid: true, productSlug: "paid", priceCents: 99, cards: 60, cover: [], maxPlayers: 10 };
  const panel = (isHost: boolean, unlocked = new Set<string>()) => (
    <AuctionPacksPanel packs={[pack]} bundle={null} playing={null} unlocked={unlocked} isHost={isHost}
      memberCount={2} asked={null} onSelect={vi.fn()} onOpenPack={vi.fn()} onOpenBundle={vi.fn()} onAsk={vi.fn()} />
  );
  const view = render(panel(true));
  fireEvent.click(screen.getByText("common.tryAgain"));
  expect(retry).toHaveBeenCalledTimes(1);
  view.rerender(panel(false));
  expect(screen.queryByText("common.tryAgain")).toBeNull();
  view.rerender(panel(true, new Set(["legends"])));
  expect(screen.queryByText("common.tryAgain")).toBeNull();
});
