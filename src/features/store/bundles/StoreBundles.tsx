"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { H, LineIcon, RarityChip, useLineText } from "@/features/store/coins/ChestContents";
import { useStoreSearchQuery } from "@/features/store/search/StoreSearchProvider";
import { isAccountMismatch } from "@/lib/auth/expectedUser";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { createRealtimeCommandId } from "@/lib/realtime/command-id";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { BundleError, fetchBundles, purchaseBundle, type CoinBundle } from "./bundles.api";
import { bundleName, bundleParts, bundleState, quoteFor, type BundleItem, type BundleParts } from "./model";
import { refusalResolves, unresolvedBundles, useUnresolvedBundles, type BundleEntry, type UnresolvedBundle } from "./unresolved";
import { MomentLayer } from "@/stores/moment.store";

export const BUNDLES_QUERY_KEY = ["store", "bundles"] as const;

const CARD_BG = "#0B1619";
const k = (key: string) => key as MessageKey;
const coins = (n: number, locale: string) => n.toLocaleString(locale);

const signedInAccount = (): string | null => {
  const st = useAuthStore.getState();
  return st.status === "authenticated" ? st.user?.id ?? null : null;
};

/**
 * One confirmation: the account that opened it, its request id (made when the sheet opens, or the unresolved request's
 * when it resumes one), the pick, and the bundle as it was then (the sheet stays drawn if the bundle leaves the list).
 */
interface Sheet {
  slug: string;
  owner: string;
  requestId: string;
  choice: string | null;
  snapshot: Entry;
}

type Entry = BundleEntry;

/**
 * Season 3 coin bundles (plan W2): a compact card per bundle with the price for this member (only what they don't own
 * is charged), and the confirm + pick sheet. Everything belongs to the account it was opened for: the list is cached
 * per account, the sheet closes when another account signs in, and a reply that lands after that changes nothing on
 * screen. A purchase sent without an authoritative answer stays unresolved (unresolved.ts) with its own card and Retry.
 */
