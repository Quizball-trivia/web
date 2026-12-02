import { translateDictionary } from "@/lib/i18n/client-messages";
import type { MessageKey } from "@/lib/i18n/messages";
import type { MessageDictionary } from "@/lib/i18n/client-messages";
import { EXTRA_PARTS, FACIAL_HAIR_PARTS, GLASSES_PARTS, HAIR_PARTS, JERSEY_DESIGN_PARTS } from "@/lib/avatars/parts";
import { KIT_STORE_PARTS } from "@/lib/avatars/kit";
import {
  avatarPartEntries,
  cardAnimationEntries,
  frameEntries,
  stadiumEntries,
  quizMatchEntries,
  sectionTerms,
  type StoreSearchEntry,
  type StoreTranslators,
} from "../storeSearch";

/** The live store's catalogue, as useStoreSearch indexes it for a viewer in `locale`. */
export function storeEntries(dictionary: MessageDictionary | undefined, locale: string): { entries: StoreSearchEntry[]; sections: ReturnType<typeof sectionTerms> } {
  const en = (key: MessageKey) => translateDictionary(undefined, key);
  const tr: StoreTranslators = { t: (key) => translateDictionary(dictionary, key), en };
  return {
    sections: sectionTerms(tr),
    entries: [
      ...quizMatchEntries(tr),
      ...frameEntries(tr, locale),
      ...stadiumEntries(tr),
      ...cardAnimationEntries(tr),
      ...avatarPartEntries("jerseys", JERSEY_DESIGN_PARTS.filter((p) => !p.localOnly), tr),
      ...avatarPartEntries("hair", HAIR_PARTS.filter((p) => !p.free && !p.localOnly), tr),
      ...avatarPartEntries("headwear", EXTRA_PARTS.filter((p) => p.slot === "headwear"), tr),
      ...avatarPartEntries("accessories", EXTRA_PARTS.filter((p) => p.slot !== "headwear"), tr),
      ...avatarPartEntries("glasses", GLASSES_PARTS.filter((p) => !p.localOnly), tr),
      ...avatarPartEntries("facialHair", FACIAL_HAIR_PARTS.filter((p) => !p.localOnly), tr),
      ...avatarPartEntries("kit", KIT_STORE_PARTS, tr),
    ],
  };
}
