import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { Collectible } from "@/features/collection-layouts/model";

const motion = vi.hoisted(() => ({ reduce: false }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => motion.reduce }));

const { UnlockMoment } = await import("../UnlockMoment");

const card = (rarity: "common" | "legendary"): Collectible => ({
  key: `p:${rarity}`, slot: "ball", owned: true, family: "road", step: 1, stepLabel: "L1", progress: null, ratio: 1, iconic: false, name: rarity,
  entry: { key: `p:${rarity}`, kind: "item", slot: "ball", owned: true, rarity, earnedOnly: true } as Collectible["entry"],
});
const play = (rarity: "common" | "legendary", onRevealed: (i: number) => void, onDone = vi.fn()) =>
  render(<UnlockMoment queue={[{ item: card(rarity), how: "", face: <span>face</span> }]} owner={null} onDone={onDone} onRevealed={onRevealed} />);

// motion's frame loop is shared by every test: drain it on the fake clock so no frame is left pending across tests.
const frames = async (ms: number) => { for (let t = 0; t < ms; t += 50) await act(async () => { vi.advanceTimersByTime(50); }); };

const two = (onRevealed: (i: number) => void, onDone = vi.fn()) =>
  render(<UnlockMoment queue={[{ item: card("legendary"), how: "", face: <span>face</span> }, { item: { ...card("common"), key: "p:second" }, how: "", face: <span>face</span> }]} owner={null} onDone={onDone} onRevealed={onRevealed} />);

describe("UnlockMoment reveal", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(async () => {
    cleanup();
    await frames(1_000);
    vi.useRealTimers();
  });

  const stage = () => document.querySelector("[data-unlock-stage]")?.getAttribute("data-unlock-stage");

  it("a legendary card: not reported when the flip starts, only once the face is up", async () => {
    motion.reduce = false;
    const onRevealed = vi.fn();
    play("legendary", onRevealed);
    expect(stage()).toBe("back");
    await act(async () => { vi.advanceTimersByTime(1_500); });
    expect(onRevealed).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(310); });
    expect(stage()).toBe("shown");
    expect(onRevealed).not.toHaveBeenCalled();
    await frames(1_000);
    expect(onRevealed).toHaveBeenCalledWith(0);
    expect(onRevealed).toHaveBeenCalledTimes(1);
  });

  it("closed mid-flip: nothing is reported", async () => {
    motion.reduce = false;
    const onRevealed = vi.fn();
    const onDone = vi.fn();
    play("legendary", onRevealed, onDone);
    fireEvent.click(document.querySelector("[data-unlock-stage]")!);
    expect(stage()).toBe("shown");
    await act(async () => { vi.advanceTimersByTime(100); });
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDone).toHaveBeenCalled();
    // Still mounted, as for a caller's exit animation, while the flip finishes: still nothing.
    await frames(1_000);
    expect(onRevealed).not.toHaveBeenCalled();
  });

  it("closed while face down: no reveal is reported", async () => {
    motion.reduce = false;
    const onRevealed = vi.fn();
    const onDone = vi.fn();
    play("legendary", onRevealed, onDone);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDone).toHaveBeenCalled();
    expect(onRevealed).not.toHaveBeenCalled();
  });

  it("a tap reports once the flip it starts is done; reduced motion shows the face from the start", async () => {
    motion.reduce = false;
    const tapped = vi.fn();
    const view = play("legendary", tapped);
    fireEvent.click(document.querySelector("[data-unlock-skip]")!);
    expect(tapped).not.toHaveBeenCalled();
    await frames(1_000);
    expect(tapped).toHaveBeenCalledWith(0);
    view.unmount();
    motion.reduce = true;
    const still = vi.fn();
    play("common", still);
    expect(still).toHaveBeenCalledWith(0);
  });

  it("Next stays disabled and unfocused until the flip has finished: Enter cannot skip a card that is still turning", async () => {
    motion.reduce = false;
    const onRevealed = vi.fn();
    two(onRevealed);
    const next = () => document.querySelector<HTMLButtonElement>("[data-unlock-next]");
    const position = () => document.querySelector("[data-unlock-stage] p span")?.textContent;
    fireEvent.click(document.querySelector("[data-unlock-skip]")!);
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(next()?.disabled).toBe(true);
    expect(document.activeElement).not.toBe(next());
    fireEvent.keyDown(next()!, { key: "Enter" });
    fireEvent.click(next()!);
    expect(position()).toBe("1 / 2");
    expect(onRevealed).not.toHaveBeenCalled();
    await frames(1_000);
    expect(onRevealed).toHaveBeenCalledWith(0);
    expect(next()?.disabled).toBe(false);
    expect(document.activeElement).toBe(next());
    fireEvent.click(next()!);
    expect(position()).toBe("2 / 2");
  });

  it("reduced motion: Next is ready at once", () => {
    motion.reduce = true;
    two(vi.fn());
    const next = document.querySelector<HTMLButtonElement>("[data-unlock-next]")!;
    expect(next.disabled).toBe(false);
    expect(document.activeElement).toBe(next);
  });
  it("two moments open: Escape closes only the top-most one", async () => {
    motion.reduce = true;
    const under = vi.fn();
    const over = vi.fn();
    render(<UnlockMoment queue={[{ item: card("common"), how: "", face: <span>face</span> }]} owner={null} onDone={under} layer="unlock" />);
    render(<UnlockMoment queue={[{ item: { ...card("legendary"), key: "p:crate" }, how: "", face: <span>face</span> }]} owner={null} onDone={over} />);
    await act(async () => { fireEvent.keyDown(window, { key: "Escape" }); });
    expect(over).toHaveBeenCalledTimes(1);
    expect(under).not.toHaveBeenCalled();
  });

  it("a card shown again face up does not flip; its Equip follows the caller's state", async () => {
    motion.reduce = false;
    const onRevealed = vi.fn();
    const onEquip = vi.fn(async () => true);
    const { rerender } = render(<UnlockMoment queue={[{ item: card("legendary"), how: "", face: <span>face</span>, faceUp: true, equip: "busy" }]} owner={null} onDone={vi.fn()} onRevealed={onRevealed} onEquip={onEquip} />);
    expect(stage()).toBe("shown");
    expect(onRevealed).toHaveBeenCalledWith(0);
    const button = () => document.querySelector<HTMLButtonElement>("[data-unlock-equip]")!;
    await frames(600);
    expect(button().disabled).toBe(true);
    expect(button().textContent).toBe("Equipping…");
    fireEvent.click(button());
    expect(onEquip).not.toHaveBeenCalled();
    rerender(<UnlockMoment queue={[{ item: card("legendary"), how: "", face: <span>face</span>, faceUp: true, equip: "done" }]} owner={null} onDone={vi.fn()} onRevealed={onRevealed} onEquip={onEquip} />);
    expect(button().textContent).toBe("Equipped");
  });
});
