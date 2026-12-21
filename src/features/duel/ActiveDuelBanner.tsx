"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale";
import { useActiveDuelStore } from "@/stores/activeDuel.store";
import { ensureGuestPrincipal, useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useAuthStore } from "@/stores/auth.store";
import { RejoinCard } from "@/features/room/RejoinCard";
import { duelCopy } from "./duel.copy";

/** Anywhere on the site, a player with a live duel (a closed tab, a detour) gets one tap back to it. */
export function ActiveDuelBanner({ className }: { className?: string }) {
  const principal = useRealtimePrincipal();
  const owner = principal.userId;
  // current() applies the owner and the age cap, so a pointer older than any possible duel never renders.
  const active = useActiveDuelStore((state) => (state.active ? state.current(owner) : null));
  const hydrate = useActiveDuelStore((state) => state.hydrate);
  const remembers = useActiveDuelStore((state) => state.remembers);
  const authStatus = useAuthStore((state) => state.status);
  const pathname = usePathname();
  const { locale } = useLocale();
  useEffect(() => { hydrate(owner); }, [hydrate, owner]);
  // Guests only resolve their identity on game and room pages; with a remembered duel it is resolved here too.
  useEffect(() => {
    if (owner || authStatus !== "anonymous" || !remembers()) return;
    void ensureGuestPrincipal(locale);
  }, [owner, authStatus, remembers, locale]);
  if (!active || pathname === `/duelo/${active.matchId}`) return null;
  const copy = duelCopy(locale as Locale);
  return <RejoinCard className={className} href={`/duelo/${active.matchId}`} title={copy.activeDuel.title} detail={copy.games[active.game]} action={copy.activeDuel.back} />;
}
