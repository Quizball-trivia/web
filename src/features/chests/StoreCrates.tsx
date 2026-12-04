"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { Check, Star } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { useLocale } from "@/contexts/LocaleContext";
import { toCollectible } from "@/features/collection-layouts/model";
import { useFlairCopy } from "@/features/flair/copy";
import { entryName } from "@/features/profile/season3/collection/entry";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useStoreSearchQuery } from "@/features/store/search/StoreSearchProvider";
import { newRequestId } from "@/features/streaks/streakMoments";
import { UnlockMoment, type UnlockItem } from "@/features/unlock/UnlockMoment";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { CRATE_BAND, RARITIES, RARITY_COLOR } from "./chests";
import { CrateArt } from "./CrateArt";
import { CrateOpenError, fetchCrates, openCrate, type Crate, type CrateItem, type CrateReceipt } from "./crates.api";
import { CrateReel } from "./CrateReel";
import { SpecialMark } from "./SpecialTile";

const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
export const CRATES_QUERY_KEY = ["store", "crates"] as const;

const pct = (n: number): string => (n >= 10 || Number.isInteger(n) ? String(Math.round(n * 10) / 10) : n >= 1 ? n.toFixed(1) : String(Number(n.toPrecision(2))));

/**
 * Store crates (owner 12-04, "build them in store with animation"): one random store item each, every possible item and
 * its chance shown before buying, the server draws and charges once, then the reel and the shared unlock moment.
 * Hidden unless Season 3 is on and the server has crates on (and not where they're blocked).
 */
