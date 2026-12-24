import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { addDays, releaseDay } from "../ultimo.logic";

const api = vi.hoisted(() => ({ boards: vi.fn(), current: vi.fn(), start: vi.fn(), begin: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/ultimo", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: null }) }));
vi.mock("@/lib/repositories/ultimo.repo", async (original) => ({ ...(await original<object>()), ultimoApi: api }));
import { UltimoGame } from "../UltimoGame";

const run = (day: string) => ({
  run: { id: "run-1", version: 0 },
  state: { day, category: 0, categories: 3, open: false, done: false, deadline: null, serverNow: new Date().toISOString(), results: [], answers: [], ranked: true },
});
beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
  api.boards.mockResolvedValue({ days: { [releaseDay()]: 1, [addDays(releaseDay(), -1)]: 1 } });
  api.current.mockResolvedValue({});
  api.begin.mockImplementation(() => new Promise(() => {}));
});

it("a player who leaves while the board is loading never starts the clock", async () => {
  let answer: (v: unknown) => void = () => {};
  api.start.mockImplementation(() => new Promise((r) => { answer = r; }));
  const onEvent = vi.fn();
  const { unmount } = render(<UltimoGame locale="en" onEvent={onEvent} />);
  await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
  unmount();
  await act(async () => { answer(run(releaseDay())); await new Promise((r) => setTimeout(r, 20)); });
  expect(api.begin).not.toHaveBeenCalled();
  expect(onEvent).not.toHaveBeenCalled();
}, 20_000);

it("says the newest day is the newest, so it stays out of the address", async () => {
  api.start.mockImplementation(() => new Promise(() => {}));
  const onDay = vi.fn();
  render(<UltimoGame locale="en" onDay={onDay} />);
  await waitFor(() => expect(api.start).toHaveBeenCalled());
  expect(onDay).toHaveBeenLastCalledWith(releaseDay(), true);
}, 20_000);
