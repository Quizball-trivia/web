"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { chestsFrom, useRealMoneyOffers } from "@/features/store/coins/realMoney";
import { readStandard } from "@/features/store/coins/standardPrices";
import { useCurrentCatalogue } from "@/features/store/coins/useCurrentCatalogue";
import { nativeStore } from "@/features/store/nativeBilling";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useStoreTest } from "@/lib/experiments/storeTests";
import { useStoreProducts } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import { newsBundles, type NewsBundle } from "./bundles";
import { readNews, writeNews } from "./newsState";
import type { StoreNewsCard } from "./StoreNewsCard";

const LOOK_MS = 1_200;
const AGAIN_MS = 3_000;

/** The card is tried outside Georgia only (owner 12-29). A profile without a country goes by the device's clock. */
export function inGeorgia(country: string | null | undefined): boolean {
  if (country) return country.toUpperCase() === "GE";
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Tbilisi"; } catch { return false; }
}

/**
 * On Play: the Store's new bundles. Everybody gets "New" on the ways into the Store; half of the members outside Georgia
 * also get a card, once a browser (the `store_news` test). `?store_news=card` shows the card to look at it and records nothing.
 */
export function StoreNews() {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const look = useSearchParams().get("store_news") === "card";
  if (!SEASON_3_ENABLED || nativeStore || !userId) return null;
  return <News key={`${userId}:${look}`} userId={userId} look={look} />;
}

function News({ userId, look }: { userId: string; look: boolean }) {
  const country = useAuthStore((s) => s.user?.country);
  // Asked once: what is already told needs no offers from the server.
  const [untold] = useState(() => readNews(userId) === null);
  const wanted = untold || look;
  const { data: products } = useStoreProducts(wanted);
  const { data: offers, isStale, isFetching, isFetchedAfterMount, isRefetchError } = useRealMoneyOffers(wanted, readStandard());
  // What was on offer when they were told: the card keeps it while it is open.
  const [told, setTold] = useState<NewsBundle[] | null>(null);
  const [closed, setClosed] = useState(false);
  useCurrentCatalogue(offers?.offers, products?.items);
  // Never from an old answer: a bundle bought since would count somebody who is not offered it.
  const known = !isFetching && (!isStale || (isFetchedAfterMount && !isRefetchError));
  const ready = wanted && known && !!products && !!offers;
  const bundles = ready ? newsBundles(chestsFrom(products.items, new Map(offers.offers.map((offer) => [offer.slug, offer]))), offers.offers) : [];
  const some = bundles.length > 0;
  // Fetched in both halves before anybody is told: nobody is counted for a card that has not come.
  const [card, setCard] = useState<{ Card: typeof StoreNewsCard } | null>(null);
  useEffect(() => {
    if (!some) return;
    let left = false;
    import("./StoreNewsCard").then((m) => { if (!left) setCard({ Card: m.StoreNewsCard }); }, () => {});
    return () => { left = true; };
  }, [some]);
  const set = some && card !== null;
  const latest = useRef(bundles);
  useEffect(() => { latest.current = bundles; });

  // Both halves are told at the same moment: the page is in view, with no other window over it.
  useEffect(() => {
    if (!set || told) return;
    let timer = 0;
    const tell = () => {
      if (document.visibilityState !== "visible" || document.querySelector('[role="dialog"], [role="alertdialog"]')) { timer = window.setTimeout(tell, AGAIN_MS); return; }
      // Another tab may have told them, or they have been in the Store, meanwhile.
      if (!look && readNews(userId) !== null) return;
      if (!look) writeNews(userId, "fresh");
      setTold(latest.current);
    };
    timer = window.setTimeout(tell, LOOK_MS);
    return () => window.clearTimeout(timer);
  }, [set, told, look, userId]);

  const group = useStoreTest("store_news", told !== null && !look && !inGeorgia(country) ? userId : undefined);
  if (!told || closed || !card || !(look || group === "test")) return null;
  return <card.Card bundles={told} onClose={() => setClosed(true)} />;
}
