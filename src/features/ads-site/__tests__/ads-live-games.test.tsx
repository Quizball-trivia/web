import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setPagePreview, tellPreviewShown, whenPreviewShown } from "@/features/ads/sponsors/pagePreview";
import { buildScene } from "@/features/zone-match/storyboard/storyboard.fixtures";
import type { CreativeDraft } from "../api/adsTypes";
import { ColourField } from "../components/ColourField";
import { GameShow } from "../components/GameShow";
import { AdsSiteProvider, DEFAULT_BRAND } from "../context";
import { kickOffScript } from "../live/kickOffScript";
import { CLOSEST, KICK_OFF_CATEGORIES, KICK_OFF_CONTENT, LONGSHOT, LONGSHOT_SAYS } from "../live/liveContent";
import { LIVE_GAMES, boardsOf, readFromGame, readFromPage } from "../live/liveProtocol";

const device = vi.hoisted(() => ({ has3d: true }));
vi.mock("@/lib/graphics/support3d", async (original) => ({ ...(await original<object>()), supports3D: () => device.has3d, useSupports3D: () => device.has3d }));

const LUMO: CreativeDraft = { text: "Lumo", line: "lumo.com", bg: "#0B7F86", fg: "#FFFFFF", imageUrl: null };

describe("the sample games", () => {
  it("plays a whole Kick Off by the rules: attacks for both, goals, one right answer at most, never a number question", () => {
    const { frames } = buildScene(kickOffScript, 0, undefined, KICK_OFF_CATEGORIES, KICK_OFF_CONTENT);
    const states = frames.map((frame) => frame.state);
    expect(states[0].battleStep).toBe("mcq");
    expect(states.every((s) => s.stage === "play" && s.battleStep !== "numeric")).toBe(true);
    expect(states.at(-1)!.round).toBe(8);
    expect(states.at(-1)!.score).toEqual({ player: 3, opponent: 1 });
    // Every question is asked under its own category's name.
    for (const s of states) if (s.battleStep === "mcq") expect(KICK_OFF_CONTENT.mcqByCategory[s.roundCategory!.id][0].prompt).toBe(s.mcq!.question.prompt);
    // It never stands still for long, nor runs too fast to read.
    const gaps = frames.slice(1).map((frame, i) => frame.at - frames[i].at);
    expect(Math.max(...gaps)).toBeLessThan(8_000);
  });
  it("answers Longshot with names that count", () => {
    expect(LONGSHOT).toHaveLength(7);
    LONGSHOT.forEach(({ answers }, i) => expect(answers).toContain(LONGSHOT_SAYS[i]));
  });
  it("has a clear winner in every Closest Wins question", () => {
    for (const q of CLOSEST) expect(Math.abs(q.auto - q.value)).not.toBe(Math.abs(q.rival - q.value));
  });
});

describe("page and frame", () => {
  const from = (source: unknown, data: unknown, origin = window.location.origin) => ({ source, data, origin }) as MessageEvent;
  it("takes a brand only from its own page, and only a whole one", () => {
    const creative = boardsOf(LUMO);
    const data = { source: "quizball-ads-page", creative };
    expect(readFromPage(from(window.parent, data))).toEqual(creative);
    expect(readFromPage(from(window.parent, data, "https://elsewhere.test"))).toBeNull();
    expect(readFromPage(from({}, data))).toBeNull();
    expect(readFromPage(from(window.parent, { ...data, creative: { ...creative, bg: "red" } }))).toBeNull();
    expect(readFromPage(from(window.parent, { ...data, creative: { ...creative, text: 5 } }))).toBeNull();
  });
  it("listens only to the frame it opened", () => {
    const frame = {} as Window;
    expect(readFromGame(from(frame, { source: "quizball-ads-game", type: "shown" }), frame)).toBe("shown");
    expect(readFromGame(from({}, { source: "quizball-ads-game", type: "shown" }), frame)).toBeNull();
    expect(readFromGame(from(frame, { source: "quizball-ads-game", type: "other" }), frame)).toBeNull();
  });
  it("writes YOUR BRAND until there is a name", () => {
    expect(boardsOf(DEFAULT_BRAND).text).toBe("YOUR BRAND");
    expect(boardsOf(LUMO)).toEqual({ ...LUMO, imageUrl: null });
  });
  it("says once that the boards are drawn", () => {
    const tell = vi.fn();
    whenPreviewShown(tell);
    tellPreviewShown();
    tellPreviewShown();
    expect(tell).toHaveBeenCalledTimes(1);
    setPagePreview(null);
  });
});

