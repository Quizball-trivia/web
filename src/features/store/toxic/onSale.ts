'use client';

import { useContext } from 'react';
import { QueryClient, QueryClientContext, useQuery } from '@tanstack/react-query';
import { SEASON_3_ENABLED } from '@/lib/config';
import { getStoreProductsQuery } from '@/lib/queries/store.queries';

export const TOXIC_PACK_SLUG = 's3_toxic_cards';
/** The Store opens on it with the buy window up. */
export const TOXIC_PACK_HREF = `/store?offer=${TOXIC_PACK_SLUG}`;
export const TOXIC_SECTION_HREF = '/store#toxic';

let spare: QueryClient | undefined;

/**
 * What of the Toxic Cards the catalogue sells now: the pack (money, never in the phone app, whose shop does not have
 * it) and the single items (coins). Nothing until the catalogue is here, so a match never offers what cannot be had.
 */
export function useToxicOnSale(wanted = true): { pack: boolean; singles: boolean } {
  const client = useContext(QueryClientContext);
  const { data } = useQuery({ ...getStoreProductsQuery(), enabled: wanted && SEASON_3_ENABLED && !!client }, client ?? (spare ??= new QueryClient()));
  const has = (test: (slug: string) => boolean) => data?.items.some((item) => test(item.slug)) === true;
  return {
    pack: process.env.NEXT_PUBLIC_NATIVE_APP !== '1' && has((slug) => slug === TOXIC_PACK_SLUG),
    singles: has((slug) => slug.startsWith('toxic_emotes_')),
  };
}
