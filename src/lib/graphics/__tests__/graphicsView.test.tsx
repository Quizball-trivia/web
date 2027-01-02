import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const trackEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/posthog", () => ({ trackEvent }));

const card = (name: string | null) => vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => (
  name === null ? null : { RENDERER: 1, getParameter: () => name, getExtension: (ext: string) => (ext === "WEBGL_debug_renderer_info" ? { UNMASKED_RENDERER_WEBGL: 2 } : { loseContext: () => undefined }) }
)) as never);

async function play(game: string) {
  const view = await import("../graphicsView");
  const support = await import("../support3d");
  function Screen({ plays }: { plays: string }) { view.useGraphicsView(plays); return null; }
  const screen = render(<Screen plays={game} />);
  return { ...view, ...support, screen };
}
const reports = () => { vi.advanceTimersByTime(1); return trackEvent.mock.calls.map(([, p]) => p); };
/** A scene's canvas on the page. */
const canvas = () => document.body.appendChild(document.createElement("canvas"));
const sent = () => { vi.advanceTimersByTime(1); return reports().map((p) => [p.game, p.phase, p.shown, p.reason]); };

describe("which version a player saw", () => {
  beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); trackEvent.mockClear(); window.sessionStorage.clear(); document.body.innerHTML = ""; });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("says 3D only once the scene has drawn, once for every opening", async () => {
    card("Adreno (TM) 640");
    for (const openings of [1, 2]) {
      const game = await play("auction");
      expect(sent()).toHaveLength(openings - 1);
      act(() => game.scenePainted(canvas()));
      act(() => game.scenePainted(canvas()));
      expect(sent()).toHaveLength(openings);
      game.screen.unmount();
      document.body.innerHTML = "";
      vi.advanceTimersByTime(5_000);
    }
    expect(trackEvent.mock.calls[0][0]).toBe("graphics_view");
    expect(reports()[0]).toMatchObject({ game: "auction", phase: "start", shown: "3d", reason: "ok", card: "adreno", earlier: false, drew: true });
    expect(reports()[1].view).not.toBe(reports()[0].view);
  });

  it("the darts board, then the stadium round it: one 3D game", async () => {
    card("Apple GPU");
    const game = await play("darts501");
    act(() => game.scenePainted(canvas()));
    act(() => game.scenePainted(canvas(), "high"));
    act(() => game.scenePainted(canvas(), "medium"));
    expect(reports().map((p) => [p.reason, p.quality])).toEqual([["ok", undefined], ["quality_changed", "medium"]]);
  });

  it.each([
    ["an old browser", null, false, "no_webgl2", "hidden"],
    ["graphics card off or blocked", null, true, "refused", "hidden"],
    ["drawn by the processor", "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))", true, "software", "software"],
  ])("2D: %s", async (_name, renderer, knows, reason, family) => {
    vi.stubGlobal("WebGL2RenderingContext", knows ? class {} : undefined);
    const asked = card(renderer);
    await play("zone_match");
    expect(sent()).toEqual([["zone_match", "start", "2d", reason]]);
    expect(reports()[0].card).toBe(family);
    // The analytics never open a picture of their own.
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("a game that goes flat in the middle, and the games after it: in the page and after a reload", async () => {
    card("Mali-G57 MC2");
    const first = await play("zone_match");
    act(() => first.scenePainted(canvas()));
    act(() => first.giveUp3D("crawl"));
    expect(sent().at(-1)).toEqual(["zone_match", "change", "2d", "crawl"]);
    expect(reports().at(-1)?.earlier).toBe(false);
    first.screen.unmount();
    for (const game of ["auction", "sky_shot"]) {
      const next = await play(game);
      expect(sent().at(-1)).toEqual([game, "start", "2d", "crawl"]);
      expect(reports().at(-1)?.earlier).toBe(true);
      next.screen.unmount();
      vi.resetModules();
    }
  });

  it("3D that comes late, is taken away, draws again, and is given up for good", async () => {
    card("Apple GPU");
    const game = await play("sky_shot");
    const scene = canvas();
    act(() => { vi.advanceTimersByTime(15_000); });
    act(() => { vi.advanceTimersByTime(5); });
    act(() => game.scenePainted(scene, "medium"));
    act(() => game.sceneLost(scene));
    act(() => game.scenePainted(scene, "medium"));
    act(() => game.sceneLost(scene));
    act(() => game.sceneReplaced("context_lost"));
    expect(sent().map((each) => each.slice(1))).toEqual([
      ["start", "waiting", "slow_load"], ["change", "3d", "drawn"], ["change", "waiting", "context_lost"],
      ["change", "3d", "drawn"], ["change", "waiting", "context_lost"], ["change", "2d", "context_lost"],
    ]);
  });

  it("its own crash before the first picture is not blamed on an earlier game", async () => {
    card("Apple GPU");
    const game = await play("sky_shot");
    act(() => game.giveUp3D("crash"));
    expect(sent()).toEqual([["sky_shot", "start", "2d", "crash"]]);
    expect(reports()[0]).toMatchObject({ earlier: false, drew: false });
  });

  it("penalties go on as the same match; the next one is another", async () => {
    card("Apple GPU");
    const match = await play("zone_match");
    act(() => match.scenePainted(canvas()));
    match.screen.unmount();
    document.body.innerHTML = "";
    const penalties = await play("zone_match");
    act(() => penalties.giveUp3D("crash"));
    expect(reports().map((p) => [p.phase, p.shown, p.shown_before, p.reason, p.drew, p.earlier])).toEqual([["start", "3d", undefined, "ok", true, false], ["change", "2d", "3d", "crash", true, false]]);
    expect(reports()[1].view).toBe(reports()[0].view);
    penalties.screen.unmount();
    act(() => { vi.advanceTimersByTime(10_000); });
    await play("zone_match");
    expect(reports().at(-1)?.view).not.toBe(reports()[0].view);
    expect(reports().at(-1)?.earlier).toBe(true);
  });

  it("a tab in the background is not waited for", async () => {
    card("Apple GPU");
    const look = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const game = await play("auction");
    act(() => { document.dispatchEvent(new Event("visibilitychange")); vi.advanceTimersByTime(60_000); });
    expect(sent()).toEqual([]);
    look.mockReturnValue("visible");
    // Back just before the time would be up: the wait starts with them.
    act(() => { document.dispatchEvent(new Event("visibilitychange")); vi.advanceTimersByTime(14_000); });
    expect(sent()).toEqual([]);
    act(() => { document.dispatchEvent(new Event("visibilitychange")); game.scenePainted(canvas()); });
    expect(sent()).toEqual([["auction", "start", "3d", "ok"]]);
    game.screen.unmount();
    document.body.innerHTML = "";
    await play("sky_shot");
    act(() => { vi.advanceTimersByTime(15_100); });
    expect(sent().at(-1)).toEqual(["sky_shot", "start", "waiting", "slow_load"]);
  });

  it("a scene that throws and is built again", async () => {
    card("Apple GPU");
    const game = await play("football_grid");
    act(() => game.scenePainted(canvas(), "high"));
    act(() => game.sceneBroke());
    act(() => game.scenePainted(canvas(), "high"));
    expect(sent().map((each) => each.slice(1))).toEqual([["start", "3d", "ok"], ["change", "waiting", "crash"], ["change", "3d", "drawn"]]);
  });

  it("a graphics card lost before the first picture is one report, not two", async () => {
    card("Apple GPU");
    const game = await play("auction");
    act(() => game.sceneLost(canvas()));
    act(() => vi.advanceTimersByTime(20_000));
    expect(sent()).toEqual([["auction", "start", "waiting", "context_lost"]]);
  });

  it("a lower quality in the middle of a game: a step down, and fewer pixels", async () => {
    card("Adreno (TM) 610");
    const game = await play("football_grid");
    act(() => game.scenePainted(canvas(), "medium"));
    act(() => game.scenePainted(canvas(), "low"));
    act(() => game.sceneLowered());
    act(() => game.sceneLowered());
    expect(reports().map((p) => [p.reason, p.quality])).toEqual([["ok", "medium"], ["quality_changed", "low"], ["quality_changed", "reduced"]]);
  });

  it("a scene that was up before the play screen counts, one that has left the page does not", async () => {
    card("Apple GPU");
    const view = await import("../graphicsView");
    const coinToss = canvas();
    view.scenePainted(coinToss);
    (await play("zone_match")).screen.unmount();
    expect(sent()).toEqual([["zone_match", "start", "3d", "ok"]]);
    coinToss.remove();
    await play("football_grid");
    act(() => { vi.advanceTimersByTime(15_000); });
    act(() => { vi.advanceTimersByTime(5); });
    expect(sent().at(-1)).toEqual(["football_grid", "start", "waiting", "slow_load"]);
  });

  it("somebody who left before there was a picture, and somebody passing through", async () => {
    card("Apple GPU");
    const passing = await play("auction");
    act(() => vi.advanceTimersByTime(1_000));
    passing.screen.unmount();
    expect(sent()).toEqual([]);
    const gone = await play("auction");
    act(() => vi.advanceTimersByTime(8_000));
    gone.screen.unmount();
    expect(sent()).toEqual([["auction", "start", "waiting", "left_early"]]);
  });

  it("says nothing outside a game", async () => {
    card("Apple GPU");
    const view = await import("../graphicsView");
    view.scenePainted(canvas());
    view.sceneLost(canvas());
    view.sceneReplaced("crash");
    view.sceneLowered();
    expect(sent()).toEqual([]);
  });
});
