import { FULL_H, FULL_W, GROUND_Y } from "@/features/zone-match/zoneMatch.fullBody";

/**
 * Where the full-body rig sits inside the still figure's box (AvatarFigure's 744 × 1520, so swapping one for the other
 * never moves anything): the same head size, boots on the same ground line, a little left of centre so figure and
 * ball sit in the middle together; the space over the head is where the ball goes up. Shares of the box, 0–1.
 */
export const RIG_HEIGHT = 0.75;
export const RIG_WIDTH = RIG_HEIGHT * (1520 / 744) * (FULL_W / FULL_H);
export const RIG_LEFT = 0.5 - RIG_WIDTH / 2 - (34 / FULL_W) * RIG_WIDTH;
export const RIG_BOTTOM = 0.028 - ((FULL_H - GROUND_Y) / FULL_H) * RIG_HEIGHT;

/** A rig point (art units) as a share of the box: [from its left, from its top]. */
export function rigToBox(x: number, y: number): [number, number] {
  return [RIG_LEFT + (x / FULL_W) * RIG_WIDTH, 1 - RIG_BOTTOM - RIG_HEIGHT * (1 - y / FULL_H)];
}
