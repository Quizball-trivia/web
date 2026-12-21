import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/auth.store";
import { setPassMoments, usePassMoments } from "../usePass";

const checkout = vi.hoisted(() => ({ start: vi.fn(async () => ({ wallet: { coins: 100 } })) }));
vi.mock("@/lib/api/client", async (orig) => ({ ...(await orig<object>()), apiFetch: checkout.start }));
vi.mock("@/features/store/coins/CoinsSection", () => ({
  errorCode: () => null,
  readStandard: () => false,
  usePurchaseReturn: () => ({ sessionId: null, purchase: null, slow: false, clear: () => undefined }),
}));
// The URL is the real (jsdom) one: Next keeps useSearchParams in step with a native replaceState.
const realLocation = vi.hoisted(() => window.location);
const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(realLocation.search),
  usePathname: () => realLocation.pathname,
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), message: vi.fn() } }));
vi.mock("../useRoad", async (orig) => ({ ...(await orig<object>()), useRoad: () => ({ road: { passItems: [] } }) }));
const offer = vi.hoisted(() => ({ loading: false }));
vi.mock("../usePass", async (orig) => ({
  ...(await orig<object>()),
  useSeasonPass: () => ({ state: "locked", offer: offer.loading ? null : { slug: "s3_season_pass", price: 10000 }, loading: offer.loading, dev: false }),
}));
// The sheet itself is drawn elsewhere: here it is only its confirm button, noting the URL it opened on.
const seen = vi.hoisted(() => ({ urls: [] as string[] }));
vi.mock("../PassSheet", () => ({
  PassSheet: ({ open, onConfirm }: { open: boolean; onConfirm: () => void }) => {
    if (open) seen.urls.push(realLocation.search);
    return open ? <button type="button" data-confirm onClick={onConfirm}>buy</button> : null;
  },
}));

import { PassCheckout, openPassSheet } from "../PassPanel";
import { getPassMomentsForTest } from "./passMoments.helper";

const signIn = (id: string) => act(() => { useAuthStore.setState({ status: "authenticated", user: { id } as never }); });
const assign = vi.fn();

function Probe() {
  return <span data-sheet={usePassMoments().sheet === null ? "closed" : "open"} />;
}

function show() {
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
  return render(<><PassCheckout /><Probe /></>, { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  seen.urls = [];
  window.history.replaceState(null, "", "/store/road");
  offer.loading = false;
  Object.defineProperty(window, "location", {
    value: { get href() { return realLocation.href; }, get pathname() { return realLocation.pathname; }, get search() { return realLocation.search; }, get hash() { return realLocation.hash; }, assign },
    writable: true,
    configurable: true,
  });
  setPassMoments({ forced: null, unlock: null, cascade: null, levelUp: null, sheet: null });
  signIn("member-a");
});

describe("the Season Pass sheet belongs to the account that opened it", () => {
  it("checkout names that account", async () => {
    show();
    act(() => openPassSheet());
    await act(async () => { fireEvent.click(document.querySelector("[data-confirm]")!); });
    expect(checkout.start).toHaveBeenCalledWith("post", "/api/v1/store/purchase-coins", { body: { productSlug: "s3_season_pass", maxPrice: 10000 }, headers: { "X-Expected-User": "member-a" } });
    expect(assign).not.toHaveBeenCalled();
    expect(getPassMomentsForTest().unlock).toBeTypeOf("number");
  });

  it("another account signing in closes it, and nothing is started for that account", async () => {
    show();
    act(() => openPassSheet());
    expect(document.querySelector("[data-sheet]")!.getAttribute("data-sheet")).toBe("open");
    signIn("member-b");
    expect(document.querySelector("[data-sheet]")!.getAttribute("data-sheet")).toBe("closed");
    expect(document.querySelector("[data-confirm]")).toBeNull();
    expect(checkout.start).not.toHaveBeenCalled();
  });

  it("signing out closes it too", () => {
    show();
    act(() => openPassSheet());
    act(() => { useAuthStore.setState({ status: "anonymous", user: null }); });
    expect(document.querySelector("[data-sheet]")!.getAttribute("data-sheet")).toBe("closed");
  });

  it("an account switch after the coin response never unlocks the pass on the new account", async () => {
    show();
    act(() => openPassSheet());
    checkout.start.mockImplementationOnce(async () => {
      useAuthStore.setState({ status: "authenticated", user: { id: "member-b" } as never });
      return { wallet: { coins: 100 } };
    });
    await act(async () => { fireEvent.click(document.querySelector("[data-confirm]")!); });
    expect(checkout.start).toHaveBeenCalledWith("post", "/api/v1/store/purchase-coins", expect.objectContaining({ headers: { "X-Expected-User": "member-a" } }));
    expect(assign).not.toHaveBeenCalled();
    expect(getPassMomentsForTest().unlock).toBeNull();
  });

  it("opened as A, left, B signs in, back on the Road: the sheet stays shut and B's checkout is never started", async () => {
    const first = show();
    act(() => openPassSheet());
    expect(document.querySelector("[data-confirm]")).not.toBeNull();
    first.unmount();
    signIn("member-b");
    // Nothing on screen watched the switch: the shared state still says open, for A.
    expect(getPassMomentsForTest().sheet).toMatchObject({ owner: "member-a" });

    show();
    expect(document.querySelector("[data-confirm]")).toBeNull();
    expect(document.querySelector("[data-sheet]")!.getAttribute("data-sheet")).toBe("closed");
    expect(getPassMomentsForTest().sheet).toBeNull();
    expect(checkout.start).not.toHaveBeenCalled();

    // B opening it now is B's.
    act(() => openPassSheet());
    await act(async () => { fireEvent.click(document.querySelector("[data-confirm]")!); });
    expect(checkout.start).toHaveBeenCalledWith("post", "/api/v1/store/purchase-coins", expect.objectContaining({ headers: { "X-Expected-User": "member-b" } }));
  });

  // The state is replaced with null so Next's replaceState wrapper (absent in jsdom) keeps its own state and brings
  // useSearchParams in step; handing back Next's marked state would skip that and the link could reopen the sheet.
  it("?pass=buy leaves the URL before the sheet opens, in place (other params kept, state left to Next)", () => {
    const nextState = { __NA: true, tree: "kept" };
    window.history.replaceState(nextState, "", "/store/road?pass=buy&road=7#top");
    const entries = window.history.length;
    show();
    expect(document.querySelector("[data-confirm]")).not.toBeNull();
    expect(seen.urls[0]).toBe("?road=7");
    expect(seen.urls.every((u) => !u.includes("pass=buy"))).toBe(true);
    expect(`${realLocation.pathname}${realLocation.search}${realLocation.hash}`).toBe("/store/road?road=7#top");
    expect(window.history.state).toBeNull();
    expect(window.history.length).toBe(entries);
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("A opens the Road through ?pass=buy and leaves; B comes back to that entry while B's offer loads: no sheet for B", () => {
    window.history.replaceState(null, "", "/store/road?pass=buy");
    const first = show();
    expect(document.querySelector("[data-confirm]")).not.toBeNull();
    first.unmount();

    signIn("member-b");
    offer.loading = true;
    const second = show();
    // A's sheet is cleared by the owner check...
    expect(getPassMomentsForTest().sheet).toBeNull();
    offer.loading = false;
    second.rerender(<><PassCheckout /><Probe /></>);
    // ...and B's arriving offer doesn't reopen it: the entry no longer carries the link.
    expect(document.querySelector("[data-confirm]")).toBeNull();
    expect(getPassMomentsForTest().sheet).toBeNull();
    expect(checkout.start).not.toHaveBeenCalled();
  });
});
