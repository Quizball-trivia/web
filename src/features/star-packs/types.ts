import type { AvatarPartPosition } from "@/lib/avatars/parts";
import type { AvatarCustomization } from "@/types/game";
import type { KitColors } from "@/lib/avatars/kit";
import type { Locale } from "@/lib/i18n/locale-config";

/** The id every item of a pack shares: its ball, stadium, celebration, and the end of its avatar parts'. */
export type StarItemId = `star_${string}`;
export const isStarItem = (id: string): id is StarItemId => id.startsWith("star_");
export type StarNames = Record<Locale, string>;

export interface StarPart {
  slot: "hair" | "facialHair" | "earwear";
  id: string;
  asset: string;
  position: AvatarPartPosition;
  /** The same beard on the two dark skins (a light stubble disappears there). */
  onDark?: { asset: string; position: AvatarPartPosition };
}

export interface StarShirt {
  id: string;
  number: number;
  asset: string;
  /** With its number turned round, for a figure that is drawn mirrored. */
  mirrored: string;
  position: AvatarPartPosition;
  kit: { shorts: KitColors; socks: KitColors };
  /** Whose shirt it is: a canonical club id, or a country (ISO code, or GB-ENG and the like). */
  club?: string;
  country?: string;
}

export interface StarPack {
  id: string;
  /** English; the others are in names.generated.ts. */
  name: string;
  /** The skin it is drawn on where the viewer's own is not known. */
  skin: NonNullable<AvatarCustomization["skin"]>;
  /** Its goal celebration (celebrations.ts). */
  move: string;
  /** The stadium its own night is played in, in the pack's colours. */
  ground: string;
  /** Its match ball's design, in the pack's colours. */
  ball: "star" | "panels" | "stars";
  colors: [string, string];
  parts: StarPart[];
  /** One or two; the first gives the pack its colours. */
  shirts: StarShirt[];
  boots: KitColors;
}
