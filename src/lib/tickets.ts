import { SEASON_3_ENABLED } from "@/lib/config";

/** Ranked costs a ticket, so the header pill and the ranked entry cost show it (owner 2026-12-13: tickets back, visible). */
export const SHOW_TICKETS = true;
export const MAX_TICKETS = 3;
export const TICKET_INTERVAL_MS = 4 * 60 * 60 * 1000;

/** The refill job runs every four hours from 00:00 UTC, independent of when the ticket was used. */
export function nextTicketMs(now: number): number {
  return TICKET_INTERVAL_MS - now % TICKET_INTERVAL_MS;
}

/** Season 3 removes tickets: the server says so per wallet (`ticketsEnabled: false`), so no ticket gate, toast or refund copy is shown. */
export function ticketsOff(wallet: { ticketsEnabled?: boolean; premium?: { active: boolean } } | null | undefined): boolean {
  return wallet?.premium?.active === true || (SEASON_3_ENABLED && wallet?.ticketsEnabled === false);
}