export function StoreBundles() {
  const { t, locale } = useLocale();
  const account = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  const queryClient = useQueryClient();
  const bundles = useQuery({
    queryKey: [...BUNDLES_QUERY_KEY, account],
    queryFn: () => fetchBundles(account!),
    enabled: SEASON_3_ENABLED && !!account,
    staleTime: 30_000,
    retry: false,
  });
  const wallet = useStoreWallet({ enabled: SEASON_3_ENABLED });
  const searching = Boolean(useStoreSearchQuery()?.applied);
  const pending = useUnresolvedBundles(account);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = useMemo(
    () => (bundles.data?.bundles ?? []).flatMap((bundle): Entry[] => {
      const parts = bundleParts(bundle);
      return parts ? [{ bundle, parts }] : [];
    }),
    [bundles.data],
  );
  // Unresolved requests whose bundle is no longer listed keep a card of their own (drawn from the snapshot).
  const unlisted = useMemo(() => pending.filter((u) => !shown.some((e) => e.bundle.slug === u.slug)), [pending, shown]);

  useEffect(() => {
    if (sheet && sheet.owner !== account) setSheet(null);
  }, [sheet, account]);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: BUNDLES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === "zone-match" || q.queryKey[0] === "profile-items" || q.queryKey[0] === "profile-s3" });
  }, [queryClient]);

  if (!SEASON_3_ENABLED || !account || (shown.length === 0 && pending.length === 0 && !sheet)) return null;
  const pendingFor = (slug: string) => pending.find((u) => u.slug === slug) ?? null;
  const openSheetFor = sheet && sheet.owner === account ? sheet : null;
  const locked = openSheetFor ? pendingFor(openSheetFor.slug) : null;
  // While unresolved, the sheet shows what was sent (its lines as they were), never today's ownership or price.
  const open = !openSheetFor ? null
    : locked ? locked.snapshot
      : shown.find((entry) => entry.bundle.slug === openSheetFor.slug) ?? openSheetFor.snapshot;

  const openSheet = (entry: Entry) => {
    const resume = pendingFor(entry.bundle.slug);
    if (!resume && bundleState(entry.bundle) !== "buyable") return;
    setSheet({ slug: entry.bundle.slug, owner: account, requestId: resume?.requestId ?? createRealtimeCommandId(), choice: resume?.choice ?? null, snapshot: resume?.snapshot ?? entry });
  };

  const confirm = async () => {
    if (!openSheetFor || !open || busy) return;
    const owner = openSheetFor.owner;
    if (signedInAccount() !== owner) {
      setSheet(null);
      return;
    }
    let request = locked;
    if (!request) {
      const price = quoteFor(open.bundle, openSheetFor.choice)?.price;
      if (!price) return;
      request = { owner, slug: openSheetFor.slug, requestId: openSheetFor.requestId, choice: openSheetFor.choice, maxPrice: price, snapshot: open };
      unresolvedBundles.put(request);
    }
    const sent = request;
    const name = bundleName(sent.snapshot.bundle, locale);
    const closeSheet = () => setSheet((s) => (s?.owner === owner && s.slug === sent.slug ? null : s));
    setBusy(true);
    try {
      const { wallet: next } = await purchaseBundle(sent.slug, { requestId: sent.requestId, maxPrice: sent.maxPrice, choice: sent.choice }, owner);
      unresolvedBundles.resolve(owner, sent.slug, sent.requestId);
      // A reply that lands after another account signed in changes nothing on their screen.
      if (signedInAccount() !== owner) return;
      closeSheet();
      queryClient.setQueryData(queryKeys.store.wallet(), next);
      refresh();
      toast.success(t(k("store.bundles.bought"), { name }));
    } catch (error) {
      const e = error instanceof BundleError ? error : null;
      // Only the server's answer for this request resolves it; no reply, 401, 5xx or account_mismatch leave it to Retry.
      const resolved = e !== null && refusalResolves(e.code, e.details);
      if (resolved) unresolvedBundles.resolve(owner, sent.slug, sent.requestId);
      if (signedInAccount() !== owner) return;
      if (e && isAccountMismatch(e.status, e.code)) {
        setSheet(null);
        toast.error(t(k("store.bundles.sessionChanged")));
        return;
      }
      if (!resolved) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
        refresh();
        toast.error(t(e?.status === 401 ? "store.rm.signInToBuy" : k("store.bundles.noReply")));
        return;
      }
      if (e.code === "price_changed") {
        void queryClient.invalidateQueries({ queryKey: BUNDLES_QUERY_KEY });
        toast.error(t(k("store.bundles.priceChanged")));
        return;
      }
      if (e.code === "not_enough_coins") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
        toast.error(t(k("store.bundles.notEnough")));
        return;
      }
      closeSheet();
      refresh();
      if (e.code === "request_id_reused" || e.code === "already_owned") toast.message(t(k("store.bundles.allYours")));
      else if (e.code === "already_claimed") toast.error(t("store.rm.claimedError"));
      else if (e.code === "CONFLICT") toast.error(t("store.rm.checkoutOpen"));
      else if (e.code === "item_unavailable" || e.code === "earn_only" || e.code === "NOT_FOUND") toast.error(t("store.rm.unavailable"));
      else toast.error(t(k("store.bundles.failed")));
    } finally {
      setBusy(false);
    }
  };

  const balance = wallet.data?.coins ?? null;
  return (
    <>
      {!searching && (shown.length > 0 || unlisted.length > 0) && (
        <section id="bundles" className="scroll-mt-44 space-y-4 md:scroll-mt-28" data-store-bundles>
          <div>
            <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={H}>{t(k("store.bundles.title"))}</h3>
            <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={H}>{t(k("store.bundles.subtitle"))}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {unlisted.map((u) => (
              <BundleCard key={u.slug} bundle={u.snapshot.bundle} parts={u.snapshot.parts} unresolved unlisted onOpen={() => openSheet(u.snapshot)} />
            ))}
            {shown.map((entry) => {
              const sent = pendingFor(entry.bundle.slug);
              const drawn = sent?.snapshot ?? entry;
              return <BundleCard key={entry.bundle.slug} bundle={drawn.bundle} parts={drawn.parts} unresolved={sent !== null} onOpen={() => openSheet(entry)} />;
            })}
          </div>
        </section>
      )}
      <BundleSheet
        entry={open}
        sheet={openSheetFor}
        unresolved={locked}
        balance={balance}
        busy={busy}
        onPick={(slug) => !locked && setSheet((s) => (s ? { ...s, choice: slug } : s))}
        onClose={() => !busy && setSheet(null)}
        onConfirm={() => void confirm()}
      />
    </>
  );
}

function PriceTag({ price, list, size = 16 }: { price: number; list: number; size?: number }) {
  const { locale } = useLocale();
  return (
    <span className="flex items-center gap-1.5 tabular-nums" data-bundle-price={price}>
      <CoinIcon size={size} />
      <span>{coins(price, locale)}</span>
      {price < list && <span className="text-[0.75em] text-black/50 line-through" data-bundle-list-price>{coins(list, locale)}</span>}
    </span>
  );
}