describe("the games on the home page", () => {
  let calm = false;
  beforeEach(() => {
    calm = false;
    device.has3d = true;
    vi.useFakeTimers();
    window.matchMedia = ((query: string) => ({ matches: calm, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("IntersectionObserver", class { constructor(private tell: (entries: unknown[]) => void) {} observe() { this.tell([{ isIntersecting: true }]); } disconnect() {} });
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1160);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(560);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) => (kind === "2d" ? null : {})) as never);
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const show = (creative: CreativeDraft) => render(<AdsSiteProvider base="/ads-site" staging={false}><GameShow creative={creative} /></AdsSiteProvider>);

  it("opens the picked game in a frame nobody can fall into, and another when another is picked", () => {
    const { container } = show(LUMO);
    expect(container.querySelector("iframe")).toBeNull();
    act(() => { vi.advanceTimersByTime(400); });
    const frame = container.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe("/ads-site/live-game/kick-off");
    expect(frame.hasAttribute("inert")).toBe(true);
    // A desktop game in a box smaller than its layout: a bigger window, scaled to fit.
    expect(parseFloat(frame.style.height)).toBeCloseTo(620, 0);
    fireEvent.click(screen.getByRole("button", { name: "Longshot" }));
    act(() => { vi.advanceTimersByTime(400); });
    expect(container.querySelector("iframe")!.getAttribute("src")).toBe("/ads-site/live-game/longshot");
    expect(screen.getByRole("img", { name: /Longshot.*Lumo/ })).toBeInTheDocument();
    expect(LIVE_GAMES.map((game) => screen.getByRole("button", { name: game.label }))).toHaveLength(4);
  });
  it("keeps the still where the games are drawn flat, also when a game finds that out later", () => {
    device.has3d = false;
    const first = show(DEFAULT_BRAND);
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(first.container.querySelector("iframe")).toBeNull();
    expect(first.container.querySelector(".opening")).toBeNull();
    first.unmount();
    device.has3d = true;
    const { container } = show(DEFAULT_BRAND);
    act(() => { vi.advanceTimersByTime(400); });
    const source = container.querySelector("iframe")!.contentWindow;
    act(() => { window.dispatchEvent(new MessageEvent("message", { source, origin: window.location.origin, data: { source: "quizball-ads-game", type: "flat" } })); });
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector(".opening")).toBeNull();
    expect(container.querySelector("img")).not.toBeNull();
  });
  it("shows stills to visitors who asked for less motion", () => {
    calm = true;
    const { container } = show(DEFAULT_BRAND);
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/assets/ads-site/live/kick-off.webp");
  });
});

describe("the board colour field", () => {
  afterEach(cleanup);
  const open = (creative: CreativeDraft) => {
    const onChange = vi.fn();
    render(<ColourField creative={creative} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /Board colour/ }));
    return onChange;
  };
  it("takes a hex code once it is whole, and letters the board to match", () => {
    const onChange = open(LUMO);
    const field = screen.getByLabelText("Hex code");
    fireEvent.change(field, { target: { value: "#ffe5" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "#ffe500" } });
    expect(onChange).toHaveBeenCalledWith({ ...LUMO, bg: "#FFE500", fg: "#0B1430" });
  });
  it("keeps a short code when the visitor clicks outside", () => {
    const onChange = open(LUMO);
    const field = screen.getByLabelText("Hex code");
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "#14f" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body);
    expect(onChange).toHaveBeenCalledWith({ ...LUMO, bg: "#1144FF", fg: "#FFFFFF" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("offers named colours and closes on Escape", () => {
    const onChange = open(LUMO);
    fireEvent.click(screen.getByRole("button", { name: "Navy" }));
    expect(onChange).toHaveBeenCalledWith({ ...LUMO, bg: "#12285A", fg: "#FFFFFF" });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("warns when the chosen lettering cannot be read", () => {
    open({ ...LUMO, bg: "#FFE500", fg: "#FFFFFF" });
    expect(screen.getByText(/hard to read/)).toBeInTheDocument();
  });
});
