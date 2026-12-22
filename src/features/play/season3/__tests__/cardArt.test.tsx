import { afterEach, describe, expect, it, vi } from "vitest";
import { render, renderHook } from "@testing-library/react";
import { SNIPPET_GAMES, SnippetStage } from "@/features/play-redesign/v2/Snippets";
import { SNIPPET_SLUGS, hasSnippet } from "@/features/play-redesign/v2/snippetSlugs";
import { DAILY_CHALLENGE_SLUGS, PLAY_WITH_COINS_SLUGS } from "../../playCatalog";
import { ONLINE_MODE_SLUG } from "../season3Cards";

describe("Play card snapshots", () => {
  it("every game on the Play page has a preview to take its snapshot from", () => {
    const onPage = [...DAILY_CHALLENGE_SLUGS, ...PLAY_WITH_COINS_SLUGS, ...Object.values(ONLINE_MODE_SLUG), "football-treble", "football-chess"]
      .filter((slug) => slug !== "friendly");
    expect(onPage.filter((slug) => !hasSnippet(slug))).toEqual([]);
  });

  it("the light list names exactly the games that have a preview", () => {
    expect([...SNIPPET_SLUGS]).toEqual(SNIPPET_GAMES);
  });

  it("a still snapshot starts no timer", () => {
    vi.stubGlobal("ResizeObserver", class {
      constructor(private cb: (entries: Array<{ contentRect: { width: number } }>) => void) {}
      observe() { this.cb([{ contentRect: { width: 320 } }]); }
      disconnect() {}
    });
    const setInterval = vi.spyOn(window, "setInterval");
    const raf = vi.spyOn(window, "requestAnimationFrame");
    const { container } = render(<>{SNIPPET_SLUGS.map((slug) => <SnippetStage key={slug} slug={slug} frame="still" />)}</>);
    expect(container.querySelectorAll("[data-snippet-stage]").length).toBe(SNIPPET_SLUGS.length);
    expect(setInterval).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
    setInterval.mockRestore();
    raf.mockRestore();
    vi.unstubAllGlobals();
  });
});

describe("card art choice", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
  });

  const fresh = async () => {
    vi.resetModules();
    return import("../cardArt");
  };

  it("defaults to the snapshot", async () => {
    const { useCardArt } = await fresh();
    expect(renderHook(() => useCardArt()).result.current).toBe("snapshot");
  });

  it("?art=icon brings the icon art back and is remembered", async () => {
    window.history.replaceState(null, "", "/play?art=icon");
    const first = await fresh();
    expect(renderHook(() => first.useCardArt()).result.current).toBe("icon");
    window.history.replaceState(null, "", "/play");
    const again = await fresh();
    expect(renderHook(() => again.useCardArt()).result.current).toBe("icon");
  });
});
