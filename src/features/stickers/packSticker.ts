import type { ArtKind, PackSticker } from "./opening/fixtures";
import type { OpenedSticker, StickerView } from "./stickers.api";

const ART_KINDS: ReadonlySet<string> = new Set<ArtKind>(["moment", "stadium", "legend", "crowd", "trophy", "goal"]);

/** A name in the reader's language, else English, else the first one there is. */
export const localName = (names: Record<string, string>, locale: string): string => names[locale] ?? names.en ?? Object.values(names)[0] ?? "";

/** One sticker as the openings and the album draw it. */
export function toPackSticker(view: StickerView, isNew: boolean, locale: string): PackSticker {
  return {
    code: view.code,
    name: localName(view.name, locale),
    page: localName(view.pageName, locale),
    art: view.art && ART_KINDS.has(view.art) ? (view.art as ArtKind) : "moment",
    accent: view.accent ?? "#1CB0F6",
    finish: view.finish,
    isNew,
  };
}

/** A pack's stickers in the order they came out. */
export function toPackStickers(contents: readonly OpenedSticker[], views: readonly StickerView[], locale: string): PackSticker[] {
  const byId = new Map(views.map((v) => [v.id, v]));
  return contents.flatMap((c) => {
    const view = byId.get(c.id);
    return view ? [toPackSticker(view, c.isNew, locale)] : [];
  });
}
