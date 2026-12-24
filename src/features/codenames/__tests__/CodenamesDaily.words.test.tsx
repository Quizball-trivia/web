import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { DailyGameApiError } from "@/features/wordgames/daily/wordDaily.api";
import { addDays } from "@/features/wordgames/daily/wordDaily.logic";
import { CODENAMES_CALENDAR, type CodenamesDailyState } from "../codenames.daily";

const api = vi.hoisted(() => ({ boards: vi.fn(), current: vi.fn(), start: vi.fn(), leaderboard: vi.fn() }));
const loadPractice = vi.hoisted(() => vi.fn());
vi.mock("../codenames.daily", async (original) => ({ ...(await original<typeof import("../codenames.daily")>()), codenamesDailyApi: api }));
vi.mock("../codenames.practice", async (original) => ({ ...(await original<typeof import("../codenames.practice")>()), loadPractice }));

const DAY = CODENAMES_CALENDAR.contentStart;
const KEY = [...Array(9).fill("mine"), ...Array(8).fill("theirs"), ...Array(7).fill("neutral"), "owngoal"] as const;
const finished: CodenamesDailyState = {
  day: DAY, lang: "en", open: false, deadline: null, serverNow: new Date(0).toISOString(), done: true, score: 899, ranked: true, rank: 3,
  cards: KEY.map((kind, i) => ({ id: `c${i}`, word: `Zor${i}`, kind, football: `pitch ${i}`, other: `home ${i}` })),
  clues: [{ word: "Test clue", count: 2, cards: [{ id: "c0", why: "a reason" }] }], totalClues: 4, clue: 3, guessesLeft: 0,
  flips: [{ card: 0, kind: "mine", clue: 0 }], end: "clues", found: 1, total: 9, misses: 0,
};
const fresh: CodenamesDailyState = { ...finished, done: false, score: 0, rank: undefined, cards: finished.cards.map((x) => ({ id: x.id, word: x.word, kind: null })), clue: 0, guessesLeft: 3, flips: [], end: null, found: 0 };
const practiceBoard = { lang: "en", cards: KEY.map((kind, i) => ({ id: `p${i}`, word: `Vib${i}`, kind, football: "f", other: "o" })), clues: [{ word: "Practice clue", count: 2, cards: [] }] };

async function open(now: string, member: boolean) {
  vi.setSystemTime(new Date(now));
  useAuthStore.setState(member ? { status: "authenticated", user: { id: "member-1" } as never } : { status: "anonymous", user: null });
  const { CodenamesDaily } = await import("../CodenamesDaily");
  return render(<CodenamesDaily locale="en" />);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
  api.boards.mockResolvedValue({ days: { [DAY]: 1 } });
  api.current.mockResolvedValue({ run: null });
  api.leaderboard.mockResolvedValue({ day: DAY, players: 0, top: [], me: null });
  loadPractice.mockResolvedValue(practiceBoard);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it("a member lands on today's board itself, with no start screen in between", async () => {
  api.start.mockResolvedValue({ run: { id: "r1", version: 1 }, state: fresh });
  await open(`${DAY}T15:00:00Z`, true);
  await waitFor(() => expect(screen.getByText("Test clue")).toBeInTheDocument());
  expect(api.start).toHaveBeenCalledTimes(1);
  expect(document.body.textContent).not.toMatch(/picture/i);
  expect(loadPractice).not.toHaveBeenCalled();
}, 20_000);

it("a start the server refuses says so and offers the board again", async () => {
  api.start.mockRejectedValue(new DailyGameApiError("maintenance", 503));
  await open(`${DAY}T15:00:00Z`, true);
  await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
  expect(api.start).toHaveBeenCalledTimes(1);
  api.start.mockResolvedValue({ run: { id: "r1", version: 1 }, state: fresh });
  fireEvent.click(screen.getByRole("button", { name: /^play/i }));
  await waitFor(() => expect(screen.getByText("Test clue")).toBeInTheDocument());
}, 20_000);

it("before the first board the practice boards are the game", async () => {
  await open(`${addDays(DAY, -2)}T15:00:00Z`, true);
  await waitFor(() => expect(screen.getByText("Practice clue")).toBeInTheDocument());
}, 20_000);

it("a guest on the first day plays a practice board, and its result invites them to today's", async () => {
  await open(`${DAY}T15:00:00Z`, false);
  await waitFor(() => expect(screen.getByText("Practice clue")).toBeInTheDocument());
  expect(screen.queryByText(/needs an account/i)).toBeNull();
  const own = document.querySelectorAll("[data-card]")[24]!;
  fireEvent.click(own);
  fireEvent.click(own);
  fireEvent.click(await waitFor(() => document.querySelector("[data-codenames-end] button")!));
  expect(await screen.findByText(/needs an account/i)).toBeInTheDocument();
}, 20_000);

it("a finished day opens on its result: every word's two meanings, and the way to practice", async () => {
  api.current.mockResolvedValue({ run: { id: "r1", version: 9 }, state: finished });
  await open(`${DAY}T15:00:00Z`, true);
  await waitFor(() => expect(document.querySelectorAll("[data-codenames-meanings] li")).toHaveLength(25));
  expect(document.body.textContent).toContain("pitch 24 · home 24");
  expect(document.querySelector("[data-codenames-practice]")).toBeTruthy();
}, 20_000);
