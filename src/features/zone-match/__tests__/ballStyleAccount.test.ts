import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

/** A fresh module pair (the ball store reads storage once, at load). */
async function load() {
  vi.resetModules();
  const auth = await import("@/stores/auth.store");
  auth.useAuthStore.setState({ status: "anonymous", user: null });
  const mod = await import("../zoneMatch.ballSkin");
  const skin = { setBallStyle: mod.setBallStyle, current: () => renderHook(() => mod.useBallStyle()).result.current };
  return { auth, skin };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("the chosen ball follows the signed-in account", () => {
  it("a guest keeps the browser's choice, exactly as before", async () => {
    window.localStorage.setItem("zm-ball-style", "explorer");
    const { skin } = await load();
    expect(skin.current()).toBe("explorer");
    skin.setBallStyle("perfect");
    expect(window.localStorage.getItem("zm-ball-style")).toBe("perfect");
  });

  it("A's ball is never B's; signing back in as A brings A's back", async () => {
    const { skin, auth } = await load();
    auth.useAuthStore.setState({ status: "authenticated", user: { id: "member-a" } as never });
    skin.setBallStyle("road-ball");
    auth.useAuthStore.setState({ status: "authenticated", user: { id: "member-b" } as never });
    expect(skin.current()).toBe("classic");
    skin.setBallStyle("explorer");
    auth.useAuthStore.setState({ status: "authenticated", user: { id: "member-a" } as never });
    expect(skin.current()).toBe("road-ball");
    // A guest on the same browser sees neither member's choice.
    auth.useAuthStore.setState({ status: "anonymous", user: null });
    expect(skin.current()).toBe("classic");
  });

  it("a choice made for one account is dropped once another is signed in", async () => {
    const { skin, auth } = await load();
    auth.useAuthStore.setState({ status: "authenticated", user: { id: "member-b" } as never });
    skin.setBallStyle("road-ball-live", "member-a");
    expect(skin.current()).toBe("classic");
    expect(window.localStorage.getItem("zm-ball-style:member-a")).toBeNull();
    expect(window.localStorage.getItem("zm-ball-style:member-b")).toBeNull();
  });

  it("while the session is still loading, the binding stays put", async () => {
    const { skin, auth } = await load();
    auth.useAuthStore.setState({ status: "authenticated", user: { id: "member-a" } as never });
    skin.setBallStyle("season3-road");
    auth.useAuthStore.setState({ status: "loading" });
    expect(skin.current()).toBe("season3-road");
  });
});
