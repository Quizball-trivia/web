import { describe, expect, it } from "vitest";
import { nextOpenSlotId, pitchLines, slotInDirection } from "../missingXi.navigation";

// 4-3-3 shape: GK bottom, back four, midfield three, front three.
const slots = [
  { id: "gk", x: 50, y: 90 },
  { id: "rb", x: 86, y: 72 },
  { id: "rcb", x: 62, y: 72 },
  { id: "lcb", x: 38, y: 72 },
  { id: "lb", x: 14, y: 72 },
  { id: "rcm", x: 78, y: 48 },
  { id: "cm", x: 50, y: 48 },
  { id: "lcm", x: 22, y: 48 },
  { id: "rw", x: 78, y: 22 },
  { id: "cf", x: 50, y: 22 },
  { id: "lw", x: 22, y: 22 },
];
const all = () => true;

describe("Missing XI keyboard navigation", () => {
  it("moves to the next open shirt, skipping named ones and wrapping", () => {
    const named = new Set(["lcb", "rcb"]);
    const open = (slot: { id: string }) => !named.has(slot.id);
    expect(nextOpenSlotId(slots, open, "lb")).toBe("rb");
    expect(nextOpenSlotId(slots, open, "rw")).toBe("gk");
    expect(nextOpenSlotId(slots, open, "rb", -1)).toBe("lb");
    expect(nextOpenSlotId(slots, open, null)).toBe("gk");
    expect(nextOpenSlotId(slots, open, null, -1)).toBe("rw");
  });

  // Barcelona 2011 as the demo draws it: curved lines (full-backs ahead of the centre-backs, wingers behind Messi).
  const curved = [
    { id: "gk", x: 50, y: 88 },
    { id: "rb", x: 84, y: 68 }, { id: "rcb", x: 62, y: 72 }, { id: "lcb", x: 38, y: 72 }, { id: "lb", x: 16, y: 68 },
    { id: "dm", x: 50, y: 54 },
    { id: "rcm", x: 68, y: 44 }, { id: "lcm", x: 32, y: 44 },
    { id: "rw", x: 80, y: 24 }, { id: "cf", x: 50, y: 18 }, { id: "lw", x: 20, y: 24 },
  ];

  it("groups curved formation lines and reads each left to right", () => {
    expect(pitchLines(curved).map((line) => line.map((slot) => slot.id))).toEqual([["gk"], ["lb", "lcb", "rcb", "rb"], ["dm"], ["lcm", "rcm"], ["lw", "cf", "rw"]]);
    expect(nextOpenSlotId(curved, all, "gk")).toBe("lb");
  });

  it("moves up and down one line at a time without wrapping", () => {
    expect(slotInDirection(curved, all, "rw", "up")).toBeNull();
    expect(slotInDirection(curved, all, "gk", "down")).toBeNull();
    expect(slotInDirection(curved, all, "lb", "up")).toBe("dm");
    expect(slotInDirection(curved, all, "dm", "up")).toBe("lcm");
    expect(slotInDirection(curved, (slot) => slot.id !== "dm", "lcb", "up")).toBe("lcm");
    expect(slotInDirection(curved, all, "rcm", "up")).toBe("rw");
  });
});
