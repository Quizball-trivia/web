"use client";

import { nativeStore, useDeviceStore } from "@/features/store/nativeBilling";
import { useEffect, useRef } from "react";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Users } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import type { AuctionFriendlyPack, AuctionPackBundle } from "@/lib/queries/auctionFriendly.queries";
import { formatUsd } from "@/features/store/coins/realMoney";
import { PackWrapper, Snowfall } from "./PackWrapper";
import styles from "./packWrapper.module.css";
import { MiniFan } from "./AuctionPacksPanel";
import { bundleSavePercent, bundleSeparateCents, packTitle } from "./packs";

// Keep the store's amount and currency together inside translated button text.
function inlinePrice(price?: string) {
  return `\u2068${(price ?? "—").replaceAll(" ", "\u00a0")}\u2069`;
}

export type SheetTarget = { kind: "pack"; slug: string } | { kind: "bundle" };

export interface PackSheetProps {
  target: SheetTarget | null;
  packs: readonly AuctionFriendlyPack[];
  /** The bundle while it still beats the singles (bundleWorthIt), else null. */
  bundle: AuctionPackBundle | null;
  unlocked: ReadonlySet<string>;
  /** A checkout is being opened: buttons wait. */
  busy: boolean;
  onBuy: (productSlug: string) => void;
  onClose: () => void;
}

function Shell({ open, busy, onClose, children, label }: { open: boolean; busy: boolean; onClose: () => void; children: React.ReactNode; label: string }) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog, open);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !busy && onClose()}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onClick={(event) => event.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-brand-blue outline-none pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_30px_80px_rgba(22,69,255,0.45)] ring-1 ring-white/20 sm:rounded-[28px]"
            style={{ backgroundImage: "radial-gradient(120% 60% at 50% 0%, rgba(255,255,255,0.18), transparent 60%), linear-gradient(180deg, transparent 40%, rgba(6,16,61,0.55) 100%)" }}
          >
            <ModalCloseButton label={t("common.close")} className="top-3 right-3 rtl:right-auto rtl:left-3" onClose={() => !busy && onClose()} />
            <span className="pointer-events-none absolute inset-x-0 top-0 h-[300px] overflow-hidden rounded-t-[28px]"><Snowfall count={26} /></span>
            <div className="relative">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function BundleRow({ packs, bundle, unlocked, busy, onBuy }: { packs: readonly AuctionFriendlyPack[]; bundle: AuctionPackBundle; unlocked: ReadonlySet<string>; busy: boolean; onBuy: () => void }) {
  const { t } = useLocale();
  const device = useDeviceStore();
  const save = nativeStore ? 0 : bundleSavePercent(packs, bundle, unlocked);
  const separate = bundleSeparateCents(packs, bundle, unlocked);
  return (
    <button type="button" disabled={busy} onClick={onBuy} data-pack-buy="bundle" className={`${styles.bundle} relative mt-6 block w-full text-start disabled:opacity-60`}>
      <span className="absolute -top-3 start-4 z-10 rounded-full bg-brand-yellow px-3 py-1 text-[11px] font-black uppercase tracking-wider text-black">{t("auctionPacks.bestValue")}</span>
      <span className={`${styles.bundleInner} flex items-center gap-3 py-4 pl-2 pr-4`}>
        <MiniFan slugs={bundle.packs} size={40} />
        <span className="min-w-0 flex-1">
          <b className="block text-lg font-black leading-tight text-white">{t("auctionPacks.allPacks", { count: bundle.packs.length })}</b>
          {save > 0 && <span className="block text-sm font-bold text-brand-yellow">{t("auctionPacks.save", { percent: save })}</span>}
        </span>
        <span className="flex shrink-0 flex-col items-end">
          {!nativeStore && separate > bundle.priceCents && <s className="text-xs font-bold text-white/40 tabular-nums">{formatUsd(separate)}</s>}
          <b className="text-2xl font-black leading-none text-brand-yellow tabular-nums">{nativeStore ? device.price(bundle.productSlug) ?? "—" : formatUsd(bundle.priceCents)}</b>
        </span>
      </span>
    </button>
  );
}

