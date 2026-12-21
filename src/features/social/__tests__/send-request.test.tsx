import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useFriendRequestMutations } from "../hooks/useFriendRequestMutations";

vi.mock("@/lib/repositories/social.repo", () => ({
  createFriendRequest: vi.fn().mockResolvedValue({ requestId: "r1", status: "pending" }),
}));

it("updates matching search rows without waiting for the request list refresh", async () => {
  const client = new QueryClient();
  const refresh = vi.spyOn(client, "invalidateQueries").mockReturnValue(new Promise<void>(() => {}));
  const copy = { success: "Done", error: "Failed" };
  for (const term of ["ni", "nika"]) {
    client.setQueryData(queryKeys.social.search(term), [
      { id: "a", friendStatus: "none" },
      { id: "b", friendStatus: "friends" },
    ]);
  }
  const { result } = renderHook(() => useFriendRequestMutations({ accept: copy, decline: copy }), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await act(async () => { await result.current.sendRequestMutation.mutateAsync("a"); });
  expect(refresh).toHaveBeenCalledWith({ queryKey: queryKeys.social.requests() });
  for (const term of ["ni", "nika"]) {
    expect(client.getQueryData(queryKeys.social.search(term))).toEqual([
      { id: "a", friendStatus: "pending_sent" },
      { id: "b", friendStatus: "friends" },
    ]);
  }
  client.clear();
});
