import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { RevealEntry } from "../Reveal";

const motionPref = vi.hoisted(() => ({ reduce: false }));
const sound = vi.hoisted(() => ({ playSfx: vi.fn(), preloadSfx: vi.fn() }));
vi.mock("motion/react", async (orig) => ({ ...(await orig<typeof import("motion/react")>()), useReducedMotion: () => motionPref.reduce }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string, v?: { count?: string }) => (v?.count ? `${key} ${v.count}` : key) }) }));
vi.mock("@/lib/sounds/gameSounds", () => ({ playSfx: sound.playSfx, preloadSfx: sound.preloadSfx }));
vi.mock("../LinePreview", () => ({ LinePreview: () => null, useBuyer: () => ({}), lineEntry: () => ({}) }));
vi.mock("@/components/AvatarPreview", () => ({ AvatarPreview: () => null }));
vi.mock("@/features/zone-match/AvatarFullBody", () => ({ AvatarFullBody: () => null, applyFullBodyPose: () => {} }));
vi.mock("@/features/profile/season3/collection/ItemThumb", () => ({ ItemThumb: () => null }));
vi.mock("@/features/play-redesign/cosmetics/CosmeticsShop", () => ({ CelebrationFigure: () => <i data-testid="celebration" /> }));

const { ChestOpening } = await import("../ChestOpening");

const entries: RevealEntry[] = [
  { line: { kind: "coins", coins: 3000 } },
  { line: { kind: "cosmetic", slot: "celebration", slug: "zm_cel_orbit", itemId: "orbit", rarity: "legendary", name: { en: "Orbit" } }, convertedTo: 750 },
  { line: { kind: "cosmetic", slot: "ball", slug: "zm_ball_moonrock", itemId: "moonrock", rarity: "rare", name: { en: "Moonrock" } } },
];
beforeEach(() => { vi.useFakeTimers(); motionPref.reduce = false; vi.clearAllMocks(); vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null); });
let loaded = true;
beforeEach(() => { loaded = true; vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockImplementation(() => loaded); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const wait = (ms: number) => { for (let t = 0; t < ms; t += 50) act(() => { vi.advanceTimersByTime(50); }); };
const tap = () => fireEvent.click(document.querySelector("[data-chest-seal]")!);
const items = () => [...document.querySelectorAll("[data-reveal-item]")].map((el) => el.getAttribute("data-reveal-item"));

it("waits for one tap, then shows every item by itself and ends on all of them", () => {
  const onClose = vi.fn();
  render(<ChestOpening tier="season_set" name="Set" entries={entries} onClose={onClose} />);
  wait(3000);
  expect(sound.playSfx).not.toHaveBeenCalled();
  tap();
  const seen = new Set<string>();
  for (let t = 0; t < 15_000 && !document.querySelector("[data-reveal-finale]"); t += 50) {
    wait(50);
    for (const el of document.querySelectorAll("[data-reveal-step]")) seen.add(el.getAttribute("data-reveal-step")!);
  }
  expect([...seen].at(-1)).toBe("zm_cel_orbit");
  expect(seen.size).toBe(3);
  expect(items()).toEqual(["coins", "zm_cel_orbit", "zm_ball_moonrock"]);
  expect(screen.getByText("store.rm.owned 750")).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(document.querySelector("[data-reveal-collect]")!);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("skip goes straight to everything and stops the rest", () => {
  render(<ChestOpening tier="season_set" name="Set" entries={entries} onClose={vi.fn()} />);
  tap();
  wait(700);
  fireEvent.click(document.querySelector("[data-reveal-skip]")!);
  expect(items()).toHaveLength(3);
  sound.playSfx.mockClear();
  wait(12_000);
  expect(sound.playSfx).not.toHaveBeenCalled();
});

it("with reduced motion one tap shows everything at once", () => {
  motionPref.reduce = true;
  render(<ChestOpening tier="season_set" name="Set" entries={entries} onClose={vi.fn()} />);
  tap();
  expect(items()).toHaveLength(3);
});

it("opens a bundle of one item", () => {
  render(<ChestOpening tier="starter_kit" name="Set" entries={entries.slice(0, 1)} onClose={vi.fn()} />);
  tap();
  wait(9000);
  expect(items()).toEqual(["coins"]);
});

it("waits for its pictures after the tap, but not for ever", () => {
  loaded = false;
  render(<ChestOpening tier="season_set" name="Set" entries={entries} onClose={vi.fn()} />);
  tap();
  wait(3000);
  expect(sound.playSfx).not.toHaveBeenCalled();
  loaded = true;
  wait(600);
  expect(sound.playSfx).toHaveBeenCalledWith("openingPackShake");
  cleanup();
  sound.playSfx.mockClear();
  loaded = false;
  render(<ChestOpening tier="season_set" name="Set" entries={entries} onClose={vi.fn()} />);
  tap();
  wait(5000);
  expect(sound.playSfx).toHaveBeenCalled();
});

it("stops while the tab is hidden and goes on where it was", () => {
  render(<ChestOpening tier="season_set" name="Set" entries={entries} onClose={vi.fn()} />);
  tap();
  wait(500);
  let hidden = true;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  fireEvent(document, new Event("visibilitychange"));
  sound.playSfx.mockClear();
  wait(20_000);
  expect(sound.playSfx).not.toHaveBeenCalled();
  hidden = false;
  fireEvent(document, new Event("visibilitychange"));
  wait(500);
  expect(sound.playSfx).toHaveBeenCalledWith("openingCardsBurst");
  expect(document.querySelector("[data-reveal-finale]")).toBeNull();
  wait(9000);
  expect(items()).toHaveLength(3);
});
