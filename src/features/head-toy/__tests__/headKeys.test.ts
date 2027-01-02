import { describe, expect, it, vi } from "vitest";
import { HeadKeys, pressOf } from "../headKeys";
import { CLUBS, dealCup, facesOf, firstPair } from "../clubs";

describe("the buttons of two people", () => {
  it("follows every finger by itself", () => {
    const keys = new HeadKeys();
    keys.hold("p1", "left:right", 0); keys.hold("p2", "left:kick", 0); keys.hold("p3", "right:left", 0); keys.until(1); keys.seen();
    expect(keys.read("left")).toEqual({ left: false, right: true, jump: false, kick: true });
    keys.hold("p1", "left:left", 5); keys.hold("p2", null, 5); keys.until(6); keys.seen();
    expect(keys.read("left")).toEqual({ left: true, right: false, jump: false, kick: false });
    expect(keys.read("right").left).toBe(true);
  });
  it("plays a press for as long as it lasted, however late the match hears of it", () => {
    const keys = new HeadKeys();
    keys.hold("p1", "left:right", 20); keys.hold("p1", null, 215);
    let steps = 0;
    for (let at = 8; at <= 250; at += 8) { keys.until(at); if (keys.read("left").right) steps += 1; keys.seen(); }
    expect(steps * 8).toBeGreaterThan(185); expect(steps * 8).toBeLessThan(210);
  });
  it("keeps a short tap for the whistle, not for ever", () => {
    const keys = new HeadKeys();
    keys.hold("p1", "left:jump", 100); keys.hold("p1", null, 120);
    keys.until(300); expect(keys.read("left").jump).toBe(true);
    keys.until(360); expect(keys.read("left").jump).toBe(false);
  });
  it("tells the screen when all is let go of", () => {
    const keys = new HeadKeys(), heard = vi.fn(), stop = keys.watch(heard);
    keys.hold("kKeyD", "left:right", 0); keys.until(1); keys.clear();
    expect(heard).toHaveBeenCalledTimes(2);
    expect(keys.has("left:right")).toBe(false); expect(keys.read("left").right).toBe(false);
    stop(); keys.hold("kKeyD", "left:right", 2);
    expect(heard).toHaveBeenCalledTimes(2);
  });
  it("gives a lone player both halves of the keyboard", () => {
    expect(pressOf("ArrowUp", 1)).toBe("left:jump"); expect(pressOf("KeyW", 1)).toBe("left:jump");
    expect(pressOf("ArrowUp", 2)).toBe("right:jump"); expect(pressOf("KeyX", 2)).toBeNull();
  });
});
describe("the clubs", () => {
  it("has the league's 18, each once", () => { expect(CLUBS).toHaveLength(18); expect(new Set(CLUBS.map(({ id }) => id)).size).toBe(18); expect(new Set(CLUBS.map(({ short }) => short)).size).toBe(18); });
  it("deals a cup without the player's own club or a repeat", () => {
    for (const { id } of CLUBS) for (let i = 0; i < 20; i += 1) { const cup = dealCup(id, 4); expect(new Set([id, ...cup]).size).toBe(5); }
    for (let i = 0; i < 50; i += 1) { const [a, b] = firstPair(); expect(a).not.toBe(b); }
  });
  it("never puts the same head on both sides", () => { for (const a of CLUBS) for (const b of CLUBS) if (a !== b) { const { left, right } = facesOf(a.id, b.id); expect(left).not.toBe(right); } });
});
