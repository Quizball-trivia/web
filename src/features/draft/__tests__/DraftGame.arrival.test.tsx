import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";

const api = vi.hoisted(() => ({ today: vi.fn(), startDaily: vi.fn(), currentFree: vi.fn(), startFree: vi.fn(), challengeRead: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../draft.api", async (original) => ({ ...(await original<typeof import("../draft.api")>()), draftApi: api }));

const league = { id: "zz", name: "Test League", short: "TL", teams: 20, games: 38 };
const today = { day: "2030-01-05", number: 5, league, era: "all", formation: "4-3-3", leagues: [league], best: null, played: false, guest: false, live: "2030-01-05", practiceDay: null };
const FREE_RUN = "football-draft-free-run";

async function open(props: { onExit?: () => void; initialChallenge?: string } = {}) {
  const { DraftGame } = await import("../DraftGame");
  return render(<DraftGame locale="en" {...props} />);
}
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
  api.today.mockResolvedValue(today);
  api.startDaily.mockImplementation(() => new Promise(() => {}));
});

it("opens today's draft without the first screen, and only once", async () => {
  await open();
  await waitFor(() => expect(api.startDaily).toHaveBeenCalledTimes(1));
  expect(api.startDaily.mock.calls[0]![1]).toBe("2030-01-05");
  expect(screen.queryByText("Test League")).toBeNull();
}, 20_000);

it("waits for the member's own copy of today: a guest's copy never starts a practice day for them", async () => {
  api.today.mockResolvedValue({ ...today, guest: true, practiceDay: "2030-01-04" });
  await open();
  await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
  expect(api.startDaily).not.toHaveBeenCalled();
}, 20_000);

it("keeps the first screen while an unfinished free draft waits, to choose between the two", async () => {
  localStorage.setItem(FREE_RUN, "run-1");
  api.currentFree.mockResolvedValue({ run: { id: "run-1", version: 1 }, state: { phase: "draft" } });
  await open();
  expect(await screen.findByText(/continue your free draft/i)).toBeInTheDocument();
  expect(api.startDaily).not.toHaveBeenCalled();
}, 20_000);

it("leaving a friend's challenge leaves the game: it never starts today's draft", async () => {
  api.challengeRead.mockResolvedValue({ from: "Zorb", league: "Test League", era: "all", formation: "4-3-3", variant: "budget", record: { w: 1, d: 0, l: 0 }, picks: null });
  const onExit = vi.fn();
  await open({ initialChallenge: "abc", onExit });
  await screen.findAllByText(/Zorb/);
  fireEvent.click(await screen.findByRole("button", { name: /exit|back/i }));
  await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
  expect(onExit).toHaveBeenCalledTimes(1);
  expect(api.startDaily).not.toHaveBeenCalled();
}, 20_000);

it("a tab first looked at after midnight reads the new day before it starts anything", async () => {
  const visible = (v: string) => Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date("2030-01-05T20:00:00Z"));
    visible("hidden");
    await open();
    await waitFor(() => expect(api.today).toHaveBeenCalledTimes(1));
    api.today.mockResolvedValue({ ...today, day: "2030-01-06", live: "2030-01-06" });
    vi.setSystemTime(new Date("2030-01-06T20:00:00Z"));
    visible("visible");
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    await waitFor(() => expect(api.startDaily).toHaveBeenCalledTimes(1));
    expect(api.startDaily.mock.calls[0]![1]).toBe("2030-01-06");
  } finally { visible("visible"); vi.useRealTimers(); }
}, 20_000);

it("can be left while it loads", async () => {
  api.today.mockImplementation(() => new Promise(() => {}));
  const onExit = vi.fn();
  await open({ onExit });
  fireEvent.click(await screen.findByRole("button", { name: /exit|back/i }));
  expect(onExit).toHaveBeenCalledTimes(1);
}, 20_000);

it("shows the first screen when the page and the server keep disagreeing on who is playing", async () => {
  api.today.mockResolvedValue({ ...today, guest: true, practiceDay: "2030-01-04" });
  await open();
  await waitFor(() => expect(screen.getByText("Test League", { exact: false })).toBeInTheDocument(), { timeout: 9_000 });
  expect(api.startDaily).not.toHaveBeenCalled();
}, 20_000);

it("an answer that was asked for before midnight and arrives after it never starts yesterday's draft", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date("2030-01-05T20:00:00Z"));
    let answer: (v: unknown) => void = () => {};
    api.today.mockImplementationOnce(() => new Promise((r) => { answer = r; }));
    await open();
    api.today.mockResolvedValue({ ...today, day: "2030-01-06", live: "2030-01-06" });
    vi.setSystemTime(new Date("2030-01-06T20:00:00Z"));
    await act(async () => { answer(today); });
    await waitFor(() => expect(api.startDaily).toHaveBeenCalledTimes(1));
    expect(api.startDaily.mock.calls[0]![1]).toBe("2030-01-06");
  } finally { vi.useRealTimers(); }
}, 20_000);
