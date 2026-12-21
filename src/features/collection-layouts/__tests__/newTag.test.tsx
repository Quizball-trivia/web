import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { useAuthStore } from "@/stores/auth.store";
import { useNewUnlocksStore } from "@/features/unlock/newUnlocks";
import type { Collectible } from "../model";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (k: string) => k, locale: "en" }) }));

const { LabContext, Tap, newFirst } = await import("../shared");

const item = (key: string, owned = true) => ({ key, owned, entry: { key }, name: key } as unknown as Collectible);
const lab = (isSelf: boolean) => ({ data: { isSelf }, owner: null, active: null, setActive: () => undefined, open: () => undefined, openSticker: () => undefined, nav: { layout: "a", owner: null } }) as never;
const draw = (isSelf: boolean, c: Collectible) =>
  render(<LabContext.Provider value={lab(isSelf)}><Tap c={c}>x</Tap></LabContext.Provider>).container.querySelector("[data-new-tag]");

beforeEach(() => {
  useAuthStore.setState({ status: "authenticated", user: { id: "me" } as never });
  useNewUnlocksStore.setState({ owner: null, keys: new Set() });
  useNewUnlocksStore.getState().add("me", ["p:fresh", "tl:locked"]);
});
afterEach(() => cleanup());

describe("the Trophy shelf's New tag", () => {
  it("tags what the member just earned, on their own Collection only", () => {
    const tag = draw(true, item("p:fresh"));
    expect(tag?.textContent).toBe("profileCollection.collection.isNew");
    expect(tag?.closest("button")?.getAttribute("aria-label")).toBe("p:fresh, profileCollection.collection.isNew");
    cleanup();
    expect(draw(true, item("p:old"))).toBeNull();
    cleanup();
    expect(draw(false, item("p:fresh"))).toBeNull();
    cleanup();
    expect(draw(true, item("tl:locked", false))).toBeNull();
  });

  it("puts new pieces first, keeping the rest in order", () => {
    const list = [item("a"), item("p:fresh"), item("b")];
    expect(newFirst(list, (c) => c.key === "p:fresh").map((c) => c.key)).toEqual(["p:fresh", "a", "b"]);
  });
});
