"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { GuestKeepChips, useGuestKeep } from "@/features/rewards/GuestKeep";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useAuthPromptStore } from "@/stores/authPrompt.store";

/**
 * Results screens of the guest-playable modes end with a sign-up nudge for guests. A guest session the server is
 * holding something for (a rank, coins, Matchday 1, the Debut badge) is shown exactly that, in the page and never as a
 * pop-up; one with nothing held gets the plain line (this result itself is not saved: a practice or a friends' match).
 */
export function GuestResultsCta({ className = "" }: { className?: string }) {
  const { t } = useLocale();
  const principal = useRealtimePrincipal();
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const guest = principal.kind === "guest";
  const keep = useGuestKeep(guest);
  if (!guest) return null;
  const button = "w-full rounded-2xl bg-brand-yellow px-6 py-4 font-poppins text-sm font-black uppercase tracking-wide text-black transition-colors hover:bg-brand-yellow-deep";
  if (!keep) {
    return (
      <button type="button" onClick={() => openAuthPrompt("signup")} data-testid="guest-results-cta" className={`${button} ${className}`}>
        {t("friend.guestKeepResults")}
      </button>
    );
  }
  return (
    <div className={`rounded-2xl border border-brand-yellow/60 bg-brand-yellow/10 p-3 ${className}`} data-guest-results-keep>
      <p className="font-poppins text-sm font-black text-white">{t("rewards.guestTrayTitle")}</p>
      <GuestKeepChips keep={keep} className="mt-2" />
      <button type="button" onClick={() => openAuthPrompt("signup")} data-testid="guest-results-cta" className={`mt-3 ${button}`}>
        {t("welcome.createAccount")}
      </button>
    </div>
  );
}
