import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";

import { en } from "../copy/en";
import { ka } from "../copy/ka";
import { frameRefOf, resolveFrame } from "../display";
import { FlairFrame, frameKey, isEarned } from "../FlairFrame";
import { frameWindow } from "../FrameWindowFigure";

const base = { copy: en, locale: "en", tier: "Captain" as const };
// The server files the Road frames under kind "store" (backend frameKindOf).
const served = (item: string) => ({ item, kind: "store" as const, stamp: null });

describe("Season Road frames", () => {
  it.each([
    ["frame_road", "road", en.badges.season_road.toUpperCase()],
    ["frame_road_finisher", "finisher", en.titles.road_finisher.toUpperCase()],
  ] as const)("%s draws the Road's own frame, not the tier card", (item, look, stamp) => {
    const ref = frameRefOf(served(item), en, "en");
    expect(ref).toEqual({ kind: "road", look, stamp });
    expect(resolveFrame({ ...base, customization: { skin: "s" }, itemsEnabled: true, flairFrame: served(item) })).toMatchObject({ kind: "road", look });
    // Without flair (an avatar's own frame id): only while items are on, like store frames.
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: item }, itemsEnabled: true })).toMatchObject({ kind: "road", look });
    expect(resolveFrame({ ...base, customization: { skin: "s", frame: item }, itemsEnabled: false })).toEqual({ kind: "tier", tier: "Captain" });

    expect(isEarned(ref!)).toBe(true);
    expect(frameKey(ref!)).toBe(item);
    expect(frameWindow(ref!)).toEqual({ inset: 22, feet: 273 });

    const { container } = render(<FlairFrame frame={ref!} words labelled />);
    expect(container.querySelector(`[data-flair-frame="${item}"]`)).not.toBeNull();
    expect(container.querySelector(`[data-road-frame="${look}"]`)).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[role=img]")!.getAttribute("aria-label")).toMatch(/^Earned frame, /);
  });

  it("stamps the plate only on cards, in the viewer's language (Georgian keeps its case)", () => {
    const ref = frameRefOf(served("frame_road"), ka, "ka")!;
    expect(ref).toMatchObject({ kind: "road", stamp: ka.badges.season_road });
    const row = render(<FlairFrame frame={ref} size="row" />);
    expect(row.container.querySelector("text")).toBeNull();
    const card = render(<FlairFrame frame={ref} words />);
    expect(card.container.querySelector("text")!.textContent).toBe(ka.badges.season_road);
  });

  it("only the finisher moves, and only on cards", () => {
    const finisher = frameRefOf(served("frame_road_finisher"), en, "en")!;
    const road = frameRefOf(served("frame_road"), en, "en")!;
    expect(render(<FlairFrame frame={finisher} animate />).container.querySelector("[data-animated]")).not.toBeNull();
    expect(render(<FlairFrame frame={finisher} animate size="row" />).container.querySelector("[data-animated]")).toBeNull();
    expect(render(<FlairFrame frame={road} animate />).container.querySelector("[data-animated]")).toBeNull();
  });
});
