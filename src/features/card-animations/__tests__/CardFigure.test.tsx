import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { CardFigure, headTopOf } from "../CardFigure";
import { FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import { BALL_R, HEAD_TOP } from "../moves";
import { FigurePlayBudgetProvider } from "../playBudget";

const CUSTOMIZATION = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };

let reduce = false;
let frames: Map<number, FrameRequestCallback>;
let nextId = 0;
let now = 0;
let observe: ((entries: { isIntersecting: boolean }[]) => void) | null = null;

beforeEach(() => {
  reduce = false;
  frames = new Map();
  now = 0;
  observe = null;
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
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
        observe = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Runs the pending animation frames for `seconds` of wall clock, 60 per second. */
function tick(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i += 1) {
    now += 1000 / 60;
    const pending = [...frames.values()];
    frames.clear();
    for (const cb of pending) cb(now);
  }
}

const ballOf = (container: HTMLElement) => {
  const el = container.querySelector<HTMLElement>("[data-card-animation] .isolate > div:last-child");
  // Placed by transform, in shares of the ball's own size: back to shares of the stage.
  const m = el && /translate\(([-\d.]+)%, ([-\d.]+)%\)/.exec(el.style.transform);
  return m ? `${((parseFloat(m[1]) * 2 * BALL_R) / FULL_W).toFixed(2)} ${((parseFloat(m[2]) * 2 * BALL_R) / FULL_H).toFixed(2)}` : "";
};

const visible = (on: boolean) => act(() => observe?.([{ isIntersecting: on }]));

describe("CardFigure", () => {
  it("draws the plain figure without an animation", () => {
    const { container } = render(<CardFigure customization={CUSTOMIZATION} animation={null} />);
    expect(container.querySelector("[data-card-animation]")).toBeNull();
  });

  it("plays once on screen, stops while hidden, and resumes where it was", () => {
    const { container } = render(<CardFigure customization={CUSTOMIZATION} animation="keepy-ups" replay={1} />);
    expect(frames.size).toBe(0);
    visible(true);
    expect(frames.size).toBe(1);
    const rest = ballOf(container);
    tick(0.9);
    const midAir = ballOf(container);
    expect(midAir).not.toBe(rest);
    visible(false);
    expect(frames.size).toBe(0);
    // Time passes while hidden; nothing runs, and coming back continues from the same moment.
    now += 5000;
    visible(true);
    tick(1 / 60);
    const resumed = ballOf(container);
    expect(resumed).not.toBe(rest);
    const [x0] = midAir.split(" ").map(parseFloat);
    const [x1] = resumed.split(" ").map(parseFloat);
    expect(Math.abs(x1 - x0)).toBeLessThan(3);
  });

  it("with reduced motion: the still pose, no loop, even on screen", () => {
    reduce = true;
    const { container } = render(<CardFigure customization={CUSTOMIZATION} animation="rainbow-flick" />);
    visible(true);
    expect(frames.size).toBe(0);
    expect(container.querySelector<HTMLElement>("[data-card-animation] .isolate")?.style.visibility).toBe("");
  });

  it("in a play budget: only the figures whose turn it is move, and the turn passes on", () => {
    const ids = ["keepy-ups", "nod", "big-wave"] as const;
    const observers: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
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
    const { container } = render(
      <FigurePlayBudgetProvider max={1}>
        {ids.map((id) => (
          <CardFigure key={id} customization={CUSTOMIZATION} animation={id} />
        ))}
      </FigurePlayBudgetProvider>,
    );
    act(() => observers.forEach((cb) => cb([{ isIntersecting: true }])));
    // A figure's pose: its legs' placement (idling sways it) and its ball.
    const balls = () =>
      ids.map((id) => {
        const el = container.querySelector<HTMLElement>(`[data-card-animation="${id}"]`)!;
        return `${el.querySelector("svg g")?.getAttribute("transform")} ${ballOf(el)}`;
      });
    const moved = (before: string[], after: string[]) => before.map((b, i) => b !== after[i]);
    // One shared frame loop, whatever the number of figures.
    expect(frames.size).toBe(1);
    const start = balls();
    act(() => tick(1.6));
    const first = moved(start, balls());
    expect(first.filter(Boolean)).toHaveLength(1);
    // Every figure gets a turn within a few plays.
    const seen = new Set<number>([first.indexOf(true)]);
    for (let i = 0; i < 12 && seen.size < ids.length; i += 1) {
      const before = balls();
      act(() => tick(1));
      moved(before, balls()).forEach((m, k) => m && seen.add(k));
    }
    expect(seen.size).toBe(ids.length);
  });

  it("two at a time: one shared frame loop, and the two turns start apart", () => {
    const ids = ["keepy-ups", "nod", "big-wave"] as const;
    const observers: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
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
    const { container } = render(
      <FigurePlayBudgetProvider max={2}>
        {ids.map((id) => (
          <CardFigure key={id} customization={CUSTOMIZATION} animation={id} />
        ))}
      </FigurePlayBudgetProvider>,
    );
    act(() => observers.forEach((cb) => cb([{ isIntersecting: true }])));
    const poses = () => ids.map((id) => container.querySelector(`[data-card-animation="${id}"] svg g`)?.getAttribute("transform"));
    const start = poses();
    expect(frames.size).toBe(1);
    // Both turns idle first (they move from the start); the first trick starts at 0.9 s, the second 1.4 s later.
    act(() => tick(0.2));
    const live = poses().map((p, i) => p !== start[i]);
    expect(live.filter(Boolean)).toHaveLength(2);
    expect(frames.size).toBe(1);
    const turnStarts = () => [...container.querySelectorAll<HTMLElement>("[data-card-animation] .isolate > div:last-child")].map((el) => el.style.transform);
    const rest = turnStarts();
    act(() => tick(1.2));
    const atOne = turnStarts().map((t, i) => t !== rest[i]).filter(Boolean).length;
    act(() => tick(1.6));
    const atTwo = turnStarts().map((t, i) => t !== rest[i]).filter(Boolean).length;
    expect(atOne).toBe(1);
    expect(atTwo).toBe(2);
  });

  it("plans headers on top of the look's own hair", () => {
    expect(Math.abs(headTopOf(CUSTOMIZATION) - HEAD_TOP)).toBeLessThanOrEqual(2);
    expect(headTopOf({ ...CUSTOMIZATION, hair: "hair_high_afro" })).toBeLessThan(headTopOf(CUSTOMIZATION) - 20);
    expect(headTopOf({ ...CUSTOMIZATION, hair: "hair_buzz" })).toBeGreaterThan(headTopOf(CUSTOMIZATION));
  });
});
