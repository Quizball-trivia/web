import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GameplayPreview } from "../GameplayPreview";

vi.mock("@/features/play-redesign/v2/Snippets", () => ({
  SnippetStage: ({ slug }: { slug: string }) => <span>{slug}</span>,
}));

let intersect: (visible: boolean) => void;
const motion = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers();
  motion.matches = false;
  vi.stubGlobal("matchMedia", () => motion);
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      intersect = (isIntersecting) => callback([{ isIntersecting }]);
    }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("only loads the visible selection and pauses when it leaves the screen", () => {
  const view = render(<GameplayPreview key="match" slug="match" glow="blue" />);
  const previous = view.container.querySelector("video")!;
  intersect(true);
  view.rerender(<GameplayPreview key="auction" slug="auction" glow="blue" />);
  const video = view.container.querySelector("video")!;
  vi.advanceTimersByTime(200);
  expect(previous.src).toBe("");
  expect(video.src).toBe("");
  intersect(true);
  vi.advanceTimersByTime(200);
  expect(video.src).toMatch(/v5\/auction\.mp4$/);
  expect(video.muted).toBe(true);
  expect(video.play).toHaveBeenCalledTimes(1);
  vi.mocked(video.pause).mockClear();
  intersect(false);
  expect(video.pause).toHaveBeenCalledOnce();
});

it("starts the visible detail video without the hover delay", () => {
  const { container } = render(<GameplayPreview slug="auction" glow="orange" detail />);
  intersect(true);
  expect(container.querySelector("video")!.play).toHaveBeenCalledOnce();
});

it("keeps the gameplay poster for reduced motion", () => {
  motion.matches = true;
  const { container } = render(<GameplayPreview slug="sky-shot" glow="yellow" />);
  const video = container.querySelector("video")!;
  intersect(true);
  vi.advanceTimersByTime(500);
  expect(video.poster).toMatch(/v5\/sky-shot\.webp$/);
  expect(video.src).toBe("");
});

it("keeps a fallback when a clip fails", async () => {
  vi.useRealTimers();
  const view = render(<GameplayPreview slug="tenable" glow="blue" />);
  fireEvent.error(view.container.querySelector("video")!);
  expect(await view.findByText("tenable")).toBeTruthy();
});

it.each([
  ["auction", "v5"],
  ["football-chess", "v5"],
  ["sky-shot", "v5"],
  ["buscaminas", "v6"],
  ["conexiones-futboleras", "v6"],
  ["daily-statSniper", "v6"],
  ["dato-falso-futbolero", "v6"],
  ["football-codenames", "v6"],
  ["football-darts-501", "v6"],
  ["football-horserace", "v6"],
  ["mini-football-grid", "v6"],
  ["minuto", "v6"],
  ["name-chain", "v6"],
  ["pistas", "v6"],
  ["shared-player", "v6"],
  ["tenable", "v6"],
  ["ultimo", "v6"],
])(
  "fits the entire %s recording and poster inside the standard frame",
  (slug, version) => {
    const { container } = render(<GameplayPreview slug={slug} glow="orange" />);
    const video = container.querySelector("video")!;
    expect(video.width / video.height).toBe(4 / 3);
    expect(video.style.objectFit).toBe("contain");
    expect(video.poster).toContain(`/${version}/${slug}.webp`);
    intersect(true);
    vi.advanceTimersByTime(200);
    expect(video.src).toContain(`/${version}/${slug}.mp4`);
  },
);

it.each(["reduced", "saveData", "autoplay blocked"])("keeps native detail playback available for %s", async (reason) => {
  vi.stubEnv("NEXT_PUBLIC_NATIVE_APP", "1");
  motion.matches = reason === "reduced";
  if (reason === "saveData") vi.stubGlobal("navigator", { connection: { saveData: true } });
  if (reason === "autoplay blocked") vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(new Error("blocked"));
  const { container } = render(<GameplayPreview slug="auction" glow="orange" detail />);
  if (reason !== "saveData") intersect(true);
  await Promise.resolve();
  const video = container.querySelector("video")!;
  expect(video.controls).toBe(true);
  if (reason !== "autoplay blocked") expect(video.play).not.toHaveBeenCalled();
});
