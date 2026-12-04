import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/features/zone-match/zoneMatch3d.webgl", () => ({ useWebGL: () => false }));
vi.mock("@/features/zone-match/api/zoneItems", () => ({ useBundleQuote: () => ({ isError: false }) }));
const my = vi.hoisted(() => ({ ball: "classic", celebration: "classic", tifo: "matchday-mix" }));
vi.mock("../quizMatchItems", () => ({ BUY_ERROR: {}, useQuizMatchItems: () => ({ ready: true, my }) }));

import { LoadoutChips, equippedName } from "../CosmeticsShop";

const chip = (section: string) => document.querySelector(`[data-loadout-chip="${section}"]`)?.textContent ?? "";

beforeEach(() => {
  Object.assign(my, { ball: "classic", celebration: "classic", tifo: "matchday-mix" });
});

describe("pick-screen loadout chips", () => {
  it("name the Season Road ball, celebration and tifo the locker has equipped", () => {
    Object.assign(my, { ball: "road-ball", celebration: "road-celebration", tifo: "road-tifo" });
    render(<LoadoutChips onChange={() => undefined} />);
    expect(chip("balls")).toContain("Floodlight Ball");
    expect(chip("celebrations")).toContain("Floodlight Slide");
    expect(chip("tifos")).toContain("Rising Star");
    expect(chip("celebrations")).not.toContain("Classic Jump");
    expect(chip("tifos")).not.toContain("Matchday Mix");
  });

  it("shop items keep their shop names", () => {
    render(<LoadoutChips onChange={() => undefined} />);
    expect(chip("celebrations")).toContain("Classic Jump");
    expect(chip("tifos")).toContain("Matchday Mix");
  });

  it("an id this build doesn't know shows the slot's word, never another item's name", () => {
    Object.assign(my, { ball: "ball-from-the-future", celebration: "celebration-from-the-future", tifo: "tifo-from-the-future" });
    render(<LoadoutChips onChange={() => undefined} />);
    expect(chip("balls")).toContain("Ball");
    expect(chip("celebrations")).toContain("Celebration");
    expect(chip("tifos")).toContain("Tifo");
    expect(chip("celebrations")).not.toContain("Classic Jump");
    expect(chip("tifos")).not.toContain("Matchday Mix");
    expect(document.querySelector('[data-loadout-chip="balls"] img')?.getAttribute("src")).toBe("/assets/balls/toon/classic.webp");
  });

  it("Road names follow the viewer's language; a Road id in the wrong slot is not borrowed", () => {
    expect(equippedName("celebration", "road-celebration-live", "de")).toBe("Himmelsschere");
    expect(equippedName("ball", "season3-road", "en")).toBe("Season Pass Ball · S3");
    expect(equippedName("tifo", "road-ball", "en")).toBe("Tifo");
  });
});
