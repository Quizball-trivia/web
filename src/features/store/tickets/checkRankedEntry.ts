import type { QueryClient } from "@tanstack/react-query";
import { getStoreWalletQuery } from "@/lib/queries/store.queries";
import { ticketsOff } from "@/lib/tickets";

type Balance = { tickets: number; ticketsEnabled?: boolean };

/** Check again at the point of entry. The previous match or a refill may have changed the balance. */
export async function checkRankedEntry(client: QueryClient, cached?: Balance) {
  let wallet = cached;
  try {
    wallet = await client.fetchQuery({ ...getStoreWalletQuery(), staleTime: 0 });
  } catch {
    // On a network failure the server still enforces the cost before matching.
  }
  if (!wallet) return "unavailable";
  return ticketsOff(wallet) || wallet.tickets >= 1 ? "ready" : "empty";
}
