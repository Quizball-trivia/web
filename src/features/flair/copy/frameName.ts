import type { Locale } from "@/lib/i18n/locale-config";
import { STORE_FRAME_BY_ID, type StoreFrameId } from "../catalog";
import { de } from "./de";
import { el } from "./el";
import { en, type FlairCopy } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { ar } from "./ar";
import { id } from "./id";
import { it } from "./it";
import { ka } from "./ka";
import { pt } from "./pt";
import { ru } from "./ru";
import { tr } from "./tr";

const COPY: Record<Locale, FlairCopy> = { en, ka, es, tr, ru, pt, de, fr, el, it, id, ar };

/** A store frame's name in `locale` (a Home Kit frame's from kitFrames), else the catalogue's English one. */
export function storeFrameName(id: StoreFrameId, locale: string): string {
  const copy = COPY[locale as Locale] ?? en;
  const kit = (copy.kitFrames as Record<string, { name: string } | undefined>)[id];
  return kit?.name ?? (copy.frameNames as Record<string, string | undefined>)[id] ?? STORE_FRAME_BY_ID[id].name;
}
