import { SEASON_3_ENABLED } from "@/lib/config";
import { useQuery } from "@tanstack/react-query";
import {
  getStoreInventory,
  getStoreWallet,
  listStoreProducts,
  type StoreInventoryResponse,
  type StoreProductResponse,
  type StoreWalletResponse,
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
  if (type !== "coin_pack" && type !== "ticket_pack") return 1;
  if (typeof metadata !== "object" || metadata === null) return 0;

  const value = type === "coin_pack"
    ? (metadata as { coins?: unknown }).coins
    : (metadata as { tickets?: unknown }).tickets;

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

type CachedWallet = {
  ownerId?: string;
  coins: number;
  tickets: number;
  ticketPurchaseCooldown?: StoreWalletResponse["ticketPurchaseCooldown"];
  ticketsEnabled?: false;
  updatedAt: number;
};

function readCachedWallet(): CachedWallet | null {
  const cached = storage.get<CachedWallet | null>(STORAGE_KEYS.STORE_WALLET, null);
  if (!cached) return null;
  if (
    typeof cached.coins !== "number" ||
    typeof cached.tickets !== "number" ||
    typeof cached.updatedAt !== "number"
  ) {
    return null;
  }
  // One copy is shared by every tab and account of this browser: only the signed-in account's own balance may show.
  if (!SEASON_3_ENABLED) return cached;
  const ownerId = currentOwnerId();
  if (!ownerId || cached.ownerId !== ownerId) return null;
  return cached;
}

function currentOwnerId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
}

function writeCachedWallet(wallet: StoreWalletResponse, ownerId?: string): void {
  storage.set(STORAGE_KEYS.STORE_WALLET, {
    ...(ownerId ? { ownerId } : {}),
    coins: wallet.coins,
    tickets: wallet.tickets,
    ticketPurchaseCooldown: wallet.ticketPurchaseCooldown,
    ...(wallet.ticketsEnabled === false ? { ticketsEnabled: false as const } : {}),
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
  queryFn: async (): Promise<StoreWalletResponse> => {
    const ownerId = currentOwnerId();
    const wallet = await getStoreWallet();
    // A balance read for an account that has since signed out of this tab must not seed the next one.
    if (!SEASON_3_ENABLED) writeCachedWallet(wallet);
    else if (ownerId && currentOwnerId() === ownerId) writeCachedWallet(wallet, ownerId);
    return wallet;
  },
  initialData: ((): StoreWalletResponse | undefined => {
    const cached = readCachedWallet();
    if (!cached) return undefined;
    return {
      coins: cached.coins,
      tickets: cached.tickets,
      // Normalize instead of `??`: a wallet cached before the economy-v3
      // deploy has a cooldown object WITHOUT ticketsRemainingInWindow — merge
      // field-by-field so the declared StoreWalletResponse shape always holds.
      ticketPurchaseCooldown: {
        canBuy: cached.ticketPurchaseCooldown?.canBuy ?? true,
        nextAvailableAt: cached.ticketPurchaseCooldown?.nextAvailableAt ?? null,
        remainingSeconds:
          typeof cached.ticketPurchaseCooldown?.remainingSeconds === "number"
            ? cached.ticketPurchaseCooldown.remainingSeconds
            : 0,
        ticketsRemainingInWindow:
          typeof cached.ticketPurchaseCooldown?.ticketsRemainingInWindow === "number"
            ? cached.ticketPurchaseCooldown.ticketsRemainingInWindow
            : cached.ticketPurchaseCooldown?.canBuy === false
              ? 0
              : 5,
      },
      // Season 3 without tickets: kept so the first paint (from this cache) shows no ticket gate either.
      ...(cached.ticketsEnabled === false ? { ticketsEnabled: false as const } : {}),
    };
  })(),
  initialDataUpdatedAt: readCachedWallet()?.updatedAt,
  ...STORE_WALLET_QUERY_OPTIONS,
});

export function useStoreWallet(options?: { enabled?: boolean }) {
  const authStatus = useAuthStore((state) => state.status);
  return useQuery<StoreWalletResponse>({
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
