"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useIdentityLoadout, useSetIdentityLoadout } from "@/features/flair/api";
import { cn } from "@/lib/utils";
import { STADIUMS, type HomeStadiumId } from "./catalog";
import { useStadiumPreview } from "./useStadiumPreview";
import { StadiumPicture } from "./StadiumPicture";
import { stadiumLoadout, stadiumName, useStadiumCatalogue } from "./store/StadiumsStoreSection";

/**
 * Own profile (owner 12-04): pick which of your stadiums stands behind the profile header, or none. Stadiums you don't
 * own are not listed; the store link is where you get more.
 */
export function ProfileStadiumPicker({ className }: { className?: string }) {
  const { t, locale } = useLocale();
  const tr = t as unknown as (key: string) => string;
  const { loadout } = useIdentityLoadout();
  const { set, busy } = useSetIdentityLoadout();
  const catalogue = useStadiumCatalogue();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const preview = useStadiumPreview(loadout?.enabled === false);
  const mine = preview ?? stadiumLoadout(loadout);
  const owned = STADIUMS.filter((s) => mine.owned.includes(s.id));

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  if (loadout?.enabled === false && !preview) return null;

  const pick = async (id: HomeStadiumId | null) => {
    if (busy || id === mine.equipped) return;
    const result = preview ? { ok: preview.choose(id) } : await set({ stadium: id });
    if (!result.ok) {
      toast.error(t("store.purchaseFailed"));
      return;
    }
    setOpen(false);
  };

  const tile = (selected: boolean) =>
    cn(
      "relative block w-full overflow-hidden rounded-2xl bg-surface-card text-left transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-60",
      selected ? "ring-[3px] ring-store-accent" : "ring-1 ring-white/10 hover:ring-white/30",
    );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full bg-black/35 px-3 font-poppins text-[11px] font-bold uppercase tracking-[0.08em] text-white/85 backdrop-blur-sm transition-colors hover:bg-black/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
          className,
        )}
        data-profile-stadium-button
      >
        {tr("profileS3.stadiumButton")}
        <ChevronRight className="size-3.5" aria-hidden />
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                onClick={() => setOpen(false)}
              >
                <motion.section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="stadium-picker-title"
                  className="relative max-h-[88vh] w-full max-w-[640px] overflow-y-auto rounded-t-[24px] border-[3px] border-store-accent bg-store-card p-6 text-white sm:rounded-[24px] sm:p-8"
                  initial={reduce ? false : { y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={reduce ? undefined : { y: 24, opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  onClick={(e) => e.stopPropagation()}
                  data-profile-stadium-picker
                >
                  <ModalCloseButton onClose={() => setOpen(false)} />
                  <div className="pr-14">
                    <div>
                      <h2 id="stadium-picker-title" className="font-poppins text-[22px] font-semibold leading-tight sm:text-[26px]">{tr("profileS3.stadiumTitle")}</h2>
                      <p className="mt-2 font-poppins text-[14px] font-medium text-white/60">{preview ? "Local preview · Saved in this browser" : tr("profileS3.stadiumHint")}</p>
                    </div>
                  </div>

                  {owned.length === 0 ? (
                    <p className="mt-5 rounded-2xl bg-surface-card px-4 py-6 text-center font-poppins text-[13px] font-semibold text-white/70">{tr("profileS3.stadiumEmpty")}</p>
                  ) : (
                    <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {owned.map((s) => {
                        const on = s.id === mine.equipped;
                        return (
                          <li key={s.id}>
                            <button type="button" disabled={busy} onClick={() => void pick(s.id)} aria-pressed={on} className={tile(on)} data-stadium-option={s.id}>
                              <span className="relative block aspect-[16/10] overflow-hidden bg-white/[0.04]"><StadiumPicture id={s.id} /></span>
                              <span className="relative z-[1] flex items-center gap-1.5 bg-surface-card px-2.5 py-2 font-poppins text-[12px] font-bold leading-tight">
                                <span className="min-w-0 flex-1 truncate">{stadiumName(s.id, locale, catalogue[s.id])}</span>
                                {on && <Check className="size-3.5 shrink-0 text-store-accent" strokeWidth={3} aria-hidden />}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                      <li>
                        <button type="button" disabled={busy} onClick={() => void pick(null)} aria-pressed={!mine.equipped} className={tile(!mine.equipped)} data-stadium-option="none">
                          <span className="grid aspect-[16/10] place-items-center bg-surface-card font-poppins text-[11px] font-bold uppercase tracking-[0.1em] text-white/40">—</span>
                          <span className="relative z-[1] flex items-center gap-1.5 bg-surface-card px-2.5 py-2 font-poppins text-[12px] font-bold leading-tight">
                            <span className="min-w-0 flex-1 truncate">{tr("profileS3.stadiumNone")}</span>
                            {!mine.equipped && <Check className="size-3.5 shrink-0 text-store-accent" strokeWidth={3} aria-hidden />}
                          </span>
                        </button>
                      </li>
                    </ul>
                  )}

                  <Link href="/store#stadiums" onClick={() => setOpen(false)} className="mt-4 inline-flex min-h-11 items-center gap-1 rounded-full px-1 font-poppins text-[12px] font-bold uppercase tracking-[0.08em] text-brand-yellow hover:text-white">
                    {tr("profileS3.stadiumBrowse")}
                    <ChevronRight className="size-3.5" aria-hidden />
                  </Link>
                </motion.section>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
