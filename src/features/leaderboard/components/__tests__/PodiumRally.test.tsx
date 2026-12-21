import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { CardFigure } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE } from "@/features/card-animations/moves";
import { PodiumRally } from "../PodiumRally";

let frames: Map<number, FrameRequestCallback>;
let nextId = 0;
// Never reset: the shared ticker forgets a slow device only after a quiet spell on this clock.
let now = 0;
let lowEnd = false;

vi.mock("@/lib/lowEndDevice", () => ({ lowEndDevice: () => lowEnd }));
let observers: ((entries: { isIntersecting: boolean }[]) => void)[] = [];

beforeEach(() => {
  frames = new Map();
  now += 10_000;
  observers = [];
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    nextId += 1;
    frames.set(nextId, cb);
    return nextId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        observers.push(cb);
      }
      observe() {}
      disconnect() {}
    },
  );
  // The first play as early as it comes (1.2 s), the rest of the planning deterministic.
  vi.spyOn(Math, "random").mockReturnValue(0);
  // The podium measures its figures and blocks: #1 in the middle, #2 to its left, the layer at the origin.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const block = this.getAttribute("data-podium-block");
    const rank = block ?? this.closest("[data-podium-figure]")?.getAttribute("data-podium-figure");
    const left = rank === "2" ? 0 : rank === "1" ? 120 : 0;
    const box = (top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h, width: w, height: h, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
    if (block) return box(rank === "1" ? 300 : 330, 110, 60);
    if (rank) return box(rank === "1" ? 100 : 130, 100, 200);
    return box(0, 0, 0);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function tick(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) {
    now += 1000 / 60;
    const pending = [...frames.values()];
    frames.clear();
    for (const cb of pending) cb(now);
  }
}

function makePodium() {
  const rig = { apply: vi.fn() };
  const second = { apply: vi.fn() };
  return {
    rig,
    ui: (
      <div>
        {([1, 2] as const).map((rank) => (
          <div key={rank} data-podium-figure={rank}>
            <div data-podium-body />
            <div data-podium-block={rank} />
          </div>
        ))}
        <PodiumRally ranks={[1, 2]} rigs={{ 1: rig, 2: second }} headTop={{}} />
      </div>
    ),
  };
}

describe.each([false, true])("PodiumRally (low-end device: %s)", (weak) => {
  it("plays on the figures' shared frame loop, and stops it off screen", () => {
    lowEnd = weak;
    const { rig, ui } = makePodium();
    render(
      <>
        {ui}
        <CardFigure customization={{ skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" }} animation="keepy-ups" />
      </>,
    );
    act(() => observers.forEach((cb) => cb([{ isIntersecting: true }])));
    // The podium and a card figure: one requestAnimationFrame loop between them.
    expect(frames.size).toBe(1);
    expect(rig.apply).toHaveBeenLastCalledWith(PORTRAIT_POSE);
    rig.apply.mockClear();
    act(() => tick(1));
    // The boot-on-ball portrait is static. No writes until the shared rally starts.
    expect(rig.apply).not.toHaveBeenCalled();
    expect(document.querySelector<HTMLElement>("[data-podium-ball]")!.style.visibility).toBe("hidden");
    expect(frames.size).toBe(1);
    // A play (by 2.4 s): the ball comes out and moves every frame.
    const ball = document.querySelector<HTMLElement>("[data-podium-ball]")!;
    const seen = new Set<string>();
    for (let i = 0; i < 120; i += 1) {
      act(() => tick(1 / 60));
      if (ball.style.visibility === "") seen.add(ball.style.transform);
    }
    // 60 frames a second, or ~30 on a weak device.
    expect(seen.size).toBeGreaterThan(20);
    if (weak) expect(seen.size).toBeLessThan(40);
    else expect(seen.size).toBeGreaterThan(50);
    act(() => observers.forEach((cb) => cb([{ isIntersecting: false }])));
    rig.apply.mockClear();
    act(() => tick(0.5));
    expect(frames.size).toBe(0);
    expect(rig.apply).not.toHaveBeenCalled();
  });
});
