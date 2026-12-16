import { QueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { checkRankedEntry } from "./checkRankedEntry";

const readWallet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/config", () => ({ SEASON_3_ENABLED: true }));
vi.mock("@/lib/queries/store.queries", () => ({
  getStoreWalletQuery: () => ({ queryKey: ["wallet"], queryFn: readWallet, staleTime: 60_000 }),
}));

it.each([
  [3, 0, "empty"],
  [0, 1, "ready"],
] as const)("rechecks a cached balance of %i against a live balance of %i", async (cached, live, result) => {
  const client = new QueryClient();
  client.setQueryData(["wallet"], { tickets: cached });
  readWallet.mockResolvedValueOnce({ tickets: live });
  expect(await checkRankedEntry(client, { tickets: cached })).toBe(result);
  expect(client.getQueryData(["wallet"])).toEqual({ tickets: live });
});

it("allows ticket-free wallets", async () => {
  readWallet.mockResolvedValueOnce({ tickets: 0, ticketsEnabled: false });
  expect(await checkRankedEntry(new QueryClient())).toBe("ready");
});

it("distinguishes an unavailable wallet from a known empty wallet", async () => {
  const client = new QueryClient();
  readWallet.mockRejectedValue(new Error("offline"));
  expect(await checkRankedEntry(client)).toBe("unavailable");
  expect(await checkRankedEntry(client, { tickets: 0 })).toBe("empty");
  expect(await checkRankedEntry(client, { tickets: 2 })).toBe("ready");
});
