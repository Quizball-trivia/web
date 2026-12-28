import { useMemo } from "react";
import { getAvatarPart } from "@/lib/avatars/parts";
import { useStoreInventory, useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { othersFor, shirtsFor, type Shirt } from "./shirts";

/** The shirts to show this member, null until the catalogue and what they own are known. `coins` is undefined until the balance is. */
export function useShirts(enabled: boolean): { shirts: Shirt[] | null; /** Looks other than shirts. */ others: Shirt[]; coins: number | undefined; /** The balance was asked for since this screen opened, and answered. */ fresh: boolean; shirtOf: (partId: string) => Shirt | null } {
  const club = useAuthStore((s) => s.user?.favorite_club);
  const country = useAuthStore((s) => s.user?.country);
  const { data: products } = useStoreProducts(enabled);
  const { data: inventory } = useStoreInventory(enabled);
  const { data: wallet, isFetchedAfterMount, isFetching, isRefetchError } = useStoreWallet({ enabled });
  const fresh = isFetchedAfterMount && !isFetching && !isRefetchError;
  return useMemo(() => {
    const known = enabled && products && inventory;
    const owned = new Set(inventory?.items.map((item) => item.slug));
    return {
      shirts: known ? shirtsFor({ club, country, products: products.items, owned }) : null,
      others: known ? othersFor(products.items, owned) : [],
      coins: wallet?.coins,
      fresh,
      shirtOf: (partId) => {
        const part = getAvatarPart(partId);
        const product = known && part?.productSlug && !owned.has(part.productSlug) ? products.items.find((p) => p.slug === part.productSlug && p.currency === "coins") : undefined;
        return part && product ? { part, slug: product.slug, price: product.priceCents, of: "popular" } : null;
      },
    };
  }, [enabled, club, country, products, inventory, wallet, fresh]);
}
