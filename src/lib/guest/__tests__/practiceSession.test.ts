import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPracticeSession, peekGuestToken } from "../guestSession";

const fetchMock = vi.fn();
let minted = 0;

describe("a guest's practice session", () => {
  beforeEach(() => {
    minted = 0;
    window.sessionStorage.clear();
    window.localStorage.clear();
    fetchMock.mockImplementation(async () => ({ ok: true, json: async () => ({ token: `t${(minted += 1)}` }) }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("survives a reload of the tab, for its own game only, and never becomes the site's guest", async () => {
    expect(await createPracticeSession("/a").getGuestToken("en")).toBe("t1");
    const reloaded = createPracticeSession("/a");
    expect(reloaded.peekGuestToken()).toBe("t1");
    expect(await reloaded.getGuestToken("en")).toBe("t1");
    expect(createPracticeSession("/b").peekGuestToken()).toBeNull();
    expect(peekGuestToken()).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it("a rejected token is gone for good", async () => {
    const session = createPracticeSession("/a");
    await session.getGuestToken("en");
    session.forgetGuestToken("another");
    expect(session.peekGuestToken()).toBe("t1");
    session.forgetGuestToken("t1");
    expect(createPracticeSession("/a").peekGuestToken()).toBeNull();
    expect(await session.getGuestToken("en")).toBe("t2");
  });
});
