import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

let params = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(params), usePathname: () => "/store/road", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("../RoadRewardArt", async (importOriginal) => ({ ...(await importOriginal<object>()), RoadRewardArt: () => null, RewardFit: () => null }));
vi.mock("../useRoad", async (orig) => {
  const { toRoadModel, roadProgress } = await import("../model");
  const { devRoadView } = await import("../devRoad");
  const road = toRoadModel(devRoadView(1410))!;
  const state = { road, progress: roadProgress(road), xpPerGame: 85, member: true, loading: false, off: false, failed: false, viewer: "member", retry: () => undefined };
  return { ...(await orig<object>()), useRoad: () => state };
});
vi.mock("../usePass", async (orig) => ({ ...(await orig<object>()), useSeasonPass: () => ({ state: "locked", offer: null, priceCents: 799, loading: false, dev: false }) }));
vi.mock("../PassPanel", () => ({ PassPanel: () => null, PassCheckout: () => null, openPassSheet: () => undefined }));

import { SeasonRoad } from "../SeasonRoad";

const tile = (level: number) => document.querySelector<HTMLButtonElement>(`[data-road-tile="${level}"]`)!;

describe("Season Road tile row keyboard", () => {
  it("is one tab stop, and the arrow keys move the focus with the selection", () => {
    Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
    render(<SeasonRoad />);
    const opened = Number(document.querySelector("[aria-current='true'][data-road-tile]")!.getAttribute("data-road-tile"));
    const tabStops = Array.from(document.querySelectorAll<HTMLElement>("[data-road-tile]")).filter((el) => el.tabIndex === 0);
    expect(tabStops.map((el) => Number(el.dataset.roadTile))).toEqual([opened]);
    expect(screen.getByRole("group", { name: /1.+50/ }).hasAttribute("tabindex")).toBe(false);

    tile(opened).focus();
    fireEvent.keyDown(tile(opened), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tile(opened + 1));
    expect(tile(opened + 1).getAttribute("aria-current")).toBe("true");
    expect(tile(opened + 1).tabIndex).toBe(0);
    expect(tile(opened).tabIndex).toBe(-1);

    fireEvent.keyDown(tile(opened + 1), { key: "ArrowLeft" });
    fireEvent.keyDown(tile(opened), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tile(opened - 1));
    fireEvent.keyDown(tile(opened - 1), { key: "Home" });
    expect(document.activeElement).toBe(tile(1));
    fireEvent.keyDown(tile(1), { key: "End" });
    expect(document.activeElement).toBe(tile(50));
  });

  it("follows a link to another level with the focus too", () => {
    Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
    params = "road=10";
    const view = render(<SeasonRoad />);
    tile(10).focus();
    params = "road=40";
    view.rerender(<SeasonRoad />);
    expect(tile(40).getAttribute("aria-current")).toBe("true");
    expect(document.activeElement).toBe(tile(40));
    params = "";
  });
});
