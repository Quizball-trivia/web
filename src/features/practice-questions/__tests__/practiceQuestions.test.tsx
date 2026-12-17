import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCALES } from "@/lib/i18n/locale";

const locale = vi.hoisted(() => ({ current: "en" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: locale.current }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { username: "You" } }) }));
vi.mock("@/features/football-board/parts/BoardIntro", () => ({ BoardIntro: ({ onStart }: { onStart: () => void }) => <button onClick={onStart}>start</button> }));
vi.mock("@/features/football-board/BoardScreen", () => ({ BoardScreen: ({ pack, onPlayAgain }: { pack: { challenges: Array<{ prompt: { en: string } }> }; onPlayAgain: () => void }) => <button onClick={onPlayAgain}>{pack.challenges[0].prompt.en}</button> }));

import { TrebleLocalPage } from "@/features/football-board/TrebleLocalPage";
import { loadPracticeSet, parsePracticeSet, type PracticeQuestion } from "../practiceQuestions";
import { QuestionsGate } from "../QuestionsGate";

const q = (id: string, patch: Partial<PracticeQuestion> = {}): PracticeQuestion => ({ id, difficulty: "easy", prompt: `Invented ${id}`, options: ["a", "b", "c", "d"], answer: 2, ...patch });
const many = (n: number, p: string) => Array.from({ length: n }, (_, i) => q(`${p}${i}`));
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const treble = (p: string) => reply({ questions: many(36, p), scouting: many(24, `${p}-s`) });

afterEach(() => { vi.unstubAllGlobals(); locale.current = "en"; });

describe("practice questions", () => {
  it("drops malformed and repeated questions, and refuses a set too small for a match", () => {
    const set = parsePracticeSet({ questions: [...many(20, "a"), q("a0"), q("bad", { answer: 4 }), q("short", { options: ["a"] }), null] }, "chess");
    expect(set.questions).toHaveLength(20);
    expect(() => parsePracticeSet({ questions: many(19, "a") }, "chess")).toThrow();
    expect(() => parsePracticeSet(null, "treble")).toThrow();
  });

  it("asks for the game in the player's language, without any account", async () => {
    const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => reply({ questions: many(24, "a"), scouting: [] }));
    vi.stubGlobal("fetch", fetcher);
    await loadPracticeSet("chess", "ka");
    expect(fetcher.mock.calls[0][0]).toContain("/api/v1/practice-questions?game=chess&lang=ka");
    expect(new Headers(fetcher.mock.calls[0][1]?.headers).has("Authorization")).toBe(false);
  });

  it.each(LOCALES)("has its own loading and error texts in %s", (l) => {
    locale.current = l;
    const { rerender } = render(<QuestionsGate failed={false} onRetry={vi.fn()} />);
    const loading = screen.getByRole("status").textContent;
    rerender(<QuestionsGate failed onRetry={vi.fn()} />);
    if (l !== "en") expect(loading).not.toBe("Loading the questions…");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});

describe("Football Treble's questions", () => {
  it("says so when they don't load, plays after a retry, and gets new ones for the next game", async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError("offline")).mockImplementationOnce(async () => treble("one")).mockImplementationOnce(async () => treble("two"));
    vi.stubGlobal("fetch", fetcher);
    render(<TrebleLocalPage />);
    fireEvent.click(screen.getByText("start"));
    expect(await screen.findByRole("alert")).toHaveTextContent("The questions didn't load");
    expect(screen.queryByText(/Invented/)).toBeNull();
    fireEvent.click(screen.getByText("Try again"));
    fireEvent.click(await screen.findByText("Invented one0"));
    await waitFor(() => expect(screen.getByText("Invented two0")).toBeInTheDocument());
  });
});
