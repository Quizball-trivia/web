/** The one badge art resolver for a server badge: key + grade → its approved image (see art/badgeImages.ts). */

import { badgeArtImage, type BadgeImage } from "./art/badgeImages";
import { badgeArtOf, badgeGradeOf } from "./display";

/** Null when the key has no art (unknown, or listed in NO_ART_YET): draw the generic medal. */
export function badgeImageFor(badge: string, grade: number): BadgeImage | null {
  const art = badgeArtOf(badge);
  if (!art) return null;
  const shown = badgeGradeOf(badge, Math.max(1, grade));
  return badgeArtImage(art, shown === "single" ? "bronze" : shown);
}
