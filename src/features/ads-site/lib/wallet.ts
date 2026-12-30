import type { AdvertiserAccount, Wallet } from "../api/adsTypes";

/** The longest brand name a board can show. */
export const BOARD_NAME_MAX = 18;

/**
 * How a price is paid: ad credit first, the rest from cash. `short` is what is missing, worked out as the server does
 * it: cash below zero (a card payment that was returned after it was spent) has to be made up first, whatever credit
 * there is.
 */
export function payFrom(wallet: Pick<Wallet, "cashCents" | "creditCents">, priceCents: number): { credit: number; cash: number; short: number } {
  const credit = Math.max(0, Math.min(wallet.creditCents, priceCents));
  const cash = priceCents - credit;
  return { credit, cash, short: priceCents > 0 ? Math.max(0, cash - wallet.cashCents) : 0 };
}

/** What a returned card payment left owing, as a positive amount; 0 when nothing is. */
export const owedCents = (wallet: Pick<Wallet, "cashCents">): number => Math.max(0, -wallet.cashCents);

/** The pilot credit a company still being checked will get, on top of what its wallet shows. */
export const arrivingCents = (account: AdvertiserAccount): number => (account.advertiser.status === "pending" ? account.pendingPilotCreditCents : 0);

/** A company name cut to what fits on a board: at the end of a word, unless its first word alone is too long. */
export function boardName(name: string): string {
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length <= BOARD_NAME_MAX) return clean;
  const whole = clean.slice(0, BOARD_NAME_MAX + 1).replace(/\s\S*$/, "");
  return (whole.length <= BOARD_NAME_MAX ? whole : clean.slice(0, BOARD_NAME_MAX)).replace(/[\s,.;:&·–-]+$/, "");
}
