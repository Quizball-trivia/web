"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useStoreTest } from "@/lib/experiments/storeTests";
import { useAuthStore } from "@/stores/auth.store";

/** No word from the server by then: the usual offer. */
const UNKNOWN_MS = 8_000;

const Card = dynamic(() => import("./SaveForShirtCard").then((m) => m.SaveForShirtCard), { ssr: false });

/** On a result screen: the shirt the member saves for. The other half of the test, guests and matches that pay nothing get `otherwise`. */
export function SaveForShirt({ ranked, paying, className, otherwise = null }: {
  /** A match that pays coins: only these are in the test. Undefined until the server has said so. */
  ranked: boolean | undefined;
  /** Its coins are still on their way. */
  paying: boolean;
  className?: string;
  otherwise?: ReactNode;
}) {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const group = useStoreTest("save_shirt", ranked ? userId : undefined);
  const unknown = ranked === undefined;
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!unknown) return;
    const timer = window.setTimeout(() => setLate(true), UNKNOWN_MS);
    return () => window.clearTimeout(timer);
  }, [unknown]);
  // Neither of the two for a moment, rather than one that turns into the other.
  if (SEASON_3_ENABLED && userId && unknown && !late) return null;
  return group === "test" && userId ? <Card key={userId} userId={userId} paying={paying} className={className} /> : otherwise;
}
