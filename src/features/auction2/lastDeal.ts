/** Pure numbers of the last deal (components/Auction2LastDeal). */

/** After the choice: when the card he took is opened, when the other one is, and when the signed player leaves for the squad. The server shows it all for 5 s. */
export const DEAL_OPENS_MS = { chosen: 350, other: 1_700 } as const;
export const DEAL_FLIGHT_MS = 3_300;

const CARD_MAX = 250;
/** A card is this much taller than wide; a picked one rises a little and grows. */
const TALL = 1.42;
const GROWS = 1.08;

/** Narrower than this, names and clues no longer fit: the card gets less tall instead. */
const READABLE = 128;

/** The size of each of two cards side by side in the space there is. */
export function dealCardSize(width: number, height: number): { width: number; height: number } {
  const widest = Math.min(CARD_MAX, (width - 36) / 2.12);
  const highest = height / GROWS;
  const card = Math.max(0, Math.floor(Math.min(widest, Math.max(highest / TALL, READABLE))));
  return { width: card, height: Math.max(0, Math.floor(Math.min(card * TALL, highest))) };
}

/** What the managers in the room keep under the cards; none on a screen too low for both. */
export function dealRoomBelow(free: number): number {
  return free < 420 ? 0 : Math.min(260, Math.max(100, Math.round(free * 0.3)));
}