function BundleCard({ bundle, parts, unresolved, unlisted = false, onOpen }: { bundle: CoinBundle; parts: BundleParts; unresolved: boolean; unlisted?: boolean; onOpen: () => void }) {
  const { t, locale } = useLocale();
  const state = unresolved ? "unresolved" : bundleState(bundle);
  const icons: BundleItem[] = [...parts.fixed, ...parts.options.slice(0, 1)];
  const label = state === "unresolved" ? t(k("store.bundles.retry"))
    : state === "claimed" ? t("store.rm.claimed")
    : state === "owned" ? t(k("store.bundles.owned"))
      : state === "checkoutOpen" ? t(k("store.bundles.paymentOpen"))
        : null;
  return (
    <div className="flex h-full flex-col rounded-[16px] border-2 border-white/10 p-3 sm:rounded-[20px] sm:p-4" style={{ backgroundColor: CARD_BG }} data-bundle={bundle.slug} data-bundle-state={state} data-bundle-unlisted={unlisted || undefined}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 text-[17px] uppercase text-white sm:text-[19px]" style={H}>{bundleName(bundle, locale)}</div>
        {bundle.limit && (
          <span className="shrink-0 rounded-full border border-white/25 px-2 py-0.5 text-[10px] uppercase text-white/75" style={H}>
            {t(bundle.limit === "season" ? "store.rm.onceSeasonTag" : "store.rm.onceTag")}
          </span>
        )}
      </div>
      <div className={cn("mt-3 flex flex-1 items-center gap-2", state !== "buyable" && state !== "unresolved" && "opacity-50")}>
        {icons.map((item) => (
          <span key={item.slug} className={cn("relative", item.owned && "opacity-40")}><LineIcon line={item} size={44} /></span>
        ))}
        {parts.options.length > 0 && (
          <span className="text-[11px] uppercase text-white/60" style={H} data-bundle-pick-preview>{t(k("store.bundles.pickCount"), { count: parts.options.length })}</span>
        )}
      </div>
      <button type="button" onClick={onOpen} disabled={state !== "buyable" && state !== "unresolved"}
        className="mt-3 flex h-10 w-full items-center justify-center rounded-[14px] bg-brand-yellow text-[15px] uppercase text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/60 sm:h-11"
        style={H} data-bundle-buy>
        {label ?? <PriceTag price={bundle.quote.price!} list={bundle.listPrice} />}
      </button>
    </div>
  );
}

function ItemRow({ item, price }: { item: BundleItem; price?: number | null }) {
  const { t, locale } = useLocale();
  const text = useLineText();
  const { name, kind } = text(item);
  return (
    <li className="flex items-center gap-2.5 rounded-[12px] bg-white/[0.04] px-2 py-1.5" data-bundle-line={item.slug} data-owned={item.owned || undefined}>
      <LineIcon line={item} size={36} />
      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-[13px] text-white sm:text-[14px]", item.owned && "text-white/50 line-through")} style={H}>{name}</div>
        <div className="mt-0.5 truncate text-[10px] uppercase tracking-[0.04em] text-white/50 sm:text-[11px]" style={H}>
          {item.owned ? <span className="text-brand-yellow">{t(k("store.bundles.alreadyYours"))}</span> : kind}
        </div>
      </div>
      {price != null && <span className="flex items-center gap-1 text-[12px] tabular-nums text-white" style={H}><CoinIcon size={14} />{coins(price, locale)}</span>}
      <RarityChip rarity={item.rarity} />
    </li>
  );
}

/**
 * The confirm sheet: the pick (each option with its price for this member), what is granted, the price, Buy. With a
 * request unresolved it shows that request (its pick and approved price) and Retry, never blocked by today's numbers.
 */
