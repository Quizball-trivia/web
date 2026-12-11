"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Award, CalendarCheck, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import type { GuestTray } from "./rewards.api";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

/** A guest's result: what signing up keeps (Matchday 1, Debut, coins up to the cap), once. */
export function GuestTraySheet({ tray, onClose }: { tray: GuestTray; onClose: () => void }) {
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const reduced = useReducedMotion() ?? false;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, []);
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center md:items-center" role="presentation" data-guest-tray>
      <motion.button type="button" tabIndex={-1} aria-label={tr("rewards.close")} className="absolute inset-0 bg-black/60" onClick={onClose}
        initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.section role="dialog" aria-modal="true" aria-labelledby="guest-tray-title"
        onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}
        className="relative w-full max-w-md rounded-t-3xl border border-white/10 bg-surface-play-card px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 text-white shadow-2xl md:rounded-3xl md:pb-5"
        initial={reduced ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { y: 40, opacity: 0 }} transition={{ duration: 0.25 }}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="guest-tray-title" className="text-2xl uppercase leading-tight" style={poppins}>{tr("rewards.guestTrayTitle")}</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="-mr-1 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label={tr("rewards.close")}>
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <ul className="mt-4 divide-y divide-white/[0.06] rounded-2xl bg-white/[0.04]">
          {tray.matchday && <li className="flex items-center gap-2 px-3.5 py-2.5 text-sm"><CalendarCheck className="size-4 text-brand-green-light" aria-hidden />{tr("rewards.guestTrayMatchday")}</li>}
          {tray.debut && <li className="flex items-center gap-2 px-3.5 py-2.5 text-sm"><Award className="size-4 text-brand-yellow" aria-hidden />{tr("rewards.guestTrayDebut")}</li>}
          {tray.coins > 0 && <li className="flex items-center gap-2 px-3.5 py-2.5 font-poppins text-sm font-bold text-brand-yellow"><CoinIcon size={16} />{tr("rewards.guestTrayCoins", { count: tray.coins })}</li>}
        </ul>
        <SignInLink placement="reward_guest_tray" className="mt-4 block w-full rounded-full bg-brand-green py-3 text-center font-poppins text-sm font-bold uppercase tracking-wide text-white hover:bg-brand-green-deep">
          {tr("rewards.guestTraySignUp")}
        </SignInLink>
      </motion.section>
    </div>
  );
}
