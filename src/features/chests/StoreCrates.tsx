"use client";

import { ShelfFallback } from "@/features/store/ShelfFallback";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
import { UnlockMoment, type UnlockItem } from "@/features/unlock/UnlockMoment";
import { isAccountMismatch } from "@/lib/auth/expectedUser";
import { CUP_DRAW_ENABLED } from "@/lib/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { toStoreWallet } from "@/lib/queries/storeWallet";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { MomentLayer, unlockShowing, useMomentStore } from "@/stores/moment.store";
import type { AvatarCustomization } from "@/types/game";
import { RARITIES, RARITY_COLOR } from "./chests";
import { CRATE_HISTORY_QUERY_KEY, CrateHistory, useCrateHistory } from "./CrateHistory";
import { CrateOpenError, fetchCrates, type Crate, type CrateItem, type CrateReceipt, type CratesState } from "./crates.api";
import { confirmOpen, inFlightOpens, markRevealed, recoverOpens, revealedOpens, sentCrateOpens, showingOpens, signedInAccount, slotOf } from "./crateIntent";
import { CrateReel } from "./CrateReel";
import { DrawBowlArt } from "./DrawBowlArt";
import { SpecialMark } from "./SpecialTile";

const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
export const CRATES_QUERY_KEY = ["store", "crates"] as const;

const pct = (n: number): string => (n >= 10 || Number.isInteger(n) ? String(Math.round(n * 10) / 10) : n >= 1 ? n.toFixed(1) : String(Number(n.toPrecision(2))));
const coinsText = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });

/**
 * Store crates (owner 12-04, "build them in store with animation"): one random store item each, every possible item and
 * its chance shown before buying, the server draws and charges once, then the reel and the shared unlock moment.
 * The shelf shows only while Season 3 and the server's crates are on (and not where they're blocked). The server owns
 * each confirmed open (one pending request id per member and crate); an open whose reply was lost is asked for again on
 * the next visit and its prize revealed, even where the shelf is off (a never-paid one is then not run), and
 * "Your last opens" stays reachable for members with receipts. Every piece of state belongs to the account it was
 * made for and is dropped when another account signs in.
 */
