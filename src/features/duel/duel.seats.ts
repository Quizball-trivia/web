/**
 * Each player has one colour everywhere on the duel screen: you in brand green, your rival in brand blue.
 * Brand blue is too dark for small text on the dark screen, so small labels stay white on the seat's tint or ring.
 */
export const SEAT_LABEL = { me: "text-white", rival: "text-white" } as const;
export const SEAT_DOT = { me: "bg-brand-green", rival: "bg-brand-blue" } as const;
export const SEAT_RING = {
  me: "border-brand-green",
  rival: "border-brand-blue",
} as const;
export const SEAT_BG = { me: "bg-brand-green/20", rival: "bg-brand-blue/25" } as const;
