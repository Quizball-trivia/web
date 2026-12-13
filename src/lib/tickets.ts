import { SEASON_3_ENABLED } from "@/lib/config";

/** Ranked costs a ticket, so the header pill and the ranked entry cost show it (owner 2026-12-13: tickets back, visible). */
export const SHOW_TICKETS = true;

/** Season 3 removes tickets: the server says so per wallet (`ticketsEnabled: false`), so no ticket gate, toast or refund copy is shown. */
export function ticketsOff(wallet: { ticketsEnabled?: boolean } | null | undefined): boolean {
  return SEASON_3_ENABLED && wallet?.ticketsEnabled === false;
}
