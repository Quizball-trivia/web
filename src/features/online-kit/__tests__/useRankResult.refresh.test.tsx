import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useRankResult } from "../useRankResult";

const socket = vi.hoisted(() => ({ on: vi.fn(), off: vi.fn(), connected: false }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));

it("refreshes mounted rank data once on settlement of this room", () => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const view = renderHook(() => useRankResult("mine"), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  const receive = socket.on.mock.calls.find(([name]) => name === "rank:result")![1];
  const result = { matchId: "mine", game: "zone_match", state: "settled" };
  act(() => { receive({ ...result, matchId: "other" }); receive({ ...result, state: "pending" }); });
  expect(invalidate).not.toHaveBeenCalled();
  act(() => { receive(result); receive(result); });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["leaderboard", "rank-layer-me", "zone_match"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["leaderboard", "rank-layer", "zone_match"] });
  expect(invalidate).toHaveBeenCalledTimes(2);
  view.unmount();
});
