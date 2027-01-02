import type { AuctionFriendlyPack, AuctionPackBundle } from "@/lib/queries/auctionFriendly.queries";

export function packTitle(pack: Pick<AuctionFriendlyPack, "title" | "slug">, locale: string): string {
  return pack.title[locale] ?? pack.title.en ?? pack.slug;
}

const NONE: ReadonlySet<string> = new Set();

/** What the bundle's packs still missing cost one by one, in cents. */
export function bundleSeparateCents(packs: readonly AuctionFriendlyPack[], bundle: AuctionPackBundle, unlocked: ReadonlySet<string> = NONE): number {
  const bySlug = new Map(packs.map((pack) => [pack.slug, pack]));
  return bundle.packs.reduce((sum, slug) => sum + (unlocked.has(slug) ? 0 : bySlug.get(slug)?.priceCents ?? 0), 0);
}

export function bundleSavePercent(packs: readonly AuctionFriendlyPack[], bundle: AuctionPackBundle, unlocked: ReadonlySet<string> = NONE): number {
  const separate = bundleSeparateCents(packs, bundle, unlocked);
  return separate > bundle.priceCents ? Math.floor(((separate - bundle.priceCents) * 100) / separate) : 0;
}

/**
 * The bundle while it still beats buying the missing packs one by one; null once it doesn't (the host then buys
 * singles) or when every pack is unlocked.
 */
export function bundleWorthIt(packs: readonly AuctionFriendlyPack[], bundle: AuctionPackBundle | null, unlocked: ReadonlySet<string>): AuctionPackBundle | null {
  if (!bundle) return null;
  return bundleSeparateCents(packs, bundle, unlocked) > bundle.priceCents ? bundle : null;
}

/** At most this many managers block a pack each (drawn at random at a bigger table). The backend's AUCTION2_PACK_DRAFT.blockers. */
export const PACK_BLOCKERS = 4;

/** Whether enough packs seat the room, and may be played by its host, for the table to settle on one by blocking. */
export function packDraftPossible(packs: readonly AuctionFriendlyPack[], unlocked: ReadonlySet<string>, memberCount: number): boolean {
  const seats = Math.max(2, memberCount);
  return packs.filter((pack) => pack.inDraft !== false && (!pack.paid || unlocked.has(pack.slug)) && pack.maxPlayers >= seats).length > Math.min(seats, PACK_BLOCKERS);
}

/**
 * The pack the room plays as things stand: the host's pick when the host may use it and it seats everyone, else the
 * first usable pack that does (the free one first). Mirrors the server's pick at the start.
 */
export function packInPlay(
  packs: readonly AuctionFriendlyPack[],
  chosen: string | null,
  unlocked: ReadonlySet<string>,
  memberCount: number,
): AuctionFriendlyPack | null {
  const usable = packs.filter((pack) => (!pack.paid || unlocked.has(pack.slug)) && pack.maxPlayers >= memberCount);
  return usable.find((pack) => pack.slug === chosen) ?? usable[0] ?? null;
}
