"use client";

import dynamic from "next/dynamic";

import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { nativeStore } from "@/features/store/nativeBilling";

// Its player and clips are fetched when a match is over, not with the match.
const Card = dynamic(() => import("./ResultOfferCard"), { ssr: false });

/** What a result screen shows of the Store: one bundle as it looks in use, and the way to its buy window. Members only, on the web. */
export function ResultOffer(props: { /** The rival scored with a toxic celebration. */ rivalToxic?: boolean; /** What the rival wore: a Star Pack's look is offered. */ rivalLook?: { jersey?: string | null; hair?: string | null } | null; className?: string }) {
  const member = useAuthStore((s) => s.status === "authenticated");
  return SEASON_3_ENABLED && !nativeStore && member ? <Card {...props} /> : null;
}
