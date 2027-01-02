import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/api';

/** A card pack the host of a friendly auction room may choose. */
export interface AuctionFriendlyPack {
  slug: string;
  /** By locale; `en` is always there. */
  title: Record<string, string>;
  cards: number;
  /** The largest table the pack can seat. */
  maxPlayers: number;
  /** False: it may not come up when a table blocks packs (out of the ranked rotation, or kept for some countries). */
  inDraft?: boolean;
  /** Bought for real money (else free for everyone). */
  paid: boolean;
  /** USD cents; 0 when it is free or not on sale. */
  priceCents: number;
  /** The store product that sells it alone; null for a free pack, or a paid one not on sale (locked). */
  productSlug: string | null;
  /** The pack's best players with a photo, for its wrapper (no ratings). */
  cover: { name: string; imageUrl: string }[];
}

/** Every paid pack at once, while that beats buying them one by one. */
export interface AuctionPackBundle {
  productSlug: string;
  priceCents: number;
  packs: string[];
}

/**
 * What a friendly auction room can be set to (`GET /api/v1/auction/friendly-options`). `enabled: false` is the legacy
 * auction: three seats, bots in the empty ones, nothing to set.
 */
export interface AuctionFriendlyOptions {
  enabled: boolean;
  packs: AuctionFriendlyPack[];
  /** Starting budgets on offer, in millions. */
  budgets: number[];
  /** Bid clocks on offer, in seconds. */
  clocks: number[];
  /** What a room nobody touched plays. */
  defaults: {
    budget: number; clock: number; managers: boolean;
    /** Absent from a server that has no silent auction to offer. */
    silent?: boolean;
    /** The January transfer window. Absent from a server where the host has no say in it. */
    transfers?: boolean;
    /** These are the ranked rules: with no pack chosen the table blocks packs in turns (else: the first pack is played). */
    draft?: boolean;
  };
  maxPlayers: number;
  bundle: AuctionPackBundle | null;
}

const numbers = (value: unknown): number[] => (Array.isArray(value) ? value.filter((entry): entry is number => typeof entry === 'number' && Number.isFinite(entry)) : []);

/** The answer as this screen reads it: anything malformed is dropped, so a newer server cannot break the room. */
export function parseAuctionFriendlyOptions(raw: unknown): AuctionFriendlyOptions {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const defaults = (body.defaults && typeof body.defaults === 'object' ? body.defaults : {}) as Record<string, unknown>;
  const packs = (Array.isArray(body.packs) ? body.packs : []).flatMap((entry): AuctionFriendlyPack[] => {
    const pack = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    if (typeof pack.slug !== 'string' || !pack.slug) return [];
    const title = (pack.title && typeof pack.title === 'object' ? pack.title : {}) as Record<string, unknown>;
    return [{
      slug: pack.slug,
      title: Object.fromEntries(Object.entries(title).filter((pair): pair is [string, string] => typeof pair[1] === 'string')),
      cards: typeof pack.cards === 'number' ? pack.cards : 0,
      maxPlayers: typeof pack.maxPlayers === 'number' ? pack.maxPlayers : 0,
      ...(pack.inDraft === false ? { inDraft: false } : {}),
      paid: pack.paid === true,
      priceCents: pack.paid === true && typeof pack.priceCents === 'number' ? pack.priceCents : 0,
      productSlug: pack.paid === true && typeof pack.productSlug === 'string' ? pack.productSlug : null,
      cover: (Array.isArray(pack.cover) ? pack.cover : []).flatMap((star) => {
        const { name, imageUrl } = (star && typeof star === 'object' ? star : {}) as Record<string, unknown>;
        return typeof name === 'string' && typeof imageUrl === 'string' && /^https:\/\//.test(imageUrl) ? [{ name, imageUrl }] : [];
      }).slice(0, 3),
    }];
  });
  const rawBundle = (body.bundle && typeof body.bundle === 'object' ? body.bundle : null) as Record<string, unknown> | null;
  const bundle = rawBundle && typeof rawBundle.productSlug === 'string' && typeof rawBundle.priceCents === 'number' && Array.isArray(rawBundle.packs)
    ? { productSlug: rawBundle.productSlug, priceCents: rawBundle.priceCents, packs: rawBundle.packs.filter((slug): slug is string => typeof slug === 'string') }
    : null;
  return {
    enabled: body.enabled === true,
    packs,
    budgets: numbers(body.budgets),
    clocks: numbers(body.clocks),
    defaults: {
      budget: typeof defaults.budget === 'number' ? defaults.budget : 300,
      clock: typeof defaults.clock === 'number' ? defaults.clock : 10,
      managers: defaults.managers !== false,
      ...(typeof defaults.silent === 'boolean' ? { silent: defaults.silent } : {}),
      ...(typeof defaults.transfers === 'boolean' ? { transfers: defaults.transfers } : {}),
      ...(defaults.draft === true ? { draft: true } : {}),
    },
    maxPlayers: typeof body.maxPlayers === 'number' ? body.maxPlayers : 0,
    bundle,
  };
}

export const auctionFriendlyKeys = { options: () => ['auction', 'friendly-options'] as const };

/**
 * Asked only by a screen that shows an auction room. Until it answers (or if it fails) the room reads as the legacy
 * auction, which is what every server before Auction 2.0 friendly rooms is.
 */
export function useAuctionFriendlyOptions(enabled: boolean) {
  return useQuery({
    queryKey: auctionFriendlyKeys.options(),
    // The generated API types predate this route.
    queryFn: async () => parseAuctionFriendlyOptions(await api.GET('/api/v1/auction/friendly-options' as never)),
    enabled,
    staleTime: ({ state: { data } }) => data?.enabled && !data.packs.length ? 0 : 60_000,
    refetchOnReconnect: true,
    retry: 1,
  });
}