export function PackSheet({ target, packs, bundle, unlocked, busy, onBuy, onClose }: PackSheetProps) {
  const { t, locale } = useLocale();
  const device = useDeviceStore();
  const pack = target?.kind === "pack" ? packs.find((entry) => entry.slug === target.slug) ?? null : null;
  const open = target !== null && (!nativeStore || !!device.price(target.kind === "bundle" ? bundle?.productSlug : pack?.productSlug)) && (target.kind === "bundle" ? bundle !== null : pack !== null && pack.productSlug !== null);
  const label = pack ? packTitle(pack, locale) : bundle ? t("auctionPacks.bundleTitle", { count: bundle.packs.length }) : "";

  return (
    <Shell open={open} busy={busy} onClose={onClose} label={label}>
      {pack && pack.productSlug && (
        <div data-pack-sheet={pack.slug}>
          <div className="relative px-6 pb-5 pt-8">
            <div className="relative flex flex-col items-start gap-4 min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-5">
              <PackWrapper slug={pack.slug} size="lg" title={packTitle(pack, locale)} faces={pack.cover} tilt lit className="w-[132px] shrink-0 sm:w-[148px]" />
              <span className="min-w-0 pe-6">
                <span className="block text-[11px] font-black uppercase tracking-[0.18em] text-brand-yellow">{t("auctionPacks.title")}</span>
                <h2 className="mt-1 text-[24px] font-black leading-[1.02] text-white [overflow-wrap:anywhere] min-[400px]:text-[28px]">{packTitle(pack, locale)}</h2>
                <span className="mt-1.5 block text-sm font-semibold text-white/85">{t("auctionPacks.cards", { count: pack.cards.toLocaleString(locale) })}</span>
                {pack.cover.length > 0 && (
                  <span className="mt-3 flex flex-col gap-1">
                    {pack.cover.map((star) => (
                      <span key={star.imageUrl} className="flex items-center gap-2 text-[13px] font-bold text-white">
                        {/* eslint-disable-next-line @next/next/no-img-element -- remote player photos of unknown size */}
                        <img src={star.imageUrl} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} className="size-6 shrink-0 rounded-full bg-white/10 object-cover object-top ring-1 ring-white/30" />
                        <span className="truncate">{star.name}</span>
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </div>
          </div>
          <div className="px-5 pt-5 sm:px-6">
            <p className="flex items-center gap-3 text-[15px] font-semibold leading-snug text-white/90">
              <Users className="size-6 shrink-0" aria-hidden="true" />
              {t("auctionPacks.buyOnce")}
            </p>
            {bundle && (!nativeStore || device.price(bundle.productSlug)) && <BundleRow packs={packs} bundle={bundle} unlocked={unlocked} busy={busy} onBuy={() => onBuy(bundle.productSlug)} />}
            <button
              type="button"
              disabled={busy}
              onClick={() => onBuy(pack.productSlug!)}
              data-pack-buy="single"
              className={`${bundle ? "mt-3" : "mt-5"} flex min-h-14 px-3 py-2 w-full items-center justify-center gap-2 rounded-2xl bg-brand-yellow text-base font-black text-black shadow-[0_6px_20px_rgba(255,229,0,0.3)] transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-60`}
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {t("auctionPacks.onlyPack", { pack: packTitle(pack, locale), price: nativeStore ? inlinePrice(device.price(pack.productSlug)) : formatUsd(pack.priceCents) })}
            </button>
          </div>
        </div>
      )}
      {target?.kind === "bundle" && bundle && (
        <div className="px-5 pt-7 sm:px-6" data-pack-sheet="bundle">
          <h2 className="pe-12 text-[26px] font-black leading-tight text-white">{t("auctionPacks.bundleTitle", { count: bundle.packs.length })}</h2>
          <div className="mt-4 grid grid-cols-3 gap-2 min-[390px]:grid-cols-4 sm:grid-cols-5">
            {bundle.packs.map((slug) => {
              const entry = packs.find((p) => p.slug === slug);
              const owned = unlocked.has(slug);
              return (
                <span key={slug} className="flex min-w-0 flex-col items-center gap-1">
                  <PackWrapper slug={slug} size="sm" delay={150 + bundle.packs.indexOf(slug) * 60} className={owned ? "w-[78%] opacity-50" : "w-[78%]"} />
                  <span className="max-w-full text-center text-[11px] [overflow-wrap:anywhere] font-bold leading-tight text-white">{entry ? packTitle(entry, locale) : slug}</span>
                </span>
              );
            })}
          </div>
          <p className="mt-5 flex items-center gap-3 text-[15px] font-semibold leading-snug text-white/80">
            <Users className="size-6 shrink-0" aria-hidden="true" />
            {t("auctionPacks.bundleBuyOnce")}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => onBuy(bundle.productSlug)}
            data-pack-buy="bundle"
            className="mt-5 flex min-h-14 px-3 py-2 w-full items-center justify-center gap-2 rounded-2xl bg-brand-yellow text-base font-black text-black transition-transform active:scale-[0.99] disabled:opacity-60"
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {t("auctionPacks.getAll", { count: bundle.packs.length, price: nativeStore ? inlinePrice(device.price(bundle.productSlug)) : formatUsd(bundle.priceCents) })}
          </button>
          <p className="mt-2.5 text-center text-xs font-semibold text-white/75">
            {!nativeStore && t("auctionPacks.separately", { price: formatUsd(bundleSeparateCents(packs, bundle, unlocked)) })}
          </p>
        </div>
      )}
    </Shell>
  );
}
