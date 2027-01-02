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
/** A scene's canvas on the page. */
const canvas = () => document.body.appendChild(document.createElement("canvas"));
const sent = () => trackEvent.mock.calls.map(([, p]) => [p.game, p.phase, p.shown, p.reason]);

describe("which version a player saw", () => {
  beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); trackEvent.mockClear(); window.sessionStorage.clear(); document.body.innerHTML = ""; });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("says 3D only once the scene has drawn, and the same thing once a day", async () => {
    vi.setSystemTime(new Date(2027, 0, 2, 12));
    card("Adreno (TM) 640");
    const first = await play("auction");
    expect(sent()).toEqual([]);
    act(() => first.scenePainted(canvas()));
    act(() => first.scenePainted(canvas()));
    expect(trackEvent.mock.calls[0][0]).toBe("graphics_view");
    expect(trackEvent.mock.calls[0][1]).toMatchObject({ card: "adreno", earlier: false });
    first.screen.unmount();
    document.body.innerHTML = "";
    const again = await play("auction");
    act(() => again.scenePainted(canvas()));
    expect(sent()).toEqual([["auction", "start", "3d", "ok"]]);
    again.screen.unmount();
    document.body.innerHTML = "";
    vi.setSystemTime(new Date(2027, 0, 3, 12));
    const tomorrow = await play("auction");
    act(() => tomorrow.scenePainted(canvas()));
    expect(sent()).toHaveLength(2);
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
    expect(trackEvent.mock.calls[0][1].card).toBe(family);
    // The analytics never open a picture of their own.
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("a game that goes flat in the middle, and the games after it: in the page and after a reload", async () => {
    card("Mali-G57 MC2");
    const first = await play("zone_match");
    act(() => first.scenePainted(canvas()));
    act(() => first.giveUp3D("crawl"));
    expect(sent().at(-1)).toEqual(["zone_match", "change", "2d", "crawl"]);
    expect(trackEvent.mock.calls.at(-1)?.[1].earlier).toBe(false);
    first.screen.unmount();
    for (const game of ["auction", "sky_shot"]) {
      const next = await play(game);
      expect(sent().at(-1)).toEqual([game, "start", "2d", "crawl"]);
      expect(trackEvent.mock.calls.at(-1)?.[1].earlier).toBe(true);
      next.screen.unmount();
      vi.resetModules();
    }
  });

  it("3D that comes late, is taken away, draws again, and is given up for good", async () => {
    card("Apple GPU");
    const game = await play("sky_shot");
    const scene = canvas();
    act(() => vi.advanceTimersByTime(15_000));
    act(() => game.scenePainted(scene, "medium"));
    act(() => game.sceneLost(scene));
    act(() => game.scenePainted(scene, "medium"));
    act(() => game.sceneLost(scene));
    act(() => game.sceneReplaced("context_lost"));
    expect(sent().map((each) => each.slice(1))).toEqual([
      ["start", "waiting", "slow_load"], ["change", "3d", "drawn"], ["change", "waiting", "context_lost"], ["change", "2d", "context_lost"],
    ]);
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
    expect(trackEvent.mock.calls.map(([, p]) => [p.reason, p.quality])).toEqual([["ok", "medium"], ["quality_changed", "low"], ["quality_changed", "reduced"]]);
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
    act(() => vi.advanceTimersByTime(15_000));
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