export function BundleSheet({ entry, sheet, unresolved, balance, busy, onPick, onClose, onConfirm }: {
  entry: Entry | null;
  sheet: Pick<Sheet, "choice"> | null;
  unresolved: UnresolvedBundle | null;
  balance: number | null;
  busy: boolean;
  onPick: (slug: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t, locale } = useLocale();
  if (typeof document === "undefined") return null;
  const bundle = entry?.bundle ?? null;
  const parts = entry?.parts ?? null;
  const choice = unresolved ? unresolved.choice : sheet?.choice ?? null;
  const quote = bundle ? quoteFor(bundle, choice) : null;
  const needsPick = (parts?.options.length ?? 0) > 0;
  const picked = parts?.options.find((o) => o.slug === choice) ?? null;
  const price = unresolved ? unresolved.maxPrice : quote?.price ?? null;
  const short = !unresolved && price !== null && balance !== null && balance < price;
  const optionPrice = (slug: string) => bundle?.choices?.find((c) => c.choice === slug)?.price ?? null;
  return createPortal(
    <AnimatePresence>
      {bundle && parts && sheet && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4" onClick={onClose}>
          <MomentLayer kind="moment" />
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-t-[24px] border-2 border-b-0 border-white/10 bg-store-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[24px] sm:border-b-2 sm:p-6"
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-bundle-sheet={bundle.slug}>
            <ModalCloseButton onClose={onClose} />
            <div className="pr-10 text-[22px] uppercase text-white" style={H}>{bundleName(bundle, locale)}</div>
            {bundle.limit && (
              <span className="mt-2 inline-block rounded-full border border-white/25 px-2 py-0.5 text-[10px] uppercase text-white/75" style={H}>
                {t(bundle.limit === "season" ? "store.rm.onceSeasonTag" : "store.rm.onceTag")}
              </span>
            )}

            {needsPick && (
              <div className="mt-5" data-bundle-pick>
                <div className="text-[11px] uppercase tracking-[0.08em] text-white/55" style={H}>{t(k("store.bundles.pick"), { count: parts.options.length })}</div>
                <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup">
                  {parts.options.map((option) => {
                    const on = option.slug === choice;
                    const each = optionPrice(option.slug);
                    return (
                      <button key={option.slug} type="button" role="radio" aria-checked={on} disabled={Boolean(unresolved) && !on} onClick={() => onPick(option.slug)}
                        className={cn("flex flex-col items-center gap-1.5 rounded-[14px] border-2 px-1.5 pb-2 pt-2.5 transition-colors disabled:opacity-40",
                          on ? "border-brand-yellow bg-brand-yellow/10" : "border-white/10 bg-white/[0.04] hover:border-white/30")}
                        data-bundle-option={option.slug}>
                        <LineIcon line={option} size={52} />
                        <OptionName item={option} />
                        {option.owned
                          ? <span className="text-[10px] uppercase text-brand-yellow" style={H}>{t(k("store.bundles.alreadyYours"))}</span>
                          : <RarityChip rarity={option.rarity} />}
                        {each !== null && <span className="flex items-center gap-1 text-[11px] tabular-nums text-white/80" style={H} data-bundle-option-price={each}><CoinIcon size={12} />{coins(each, locale)}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 text-[11px] uppercase tracking-[0.08em] text-white/55" style={H}>{t("store.rm.youGet")}</div>
            <ul className="mt-2 flex flex-col gap-1.5">
              {parts.fixed.map((item) => <ItemRow key={item.slug} item={item} />)}
              {picked && <ItemRow key={picked.slug} item={picked} />}
            </ul>

            {price !== null && (
              <div className="mt-3 rounded-[12px] border border-white/10 px-3 py-2.5" data-bundle-total>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] uppercase tracking-[0.04em] text-white/60" style={H}>{t(k("store.bundles.youPay"))}</span>
                  <span className="flex items-center gap-1.5 text-[18px] tabular-nums text-white" style={H}><CoinIcon size={18} />{coins(price, locale)}</span>
                </div>
                {price < bundle.listPrice && (
                  <div className="mt-1 text-[11px] text-white/55" data-bundle-discount>{t(k("store.bundles.partOwned"), { list: coins(bundle.listPrice, locale) })}</div>
                )}
              </div>
            )}

            {unresolved && (
              <p className="mt-4 text-[12px] leading-snug text-white/70" data-bundle-retry-note>{t(k("store.bundles.retryNote"))}</p>
            )}

            <button type="button" onClick={onConfirm} disabled={busy || price === null || short}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-brand-yellow text-[15px] uppercase text-black transition-opacity disabled:opacity-50"
              style={H} data-bundle-confirm data-unresolved={unresolved ? "true" : undefined}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {unresolved ? t(k("store.bundles.retry"))
                : short ? t(k("store.bundles.notEnough")) : needsPick && !picked ? t(k("store.bundles.pickFirst")) : t(k("store.bundles.buy"))}
              {!short && price !== null && <><span aria-hidden>·</span><CoinIcon size={16} />{coins(price, locale)}</>}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function OptionName({ item }: { item: BundleItem }) {
  const text = useLineText();
  return <span className="line-clamp-2 min-h-[2em] text-center text-[11px] leading-tight text-white" style={H}>{text(item).name}</span>;
}
