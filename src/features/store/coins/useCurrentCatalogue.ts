import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { StoreProductDTO } from "@/lib/queries/store.queries";
import type { RealMoneyOffer } from "./realMoney";

/** The offers are asked for more often than the catalogue: one it does not know yet means something has just gone on sale. */
export function useCurrentCatalogue(offers: readonly RealMoneyOffer[] | undefined, products: readonly StoreProductDTO[] | undefined): void {
  const client = useQueryClient();
  const asked = useRef("");
  const missing = offers && products ? offers.map((offer) => offer.slug).filter((slug) => !products.some((product) => product.slug === slug)).sort().join() : "";
  useEffect(() => {
    // Once for each: an offer the catalogue really does not have is not asked about again and again.
    if (!missing || asked.current === missing) return;
    asked.current = missing;
    void client.invalidateQueries({ queryKey: queryKeys.store.products() });
  }, [missing, client]);
}
