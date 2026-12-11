/**
 * The Season 3 Season Pass (owner 12-03, Valorant-style): free players unlock the Road's rewards by levelling; a pass
 * buyer gets every Road skin at once, whatever their level. Honours (titles, the Road badge) and the filler levels
 * (coins, helplines) stay with the Road level. The pass is the only way to buy Road items; never one by one. Which
 * rewards it holds and whether the member owns it come from the server's Road (model.ts: `passItems`, `passOwned`).
 */

export type PassState = "unavailable" | "locked" | "owned" | "refunded";