export function StoreCrates() {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const account = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id ?? null : null));
  const avatar = useAuthStore((s) => (s.user?.avatar_customization ?? null) as AvatarCustomization | null);
  const queryClient = useQueryClient();
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const crates = useQuery({ queryKey: [...CRATES_QUERY_KEY, account], queryFn: () => fetchCrates(account!), enabled: CUP_DRAW_ENABLED && !!account, staleTime: 60_000 });
  const wallet = useStoreWallet({ enabled: CUP_DRAW_ENABLED });
  const coins = wallet.data?.coins ?? 0;

  // Each piece of UI state names its account; another account signed in = it is simply not shown.
  const [detail, setDetail] = useState<{ id: string; account: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [spin, setSpin] = useState<{ crate: Crate; receipt: CrateReceipt; account: string } | null>(null);
  const [reveal, setReveal] = useState<{ items: UnlockItem[]; ids: string[]; account: string } | null>(null);
  const [run, setRun] = useState(0);
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const searching = Boolean(useStoreSearchQuery()?.applied);

  const nameOf = useCallback((item: CrateItem) => entryName(item, copy, locale), [copy, locale]);
  const crateName = useCallback((c: Pick<Crate, "id" | "name">) => {
    const key = `crates.name.${c.id}` as MessageKey;
    const local = t(key);
    return local !== key ? local : c.name[locale] ?? c.name.en ?? c.id;
  }, [t, locale]);
  const crateNameById = (id: string) => crateName({ id, name: crates.data?.crates.find((c) => c.id === id)?.name ?? {} });

  const revealOf = useCallback((receipt: CrateReceipt, name: string): UnlockItem => {
    const item = toCollectible(receipt.prize, null, nameOf(receipt.prize));
    if (!receipt.duplicate) return { item, how: t("crates.fromCrate", { name }) };
    return {
      item,
      kicker: t("crates.duplicate"),
      how: receipt.coinsToDebt > 0
        ? t("crates.duplicateHowDebt" as MessageKey, { back: coinsText(receipt.coinsBack), debt: coinsText(receipt.coinsToDebt) })
        : t("crates.duplicateHow", { back: coinsText(receipt.coinsBack), net: coinsText(receipt.coinsSpent - receipt.coinsBack) }),
    };
  }, [nameOf, t]);

  const refreshAfterOpen = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: CRATES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: CRATE_HISTORY_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void queryClient.invalidateQueries({ queryKey: ["profile-s3"] });
  }, [queryClient]);

  const mounted = useRef(false);
  /** Receipts this copy queued (reel or reveal) whose card has not turned yet: another visit recovers them. */
  const holding = useRef(new Set<string>());
  const hold = useCallback((id: string) => {
    showingOpens.add(id);
    holding.current.add(id);
  }, []);
  const release = useCallback((ids: Iterable<string>) => {
    for (const id of [...ids]) {
      showingOpens.delete(id);
      holding.current.delete(id);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const held = holding.current;
    return () => {
      mounted.current = false;
      for (const id of held) showingOpens.delete(id);
      held.clear();
    };
  }, []);

  // Recovery: on mount (and per account signed in), once the shelf state is known. The server's pending opens run only
  // where the shelf is usable; ids this browser sent are asked for their receipts. A paid one is revealed.
  const recovered = useRef(new Set<string>());
  const shelfKnown = crates.isFetched;
  const shelfUsable = !!crates.data && !crates.data.blocked && crates.data.crates.length > 0;
  useEffect(() => {
    if (!CUP_DRAW_ENABLED || !account || !shelfKnown || recovered.current.has(account)) return;
    recovered.current.add(account);
    void (async () => {
      const items: UnlockItem[] = [];
      const ids: string[] = [];
      for (const { receipt, wallet: next } of await recoverOpens(account, shelfUsable)) {
        if (signedInAccount() !== account || !mounted.current) return;
        if (revealedOpens.has(receipt.requestId) || showingOpens.has(receipt.requestId)) continue;
        queryClient.setQueryData(queryKeys.store.wallet(), toStoreWallet(next));
        const listed = queryClient.getQueryData<CratesState | null>([...CRATES_QUERY_KEY, account])?.crates.find((c) => c.id === receipt.crateId);
        hold(receipt.requestId);
        ids.push(receipt.requestId);
        items.push(revealOf(receipt, crateName({ id: receipt.crateId, name: listed?.name ?? {} })));
      }
      if (items.length > 0 && signedInAccount() === account && mounted.current) {
        setReveal({ items, ids, account });
        setRun((n) => n + 1);
        refreshAfterOpen();
      } else {
        release(ids);
      }
    })();
  }, [account, shelfKnown, shelfUsable, queryClient, revealOf, refreshAfterOpen, crateName, hold, release]);

  const state = crates.data;
  const shelf = !!state && !state.blocked && state.crates.length > 0;
  const history = useCrateHistory(account, CUP_DRAW_ENABLED && !shelf);
  // A reveal (a recovered open, say) that lands while the unlock feed's moment plays waits for it to end.
  const feedPlaying = useMomentStore(unlockShowing);
  const revealing = !!reveal && reveal.account === account && reveal.items.length > 0 && !feedPlaying;
  const spinning = !!spin && spin.account === account;
  if (!CUP_DRAW_ENABLED || !account) return null;
  const showShelf = shelf && !(searching && !spinning && !revealing);
  // Off, blocked or empty shelf: still the way to the member's receipts, when there are any.
  const showHistoryOnly = !shelf && !searching && (history.data?.opens.length ?? 0) > 0;
  const picked = detail && detail.account === account ? state?.crates.find((c) => c.id === detail.id) ?? null : null;
  // An open of this crate sent from here without a seen outcome is always retryable: the server replays it if paid.
  const retryable = (c: Crate) => sentCrateOpens(account).some((i) => i.crateId === c.id);

  const open = async (crate: Crate, owner: string) => {
    if (pending) return;
    if (signedInAccount() !== owner) {
      setDetail(null);
      toast.error(t("crates.sessionChanged" as MessageKey));
      return;
    }
    if (inFlightOpens.has(slotOf(owner, crate.id))) return;
    setPending(true);
    try {
      const { receipt, wallet: next } = await confirmOpen(owner, crate.id, crate.version);
      // A reply that lands after another account signed in touches nothing of theirs.
      if (signedInAccount() !== owner) return;
      queryClient.setQueryData(queryKeys.store.wallet(), toStoreWallet(next));
      // Unmounted meanwhile: the next mount's recovery reveals it.
      if (!mounted.current || revealedOpens.has(receipt.requestId) || showingOpens.has(receipt.requestId)) return;
      hold(receipt.requestId);
      setDetail(null);
      setSpin({ crate, receipt, account: owner });
    } catch (error) {
      const e = error instanceof CrateOpenError ? error : null;
      const code = e?.code ?? "";
      if (e && isAccountMismatch(e.status, e.code)) {
        setDetail(null);
        toast.error(t("crates.sessionChanged" as MessageKey));
        return;
      }
      if (signedInAccount() !== owner) return;
      // No reply: the receipt (if it was paid) and the wallet may have moved.
      if (!e) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
        void queryClient.invalidateQueries({ queryKey: CRATE_HISTORY_QUERY_KEY });
      }
      const country = e?.reason === "country_blocked" || e?.reason === "country_unknown";
      if (code === "price_changed" || code === "item_unavailable" || code === "feature_disabled") void queryClient.invalidateQueries({ queryKey: CRATES_QUERY_KEY });
      toast.error(
        country ? t("crates.countryBlocked" as MessageKey)
          : code === "not_enough_coins" ? t("crates.notEnough")
          : code === "price_changed" ? t("crates.changed")
          : code === "item_unavailable" || code === "feature_disabled" ? t("crates.unavailable")
          : t("crates.failed"),
      );
    } finally {
      setPending(false);
    }
  };

  const spinDone = () => {
    if (!spin) return;
    const { crate, receipt, account: owner } = spin;
    setSpin(null);
    if (owner !== signedInAccount()) {
      release([receipt.requestId]);
      return;
    }
    // The draw's slip already showed the prize: the card opens face up (no second "tap to reveal").
    setReveal({ items: [{ ...revealOf(receipt, crateName(crate)), faceUp: true }], ids: [receipt.requestId], account: owner });
    setRun((n) => n + 1);
    refreshAfterOpen();
  };

  // Closed with cards never turned: those stay recoverable for the next visit.
  const endReveal = () => {
    if (reveal) release(reveal.ids);
    setReveal(null);
  };

  const historyLink = (
    <button type="button" onClick={() => setHistoryFor(account)}
      className="shrink-0 rounded-[8px] px-1 text-[13px] font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      data-crate-history-link>
      {t("crates.history.link" as MessageKey)}
    </button>
  );

  const overlays = (
    <>
      {spinning && spin && (
        <CrateReel key={spin.receipt.requestId} crate={spin.crate} title={t("crates.opening", { name: crateName(spin.crate) })} prize={spin.receipt.prize}
          nameOf={nameOf} owner={avatar} skipLabel={t("crates.skip")} specialLabel={t("crates.special")} onDone={spinDone} />
      )}
      <CrateHistory account={account} open={historyFor === account} onClose={() => setHistoryFor(null)} crateName={crateNameById} nameOf={nameOf} owner={avatar} />
      <UnlockMoment key={`crate-${account}-${run}`} queue={revealing && reveal ? reveal.items : []} owner={avatar}
        onRevealed={(i) => {
          const id = reveal?.ids[i];
          if (id && reveal.account === account) {
            markRevealed(account, id);
            holding.current.delete(id);
          }
        }}
        onDone={endReveal} onSee={() => { endReveal(); router.push("/profile?tab=collection"); }} />
    </>
  );

  if (!showShelf || !state) {
    return (
      <section id="crates" data-store-slot="crates" data-store-crates={showHistoryOnly ? "history-only" : "hidden"}>
        {!searching && !shelf && (
          <ShelfFallback title={t("crates.title")} loading={crates.isLoading}>
            {process.env.NODE_ENV === "development" && state === null && (
              <div className="grid gap-3 sm:grid-cols-3">
                {([["kickoff", 300], ["derby", 750], ["final", 1500]] as const).map(([id, price]) => (
                  <a key={id} href={`/dev/cup-draw?draw=${id}`} className="flex flex-col items-center gap-3 rounded-[20px] bg-store-card p-4 font-bold hover:bg-white/10">
                    <DrawBowlArt id={id} className="h-[124px]" />
                    <span className="uppercase">{crateNameById(id)}</span>
                    <span className="flex items-center gap-2"><CoinIcon size={18} />{price.toLocaleString()}</span>
                    <span className="w-full rounded-[10px] bg-brand-yellow py-2 text-center text-black">Preview draw</span>
                  </a>
                ))}
              </div>
            )}
          </ShelfFallback>
        )}
        {showHistoryOnly && <div className="mb-6 flex justify-end">{historyLink}</div>}
        {overlays}
      </section>
    );
  }

  return (
    <section id="crates" data-store-slot="crates" data-store-crates>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={HEADER}>{t("crates.title")}</h3>
          <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={HEADER}>{t("crates.subtitle")}</p>
        </div>
        {historyLink}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-4">
        {state.crates.map((c) => {
          const teaser = c.items.slice(0, c.special ? 3 : 4);
          return (
            <button key={c.id} type="button" onClick={() => setDetail({ id: c.id, account })} disabled={!c.available}
              className="group flex flex-col overflow-hidden rounded-[20px] bg-store-card text-left font-poppins text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-default disabled:opacity-50"
              data-crate={c.id}>
              <span className="flex h-[150px] shrink-0 items-center justify-center pt-3">
                <DrawBowlArt id={c.id} className="h-[124px]" />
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
                      </span>
                    )}
                    {teaser.map((item) => (
                      <span key={item.key} className="relative h-12 overflow-hidden rounded-[8px] bg-white/[0.06]">
                        <span className="absolute inset-1"><ItemThumb entry={item} owner={avatar} still /></span>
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
        <AnimatePresence key={account}>
          {picked && (
            <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
              initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }}
              onClick={() => !pending && setDetail(null)}>
              <MomentLayer kind="moment" />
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
                      <div className="flex items-center gap-4 rounded-[14px] bg-white/[0.05] p-3 pr-4" data-crate-special>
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
                                <div className="h-[92px] p-2"><ItemThumb entry={item} owner={avatar} still /></div>
                                <div className="line-clamp-1 px-2 text-center text-[11px] font-bold text-white/90">{nameOf(item)}</div>
                                {r === "legendary" && <Star className="absolute left-2 top-2 size-3.5 fill-current" style={{ color }} aria-hidden />}
                                {item.owned && (
                                  <span className="absolute right-1.5 top-1.5 inline-flex h-5 items-center gap-0.5 rounded-full bg-black/55 px-1.5 text-[9px] font-bold uppercase text-white/85">
                                    <Check className="size-3" strokeWidth={3} />{t("crates.owned")}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-4 border-t border-white/[0.06] px-6 py-4 sm:px-8">
                  <div className="min-w-0 flex-1 text-[12px] font-semibold leading-snug text-white/55">
                    <div>{t("crates.duplicateRule", { coins: picked.duplicateCoins.toLocaleString() })}</div>
                    {picked.duplicateChance > 0 && <div data-crate-dup-chance>{t("crates.duplicateChance", { pct: pct(picked.duplicateChance) })}</div>}
                  </div>
                  <button type="button" onClick={() => void open(picked, detail!.account)}
                    disabled={pending || (!retryable(picked) && (!picked.available || coins < picked.price))}
                    className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-brand-yellow px-6 text-[15px] font-bold uppercase tracking-wide text-black transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    data-crate-open>
                    {coins < picked.price && !retryable(picked) ? t("crates.notEnough")
                      : <>{t("crates.open")}<span className="inline-flex items-center gap-1 tabular-nums"><CoinIcon size={18} />{picked.price.toLocaleString()}</span></>}
                  </button>
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}

      {overlays}
    </section>
  );
}

