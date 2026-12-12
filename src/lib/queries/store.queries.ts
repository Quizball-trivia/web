import { SEASON_3_ENABLED } from "@/lib/config";
import { useQuery } from "@tanstack/react-query";
import {
  getStoreInventory,
  getStoreWallet,
  listStoreProducts,
  type StoreInventoryResponse,
  type StoreProductResponse,
} from "@/lib/repositories/store.repo";
import { queryKeys } from "@/lib/queries/queryKeys";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import { useAuthStore } from "@/stores/auth.store";

export interface StoreProductDTO {
  id: string;
  slug: string;
  type: StoreProductResponse["type"];
  name: Record<string, string>;
  description: Record<string, string>;
  priceCents: number;
  currency: string;
  metadata: unknown;
  displayAmount: number;
}

export interface StoreInventoryItemDTO {
  inventoryId: string;
  productId: string;
  slug: string;
  type: StoreProductResponse["type"];
  name: Record<string, string>;
  description: Record<string, string>;
  metadata: unknown;
  quantity: number;
  acquiredAt: string;
}

function getDisplayAmount(type: StoreProductResponse["type"], metadata: unknown): number {
  if (type !== "coin_pack") return 1;
  if (typeof metadata !== "object" || metadata === null) return 0;

  const value = (metadata as { coins?: unknown }).coins;
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.trunc(value));
}

const toStoreProductDTO = (item: StoreProductResponse): StoreProductDTO => ({
  id: item.id,
  slug: item.slug,
  type: item.type,
  name: item.name,
  description: item.description,
  priceCents: item.priceCents,
  currency: item.currency,
  metadata: item.metadata,
  displayAmount: getDisplayAmount(item.type, item.metadata),
});

const toStoreInventoryDTO = (
  item: StoreInventoryResponse["items"][number]
): StoreInventoryItemDTO => ({
  inventoryId: item.inventoryId,
  productId: item.productId,
  slug: item.slug,
  type: item.type,
  name: item.name,
  description: item.description,
  metadata: item.metadata,
  quantity: item.quantity,
  acquiredAt: item.acquiredAt,
});

const STORE_PRODUCTS_QUERY_OPTIONS = {
  staleTime: 10 * 60_000,
  gcTime: 30 * 60_000,
} as const;

const STORE_WALLET_QUERY_OPTIONS = {
  staleTime: 5 * 60_000,
  gcTime: 30 * 60_000,
  // Without these the cached wallet (initialData from localStorage) can show a
  // stale balance for up to staleTime — e.g. an admin grant or a purchase made
  // on another device won't appear until the cache expires. Mobile Safari makes
  // this worse by suspending the tab. Always revalidate on mount and on focus.
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
} as const;

/** Coins only: the API still sends deprecated ticket fields for old clients, and they are dropped here. */
export interface StoreWallet {
  coins: number;
  /** Coins still owed after a refund (Season 3 backends; older ones send none). Not cached. */
  coinDebt?: number;
}

type CachedWallet = { ownerId?: string; coins: number; updatedAt: number };

function readCachedWallet(): CachedWallet | null {
  const cached = storage.get<Partial<CachedWallet> | null>(STORAGE_KEYS.STORE_WALLET, null);
  if (!cached || typeof cached.coins !== "number" || typeof cached.updatedAt !== "number") {
    return null;
  }
  // One copy is shared by every tab and account of this browser: only the signed-in account's own balance may show.
  if (SEASON_3_ENABLED) {
    const ownerId = currentOwnerId();
    if (!ownerId || cached.ownerId !== ownerId) return null;
  }
  return { coins: cached.coins, updatedAt: cached.updatedAt };
}

function currentOwnerId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
}

function writeCachedWallet(wallet: StoreWallet, ownerId?: string): void {
  storage.set(STORAGE_KEYS.STORE_WALLET, {
    ...(ownerId ? { ownerId } : {}),
    coins: wallet.coins,
    updatedAt: Date.now(),
  } satisfies CachedWallet);
}

const STORE_INVENTORY_QUERY_OPTIONS = {
  staleTime: 60_000,
  gcTime: 30 * 60_000,
  refetchOnWindowFocus: true,
} as const;

export const getStoreProductsQuery = () => ({
  queryKey: queryKeys.store.products(),
  queryFn: async (): Promise<{ items: StoreProductDTO[] }> => {
    const data = await listStoreProducts();
    return {
      items: data.items.map(toStoreProductDTO),
    };
  },
  ...STORE_PRODUCTS_QUERY_OPTIONS,
});

export function useStoreProducts(enabled = true) {
  return useQuery({ ...getStoreProductsQuery(), enabled });
}

export const getStoreWalletQuery = () => ({
  queryKey: queryKeys.store.wallet(),
  queryFn: async (): Promise<StoreWallet> => {
    const ownerId = currentOwnerId();
    const response = await getStoreWallet();
    const wallet: StoreWallet = {
      coins: response.coins,
      ...(typeof response.coinDebt === "number" ? { coinDebt: response.coinDebt } : {}),
    };
    // A balance read for an account that has since signed out of this tab must not seed the next one.
    if (!SEASON_3_ENABLED) writeCachedWallet(wallet);
    else if (ownerId && currentOwnerId() === ownerId) writeCachedWallet(wallet, ownerId);
    return wallet;
  },
  initialData: ((): StoreWallet | undefined => {
    const cached = readCachedWallet();
    return cached ? { coins: cached.coins } : undefined;
  })(),
  initialDataUpdatedAt: readCachedWallet()?.updatedAt,
  ...STORE_WALLET_QUERY_OPTIONS,
});

export function useStoreWallet(options?: { enabled?: boolean }) {
  const authStatus = useAuthStore((state) => state.status);
  return useQuery<StoreWallet>({
    ...getStoreWalletQuery(),
    enabled: authStatus === "authenticated" && options?.enabled !== false,
  });
}

export const getStoreInventoryQuery = () => ({
  queryKey: queryKeys.store.inventory(),
  queryFn: async (): Promise<{ items: StoreInventoryItemDTO[] }> => {
    const data = await getStoreInventory();
    return {
      items: data.items.map(toStoreInventoryDTO),
    };
  },
  ...STORE_INVENTORY_QUERY_OPTIONS,
});

export function useStoreInventory(enabled = true) {
  const authStatus = useAuthStore((state) => state.status);
  return useQuery({
    ...getStoreInventoryQuery(),
    enabled: enabled && authStatus === "authenticated",
  });
}
