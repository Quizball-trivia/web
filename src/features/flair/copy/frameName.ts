import { STORE_FRAME_BY_ID, type StoreFrameId } from "../catalog";
import type { FlairCopy } from "./en";

/** A store frame's name in `copy`'s language (a Home Kit frame's from kitFrames), else the catalogue's English one. */
export function storeFrameName(id: StoreFrameId, copy: FlairCopy): string {
  const kit = (copy.kitFrames as Record<string, { name: string } | undefined>)[id];
  return kit?.name ?? (copy.frameNames as Record<string, string | undefined>)[id] ?? STORE_FRAME_BY_ID[id].name;
}
