import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const load = async () => { vi.resetModules(); return import("../support3d"); };
const card = (renderer: string | null) => vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string, options?: { failIfMajorPerformanceCaveat?: boolean }) => {
  expect(kind).toBe("webgl2");
  expect(options?.failIfMajorPerformanceCaveat).toBe(true);
  return renderer === null ? null : { RENDERER: 1, getParameter: () => renderer, getExtension: (name: string) => (name === "WEBGL_debug_renderer_info" ? { UNMASKED_RENDERER_WEBGL: 2 } : { loseContext: () => undefined }) };
}) as never);

describe("which devices get 3D", () => {
  beforeEach(() => window.sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)", true],
    ["ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)", true],
    ["Adreno (TM) 640", true],
    ["Mali-G57 MC2", true],
    ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", false],
    ["ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)", false],
    ["llvmpipe (LLVM 15.0.7, 256 bits)", false],
    [null, false],
  ])("%s → %s", async (name, expected) => {
    card(name);
    expect((await load()).supports3D()).toBe(expected);
  });

  it("gives up for the whole tab, not only this page", async () => {
    card("Adreno (TM) 640");
    const first = await load();
    expect(first.supports3D()).toBe(true);
    first.giveUp3D("crash");
    expect(first.supports3D()).toBe(false);
    expect((await load()).supports3D()).toBe(false);
  });

  it("crawling for seconds is hopeless; a slow phone, a freeze or a hidden tab is not", async () => {
    const { crawlWatch } = await load();
    const run = (gaps: number[]) => { const watch = crawlWatch(); return gaps.some((ms) => watch(ms)); };
    expect(run(Array(70).fill(125))).toBe(true);
    expect(run(Array(8).fill(1_000))).toBe(true);
    expect(run(Array(600).fill(45))).toBe(false);
    expect(run(Array.from({ length: 400 }, (_, i) => (i % 5 ? 150 : 40)))).toBe(false);
    expect(run([16, 1_900, 16, 16, 60_000, 16])).toBe(false);
    // A short trip to another tab: no hidden frame arrives, the first one back carries the whole gap.
    const watch = crawlWatch();
    const slow = [600, 600, 600, 600, 600].map((ms) => watch(ms));
    document.dispatchEvent(new Event("visibilitychange"));
    expect([...slow, watch(3_600)]).not.toContain(true);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    expect(run(Array(20).fill(1_000))).toBe(false);
  });
});
