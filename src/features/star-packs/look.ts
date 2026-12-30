import type { AvatarCustomization } from "@/types/game";
import type { StarPack } from "./types";

/** The pack's whole look. */
export function starLook(pack: StarPack, shirt: number, skin: AvatarCustomization["skin"] = pack.skin): AvatarCustomization {
  return {
    skin,
    ...Object.fromEntries(pack.parts.map((part) => [part.slot, part.id])),
    jersey: (pack.shirts[shirt] ?? pack.shirts[0]!).id,
    boots: `boots_star_${pack.id}`,
    shorts: "shorts_team",
    socks: "socks_team",
  } as AvatarCustomization;
}

/** The look put on a player: their own skin and card frame stay, everything else is the pack's (no hat over its hair, no dye). */
export function wearStarLook(pack: StarPack, shirt: number, mine: AvatarCustomization): AvatarCustomization {
  return { ...starLook(pack, shirt, mine.skin), ...(mine.frame ? { frame: mine.frame } : {}) } as AvatarCustomization;
}
