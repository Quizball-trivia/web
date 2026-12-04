import { SEASON_3_ENABLED } from "@/lib/config";

/**
 * Ranked 2.0 is free: tickets are hidden everywhere in the UI (header pill, ranked entry cost). The ticket code stays
 * untouched until the Ranked 2.0 release cleanup removes the whole ticket system (docs/zone-match/RANKED-2.0-PLAN.md).
 * Note: until then the old ranked backend still checks tickets at queue time.
 */
export const SHOW_TICKETS = false;

/** Season 3 removes tickets: the server says so per wallet (`ticketsEnabled: false`), so no ticket gate, toast or refund copy is shown. */
export function ticketsOff(wallet: { ticketsEnabled?: boolean } | null | undefined): boolean {
  return SEASON_3_ENABLED && wallet?.ticketsEnabled === false;
}
