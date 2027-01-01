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

/** Whether a catalogue sells the Toxic Cards: the pack, for money, never in the phone app, whose shop does not have it. */
export const sellsToxic = (products: readonly { slug: string }[] | undefined): boolean =>
  process.env.NEXT_PUBLIC_NATIVE_APP !== '1' && products?.some((item) => item.slug === TOXIC_PACK_SLUG) === true;

/**
 * Whether the Toxic Cards are on sale now. They come as the pack alone, none of them for coins (owner 12-30). False
 * until the catalogue is here, so a match never offers what cannot be had.
 */
export function useToxicOnSale(wanted = true): boolean {
  const client = useContext(QueryClientContext);
  const { data } = useQuery({ ...getStoreProductsQuery(), enabled: wanted && SEASON_3_ENABLED && !!client }, client ?? (spare ??= new QueryClient()));
  return sellsToxic(data?.items);
}
