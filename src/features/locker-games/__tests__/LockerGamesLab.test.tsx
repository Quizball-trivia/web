import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import { LockerGamesLab } from "../LockerGamesLab";
import { BALLS, CELEBRATION_SIGNATURE, CELEBRATIONS, ENTRANCES, sampleMosaic, tifoGrid, tifoSignature } from "../items";

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("locker items as games read them", () => {
  it("gives every store celebration a beat, icon and accent", () => {
    for (const c of CELEBRATIONS) expect(CELEBRATION_SIGNATURE[c.id], c.id).toBeDefined();
  });

  it("plays a team tifo in the owner's colours and keeps a picture tifo's picture", () => {
    const hoops = tifoSignature("hoops", ["#123456", "#FEDCBA"]);
    expect(hoops.motif).toBe("hoops");
    expect(hoops.palette).toContain("#123456");
    expect(hoops.palette).toContain("#FEDCBA");
    const lion = tifoSignature("roaring-lion", ["#123456", "#FEDCBA"]);
    expect(lion.motif).toBe("picture");
    expect(lion.sprite).not.toBeNull();
    const grid = sampleMosaic(lion.sprite!, 30);
    expect(grid).toHaveLength(13);
    expect(grid[0]).toHaveLength(30);
    // The picture's final tableau has figure cards in it, not an empty wall.
    expect(grid.flat().some((v) => v > 0)).toBe(true);
  });

  it("folds every entrance into a grid", () => {
    for (const t of ENTRANCES) {
      const grid = tifoGrid(tifoSignature(t.id, ["#1E9E4A", "#FFFFFF"]), 12, 6);
      expect(grid, t.id).toHaveLength(6);
      expect(grid.flat().every((v) => Number.isInteger(v) && v >= 0), t.id).toBe(true);
    }
  });
});

describe("/dev/locker-games", () => {
  it("shows the same items in five games, each with its own translation", () => {
    render(<LockerGamesLab />);
    for (const id of ["tenable", "darts", "race", "auction", "ttt"]) {
      const scene = document.querySelector(`[data-locker-scene="${id}"]`) as HTMLElement;
      expect(scene, id).not.toBeNull();
      for (const row of ["Entrance", "Ball", "Celebration", "Rival sees"]) expect(within(scene).getByText(row)).toBeInTheDocument();
    }
    // Games without a place for a ball say so instead of forcing it.
    for (const id of ["tenable", "auction", "ttt"]) {
      const scene = document.querySelector(`[data-locker-scene="${id}"]`) as HTMLElement;
      const ball = within(scene).getByText("Ball").nextElementSibling;
      expect(ball?.textContent, id).toMatch(/^Not used/);
    }
  });

  it("prints the picked ball on the darts flights and the race's ball", () => {
    render(<LockerGamesLab initial={{ ball: "goldflow26" }} />);
    const darts = document.querySelector('[data-locker-scene="darts"]') as HTMLElement;
    const hrefs = () => Array.from(darts.querySelectorAll("pattern image")).map((i) => i.getAttribute("href"));
    expect(hrefs()).toContain("/assets/balls/toon/goldflow26.webp");
    const other = BALLS.find((b) => b.id === "triads78")!;
    act(() => {
      fireEvent.click(screen.getByRole("radio", { name: new RegExp(other.name) }));
    });
    expect(hrefs()).toContain("/assets/balls/toon/triads78.webp");
    const race = document.querySelector('[data-locker-scene="race"]') as HTMLElement;
    expect(Array.from(race.querySelectorAll("img")).map((i) => i.getAttribute("src"))).toContain("/assets/balls/toon/triads78.webp");
  });

  it("names the owned celebration in every scene", () => {
    render(<LockerGamesLab initial={{ celebration: "heart", mode: "off" }} />);
    for (const id of ["tenable", "darts", "race", "auction", "ttt"]) {
      const scene = document.querySelector(`[data-locker-scene="${id}"]`) as HTMLElement;
      expect(within(scene).getAllByText("Heart Hands").length, id).toBeGreaterThan(0);
    }
  });

  it("Full starts at the beginning of the moment; Off draws its end state with no figure on the board", () => {
    const { unmount } = render(<LockerGamesLab />);
    let tenable = document.querySelector('[data-locker-scene="tenable"]') as HTMLElement;
    // Full, before any frame: the count-in, an empty tower.
    expect(tenable.querySelector("[data-tenable-list-end]")).toBeNull();
    expect(tenable.querySelector('[data-tenable-slot="10"]')?.getAttribute("data-tenable-state")).toBe("hidden");
    unmount();

    render(<LockerGamesLab initial={{ mode: "off" }} />);
    tenable = document.querySelector('[data-locker-scene="tenable"]') as HTMLElement;
    expect(tenable.querySelector("[data-tenable-list-end]")).not.toBeNull();
    expect(tenable.querySelector('[data-tenable-slot="10"]')?.getAttribute("data-tenable-state")).toBe("found");
    expect((tenable.querySelector("[data-locker-figure]") as HTMLElement).style.opacity).toBe("0");
    expect(screen.getByRole("radio", { name: "Off" })).toHaveAttribute("aria-checked", "true");
  });

  it("reduced motion shows the still and never starts a frame loop", () => {
    const raf = vi.fn(() => 1);
    vi.stubGlobal("requestAnimationFrame", raf);
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
    render(<LockerGamesLab />);
    const tenable = document.querySelector('[data-locker-scene="tenable"]') as HTMLElement;
    expect(tenable.querySelector("[data-tenable-list-end]")).not.toBeNull();
    expect(window.__lockerFrames ?? []).toHaveLength(0);
  });
});
