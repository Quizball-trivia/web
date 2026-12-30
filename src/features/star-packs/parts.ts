import { avatarAssetUrl } from "@/lib/avatars/assetUrl";
import type { KitColors } from "@/lib/avatars/kit";
import type { AvatarPart } from "@/lib/avatars/parts";
import { STAR_PACKS } from "./packs.generated";
import type { StarPack } from "./types";

const inPack = { packOnly: true, group: "Star Packs" } as const;

/** Each pack's avatar items. Bought only inside it (`packOnly`): the store never lists them, the avatar editor once owned. */
export const STAR_PARTS: AvatarPart[] = STAR_PACKS.flatMap((pack): AvatarPart[] => [
  ...pack.parts.map((part): AvatarPart => ({
    ...inPack, id: part.id, slot: part.slot, name: pack.name, position: part.position, asset: avatarAssetUrl(part.asset), productSlug: `avatar_${part.id}`,
    ...(part.onDark ? { onDark: { asset: avatarAssetUrl(part.onDark.asset), position: part.onDark.position } } : {}),
  })),
  ...pack.shirts.map((shirt): AvatarPart => ({
    ...inPack, id: shirt.id, slot: "jersey", name: `${pack.name} ${shirt.number}`, position: shirt.position, asset: avatarAssetUrl(shirt.asset), mirrored: avatarAssetUrl(shirt.mirrored), productSlug: `avatar_${shirt.id}`,
  })),
  { ...inPack, id: `boots_star_${pack.id}`, slot: "boots", name: pack.name, position: { top: 0, left: 0, width: 0 }, asset: "", kit: pack.boots, productSlug: `avatar_boots_star_${pack.id}` },
]);

/** The shorts and socks each shirt is worn with. */
export const STAR_TEAM_KITS: Record<string, { shorts: KitColors; socks: KitColors }> = Object.fromEntries(STAR_PACKS.flatMap((pack) => pack.shirts.map((shirt) => [shirt.id, shirt.kit])));

export const STAR_BOOTS: Record<string, KitColors> = Object.fromEntries(STAR_PACKS.map((pack) => [`boots_star_${pack.id}`, pack.boots]));

/** A star part's pack, by the part's id. */
const PACK_OF_PART = new Map<string, StarPack>(STAR_PACKS.flatMap((pack) => [...pack.parts, ...pack.shirts, { id: `boots_star_${pack.id}` }].map((part) => [part.id, pack] as const)));
export const starPackOfPart = (partId: string | null | undefined): StarPack | null => (partId && PACK_OF_PART.get(partId)) || null;
/** The pack a player wears: its shirt, else its hair. */
export const starPackOfLook = (look: { jersey?: string | null; hair?: string | null } | null | undefined): StarPack | null => starPackOfPart(look?.jersey) ?? starPackOfPart(look?.hair);
