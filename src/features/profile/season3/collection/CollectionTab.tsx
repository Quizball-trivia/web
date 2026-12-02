"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { COLLECTION_SLOT_ORDER, useCollection, type CollectionEntry, type CollectionFilter, type CollectionResponse, type CollectionSlot } from "./api";
import { ItemSheet } from "./ItemSheet";
import { ItemTile } from "./ItemTile";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
const GRID = "grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";

/**
 * The Collection tab (Steam-inventory style): what the player owns, grouped by slot, earned and rare first. Filters
 * All · Rare+ · Earned only and one chip per slot they own something in; 48 a page with "Show more"; tap → item sheet.
 * Loaded only once the tab is opened.
 */
export function CollectionTab({ ownerId, ownerName, owner, isSelf, summary, headDenied = null }: {
  ownerId: string;
  ownerName: string;
  owner: AvatarCustomization | null;
  isSelf: boolean;
  /** From the header's showcase read (counts per slot), when already there. */
  summary: CollectionResponse["summary"] | undefined;
  /** The header's read was refused (its visibility): shown as hidden whatever pages were loaded. */
  headDenied?: string | null;
}) {
  const { t, locale } = useLocale();
  const [filter, setFilter] = useState<CollectionFilter>("all");
  const [slot, setSlot] = useState<CollectionSlot | null>(null);
  const [open, setOpen] = useState<CollectionEntry | null>(null);
  const query = useCollection(ownerId, filter, slot, true);
  const queryClient = useQueryClient();
  const pageDenied = query.data?.pages.some((p) => !p.visible) ?? false;
  useEffect(() => {
    if (pageDenied) void queryClient.invalidateQueries({ queryKey: ["profile-s3", "showcase"] });
  }, [pageDenied, queryClient]);
  const first = query.data?.pages[0];
  const items = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const counts = first?.summary ?? summary ?? null;
  const groups = useMemo(() => {
    if (slot) return [{ slot, items }];
    return COLLECTION_SLOT_ORDER.map((s) => ({ slot: s, items: items.filter((e) => e.slot === s) })).filter((g) => g.items.length > 0);
  }, [items, slot]);

  if (query.isError) {
    return (
      <div className="rounded-[16px] bg-white/[0.04] px-5 py-8 text-center" data-collection-state="failed">
        <p className="font-poppins text-[14px] text-white/70">{t("profileCollection.collection.failed")}</p>
        <button type="button" onClick={() => void query.refetch()} className="mt-3 h-10 rounded-full bg-white/[0.08] px-5 font-poppins text-[12px] font-bold uppercase text-white hover:bg-white/[0.12]">
          {t("profileCollection.collection.retry")}
        </button>
      </div>
    );
  }
  // Any page refused (the owner changed who sees it, or a friendship ended): nothing already loaded stays on screen.
  const denied = query.data?.pages.find((p) => !p.visible)?.visibility ?? headDenied;
  if (denied) return <Hidden visibility={denied} name={ownerName} kind="collection" />;

  const slotChips = COLLECTION_SLOT_ORDER.filter((s) => (counts?.bySlot?.[s] ?? 0) > 0);
  return (
    <section data-profile-collection aria-label={t("profileCollection.tabs.collection")}>
      {counts && (
        <p className="mb-3 font-poppins text-[13px] font-semibold text-white/60" data-collection-count>
          {t("profileCollection.collection.count", { items: counts.items.toLocaleString(locale), earned: counts.earnedOnly.toLocaleString(locale) })}
          {counts.badges > 0 && <> · {t("profileCollection.collection.badgesCount", { n: counts.badges.toLocaleString(locale) })}</>}
        </p>
      )}
      <div className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={t("profileCollection.collection.filters")} data-collection-filters>
        {(["all", "rare", "earned"] as const).map((f) => (
          <Chip key={f} on={filter === f && slot === null} onClick={() => { setFilter(f); setSlot(null); }} data={`filter-${f}`}>
            {t(f === "all" ? "profileCollection.collection.filterAll" : f === "rare" ? "profileCollection.collection.filterRare" : "profileCollection.collection.filterEarned")}
          </Chip>
        ))}
        <span aria-hidden className="mx-1 my-1.5 w-px shrink-0 bg-white/15" />
        {slotChips.map((s) => (
          <Chip key={s} on={slot === s} onClick={() => { setSlot(slot === s ? null : s); setFilter("all"); }} data={`slot-${s}`}>
            {t(`profileCollection.collection.slots.${s}` as MessageKey)}
            <span className="ml-1 tabular-nums text-current/60">{counts?.bySlot?.[s] ?? 0}</span>
          </Chip>
        ))}
      </div>

      {query.isLoading ? (
        <div className={GRID}>
          {Array.from({ length: 10 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-[14px] bg-white/[0.04]" />)}
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-[16px] bg-white/[0.04] px-5 py-8 text-center font-poppins text-[14px] text-white/60" data-collection-state="empty">
          {filter !== "all" || slot ? t("profileCollection.collection.emptyFilter") : isSelf ? t("profileCollection.collection.emptySelf") : t("profileCollection.collection.emptyOther")}
        </p>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <div key={g.slot} data-collection-group={g.slot}>
              {!slot && (
                <h3 className="mb-2 text-[13px] uppercase text-white/80" style={H}>
                  {t(`profileCollection.collection.slots.${g.slot}` as MessageKey)}
                </h3>
              )}
              <div className={GRID}>
                {g.items.map((e) => <ItemTile key={e.key} entry={e} owner={owner} onOpen={setOpen} />)}
              </div>
            </div>
          ))}
          {query.hasNextPage && (
            <div className="flex justify-center">
              <button type="button" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage} data-collection-more
                className="h-10 rounded-full bg-white/[0.08] px-6 font-poppins text-[12px] font-bold uppercase text-white transition-colors hover:bg-white/[0.12] disabled:opacity-50">
                {t("profileCollection.collection.showMore")}
              </button>
            </div>
          )}
        </div>
      )}
      <ItemSheet entry={open} owner={owner} isSelf={isSelf} onClose={() => setOpen(null)} />
    </section>
  );
}

function Chip({ on, onClick, children, data }: { on: boolean; onClick: () => void; children: React.ReactNode; data: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} data-collection-chip={data}
      className={cn(
        "h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 font-poppins text-[12px] font-bold transition-colors",
        on ? "bg-white text-surface-page" : "bg-white/[0.07] text-white/75 hover:bg-white/[0.11] hover:text-white",
      )}>
      {children}
    </button>
  );
}

/** The owner keeps it to friends or to themself. */
export function Hidden({ visibility, name, kind }: { visibility: string; name: string; kind: "collection" | "stats" }) {
  const { t } = useLocale();
  const friends = visibility === "friends";
  const key: MessageKey = kind === "collection"
    ? (friends ? "profileCollection.collection.friendsOnly" : "profileCollection.collection.private")
    : (friends ? "profileCollection.playStats.friendsOnly" : "profileCollection.playStats.private");
  return (
    <div className="flex flex-col items-center gap-3 rounded-[16px] bg-white/[0.04] px-5 py-10 text-center" data-profile-hidden={kind}>
      <span className="flex size-10 items-center justify-center rounded-full bg-white/[0.07] text-white/60"><Lock className="size-4" aria-hidden /></span>
      <p className="max-w-[320px] font-poppins text-[14px] text-white/70">{t(key, { name })}</p>
    </div>
  );
}