export function StoreCrates() {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const owner = (user?.avatar_customization ?? null) as AvatarCustomization | null;
  const queryClient = useQueryClient();
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const crates = useQuery({ queryKey: CRATES_QUERY_KEY, queryFn: fetchCrates, enabled: SEASON_3_ENABLED && status === "authenticated", staleTime: 60_000 });
  const wallet = useStoreWallet({ enabled: SEASON_3_ENABLED });
  const coins = wallet.data?.coins ?? 0;

  const [detail, setDetail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [spin, setSpin] = useState<{ crate: Crate; receipt: CrateReceipt } | null>(null);
  const [reveal, setReveal] = useState<UnlockItem[]>([]);
  const [run, setRun] = useState(0);
  // One purchase intent per confirm: a retry after a lost response reuses it, so the server never charges twice.
  const intent = useRef<{ crateId: string; requestId: string } | null>(null);
  const [artScope, animateArt] = useAnimate();
  const searching = Boolean(useStoreSearchQuery()?.applied);

  const nameOf = useCallback((item: CrateItem) => entryName(item, copy, locale), [copy, locale]);
  const crateName = useCallback((c: Pick<Crate, "id" | "name">) => {
    const key = `crates.name.${c.id}` as MessageKey;
    const local = t(key);
    return local !== key ? local : c.name[locale] ?? c.name.en ?? c.id;
  }, [t, locale]);

  const state = crates.data;
  // Hidden during a store search, but kept mounted while a spin or reveal is playing.
  if (!SEASON_3_ENABLED || !state || state.blocked || state.crates.length === 0 || (searching && !spin && reveal.length === 0)) return null;
  const picked = state.crates.find((c) => c.id === detail) ?? null;

  const open = async (crate: Crate) => {
    if (pending) return;
    if (intent.current?.crateId !== crate.id) intent.current = { crateId: crate.id, requestId: newRequestId() };
    setPending(true);
    try {
      const [{ receipt, wallet: next }] = await Promise.all([
        openCrate(crate.id, crate.version, intent.current.requestId),
        reduce || !artScope.current ? Promise.resolve() : animateArt(artScope.current, { rotate: [0, -4, 4, -3, 3, 0], y: [0, -6, 0] }, { duration: 0.5 }),
      ]);
      intent.current = null;
      queryClient.setQueryData(queryKeys.store.wallet(), next);
      setDetail(null);
      setSpin({ crate, receipt });
    } catch (error) {
      const code = error instanceof CrateOpenError ? error.code : "";
      // A definite refusal: nothing was charged, the next try is a new intent. A lost response keeps the intent.
      if (error instanceof CrateOpenError && error.status < 500 && error.status !== 401) intent.current = null;
      if (code === "price_changed" || code === "item_unavailable") void queryClient.invalidateQueries({ queryKey: CRATES_QUERY_KEY });
      toast.error(
        code === "not_enough_coins" ? t("crates.notEnough")
          : code === "price_changed" ? t("crates.changed")
          : code === "item_unavailable" ? t("crates.unavailable")
          : t("crates.failed"),
      );
    } finally {
      setPending(false);
    }
  };

  const spinDone = () => {
    if (!spin) return;
    const { crate, receipt } = spin;
    const item = toCollectible(receipt.prize, null, nameOf(receipt.prize));
    setReveal([receipt.duplicate
      ? { item, kicker: t("crates.duplicate"), how: t("crates.duplicateHow", { back: receipt.coinsBack.toLocaleString(), net: (receipt.coinsSpent - receipt.coinsBack).toLocaleString() }) }
      : { item, how: t("crates.fromCrate", { name: crateName(crate) }) }]);
    setRun((n) => n + 1);
    setSpin(null);
    void queryClient.invalidateQueries({ queryKey: CRATES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void queryClient.invalidateQueries({ queryKey: ["profile-s3"] });
  };

  return (
    <section id="crates" data-store-slot="crates" data-store-crates>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={HEADER}>{t("crates.title")}</h3>
          <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={HEADER}>{t("crates.subtitle")}</p>
        </div>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-4">
        {state.crates.map((c) => {
          const band = CRATE_BAND[c.id] ?? RARITY_COLOR.common;
          const teaser = c.items.slice(0, c.special ? 3 : 4);
          return (
            <button key={c.id} type="button" onClick={() => setDetail(c.id)} disabled={!c.available}
              className="group flex flex-col overflow-hidden rounded-[20px] bg-store-card text-left font-poppins text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-default disabled:opacity-50"
              data-crate={c.id}>
              <span className="relative flex h-[168px] items-center justify-center bg-white/[0.03]">
                <span className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: band }} />
                <CrateArt id={c.id} className="h-[136px] transition-transform duration-200 group-hover:-translate-y-1 group-disabled:translate-y-0" />
              </span>
              <span className="flex flex-1 flex-col px-4 pb-4 pt-3">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[16px] uppercase leading-tight" style={HEADER}>{crateName(c)}</span>
                  <span className="shrink-0 text-[11px] font-semibold text-white/50">{t("crates.itemCount", { count: c.items.length + (c.special?.count ?? 0) })}</span>
                </span>
                {teaser.length > 0 && (
                  <span className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden>
                    {c.special && (
                      <span className="relative h-12 overflow-hidden rounded-[8px] bg-white/[0.06]">
                        <SpecialMark className="absolute inset-0 text-[15px]" />
                        <span className="absolute inset-x-0 bottom-0 h-[2px]" style={{ backgroundColor: RARITY_COLOR.legendary }} />
                      </span>
                    )}
                    {teaser.map((item) => (
                      <span key={item.key} className="relative h-12 overflow-hidden rounded-[8px] bg-white/[0.06]">
                        <span className="absolute inset-1"><ItemThumb entry={item} owner={owner} still /></span>
                        <span className="absolute inset-x-0 bottom-0 h-[2px]" style={{ backgroundColor: RARITY_COLOR[item.rarity] }} />
                      </span>
                    ))}
                  </span>
                )}
                <span className={cn("mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] text-[15px] font-bold tabular-nums",
                  c.available ? "bg-brand-yellow text-black" : "bg-white/[0.08] text-white/60")}>
                  {c.available ? <><CoinIcon size={18} />{c.price.toLocaleString()}</> : t("crates.unavailable")}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {picked && (
            <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
              initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }}
              onClick={() => !pending && setDetail(null)}>
              <motion.section role="dialog" aria-modal="true" aria-labelledby="crate-title"
                className="relative flex max-h-[92vh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-[24px] border-[3px] border-store-accent bg-store-card font-poppins text-white sm:rounded-[24px]"
                initial={reduce ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? undefined : { y: 24, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }} onClick={(e) => e.stopPropagation()} data-crate-detail={picked.id}>
                <ModalCloseButton onClose={() => !pending && setDetail(null)} />
                <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-6 sm:px-8 sm:pt-7">
                  <h2 id="crate-title" className="pr-14 text-[22px] font-semibold leading-tight sm:text-[26px]">{crateName(picked)}</h2>
                  <p className="mt-1 text-[13px] font-medium text-white/60">{t("crates.containsOne", { count: picked.items.length + (picked.special?.count ?? 0) })}</p>

                  <div className="mt-5 space-y-4" data-crate-possible>
                    {picked.special && (
                      <div className="flex items-center gap-4 rounded-[14px] bg-white/[0.05] p-3 pr-4" style={{ boxShadow: `inset 0 -3px 0 ${RARITY_COLOR.legendary}` }} data-crate-special>
                        <SpecialMark className="size-16 shrink-0 text-[22px]" />
                        <div className="min-w-0">
                          <div className="text-[15px] font-bold" style={{ color: RARITY_COLOR.legendary }}>{t("crates.special")}</div>
                          <div className="mt-0.5 text-[12px] font-semibold text-white/60">{t("crates.specialHint", { pct: pct(picked.special.chance) })}</div>
                        </div>
                      </div>
                    )}
                    {RARITIES.map((r) => {
                      const tier = picked.items.filter((i) => i.rarity === r);
                      if (picked.odds[r] <= 0 || tier.length === 0) return null;
                      const color = RARITY_COLOR[r];
                      return (
                        <div key={r} data-crate-tier={r}>
                          <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]">
                            <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
                            <span style={{ color }}>{t(`store.rarity.${r}` as MessageKey)}</span>
                            <span className="text-white/45">{pct(picked.odds[r])}%</span>
                          </div>
                          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                            {tier.map((item) => (
                              <li key={item.key} className="relative overflow-hidden rounded-[12px] bg-white/[0.05] pb-2.5" data-crate-item={item.key}>
                                <div className="h-[92px] p-2"><ItemThumb entry={item} owner={owner} still /></div>
                                <div className="line-clamp-1 px-2 text-center text-[11px] font-bold text-white/90">{nameOf(item)}</div>
                                {r === "legendary" && <Star className="absolute left-2 top-2 size-3.5 fill-current" style={{ color }} aria-hidden />}
                                {item.owned && (
                                  <span className="absolute right-1.5 top-1.5 inline-flex h-5 items-center gap-0.5 rounded-full bg-black/55 px-1.5 text-[9px] font-bold uppercase text-white/85">
                                    <Check className="size-3" strokeWidth={3} />{t("crates.owned")}
                                  </span>
                                )}
                                <div className="absolute inset-x-0 bottom-0 h-[3px]" style={{ backgroundColor: color }} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-4 border-t border-white/[0.06] px-6 py-4 sm:px-8">
                  <motion.div ref={artScope} className="w-16 shrink-0"><CrateArt id={picked.id} className="w-full" /></motion.div>
                  <div className="min-w-0 flex-1 text-[12px] font-semibold leading-snug text-white/55">
                    <div>{t("crates.duplicateRule", { coins: picked.duplicateCoins.toLocaleString() })}</div>
                    {picked.duplicateChance > 0 && <div data-crate-dup-chance>{t("crates.duplicateChance", { pct: pct(picked.duplicateChance) })}</div>}
                  </div>
                  <button type="button" onClick={() => void open(picked)}
                    disabled={pending || !picked.available || coins < picked.price}
                    className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-brand-yellow px-6 text-[15px] font-bold uppercase tracking-wide text-black transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    data-crate-open>
                    {coins < picked.price ? t("crates.notEnough")
                      : <>{t("crates.open")}<span className="inline-flex items-center gap-1 tabular-nums"><CoinIcon size={18} />{picked.price.toLocaleString()}</span></>}
                  </button>
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}

      {spin && (
        <CrateReel key={spin.receipt.requestId} crate={spin.crate} title={t("crates.opening", { name: crateName(spin.crate) })} prize={spin.receipt.prize}
          nameOf={nameOf} owner={owner} skipLabel={t("crates.skip")} specialLabel={t("crates.special")} onDone={spinDone} />
      )}
      <UnlockMoment key={`crate-${run}`} queue={reveal} owner={owner} onDone={() => setReveal([])} onSee={() => { setReveal([]); router.push("/profile?tab=collection"); }} />
    </section>
  );
}

