"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import {
  COLLECTION_SLOT_ORDER,
  useCollection,
  type CollectionEntry,
  type CollectionResponse,
  type CollectionScope,
  type CollectionSlot,
} from "./api";
import { AlbumSection, type PlayerAlbum } from "./album";
import { Collapsible, SectionsProvider, useSections } from "./Collapsible";
import { ItemSheet } from "./ItemSheet";
import { ItemThumb, TitleChip } from "./ItemThumb";
import { HonourTile, ItemTile } from "./ItemTile";
import { PlayOneProvider } from "./playOne";
import { closestFirst, useViewerProgress, type Progress } from "./progress";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
const GRID = "grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";
const HONOUR_GRID = "grid grid-cols-2 gap-1.5 lg:grid-cols-3";
const HONOURS: ReadonlySet<CollectionSlot> = new Set(["title", "badge"]);

type Summary = NonNullable<CollectionResponse["summary"]>;

/**
 * The Collection tab (owner 12-02): only what is EARNED, never bought. "12 / 66 collectibles · 54 to earn" on top,
 * then the Panini album and one section per slot, each collapsed to a header with progress and a short preview; open
 * shows the full grid. Earned ones in colour, the rest greyed with a lock, their rule and the viewer's progress, the
 * closest to earning first. All · Owned (All on your own profile, Owned on others'). One item plays at a time.
 */
export function CollectionTab({ ownerId, ownerName, owner, isSelf, summary, headDenied = null, album = null }: {
  ownerId: string;
  ownerName: string;
  owner: AvatarCustomization | null;
  isSelf: boolean;
  /** From the profile's header read (counts per slot). */
  summary: Summary | null | undefined;
  /** The header's read was refused (its visibility): shown as hidden. */
  headDenied?: string | null;
  /** The Panini album (local dev only until stickers are stored), first in the tab. */
  album?: PlayerAlbum | null;
}) {
  const { t, locale } = useLocale();
  const [scope, setScope] = useState<CollectionScope>(isSelf ? "all" : "owned");
  const [open, setOpen] = useState<CollectionEntry | null>(null);
  const progressOf = useViewerProgress();

  if (headDenied) return <Hidden visibility={headDenied} name={ownerName} kind="collection" />;

  const slots = COLLECTION_SLOT_ORDER.filter((s) => {
    const c = summary?.bySlot?.[s];
    if (!summary) return true;
    if (!c || c.total === 0) return false;
    return scope === "all" || c.owned > 0;
  });
  const left = summary ? summary.total - summary.owned : 0;

  return (
    <section data-profile-collection aria-label={t("profileCollection.tabs.collection")}>
      {summary && (
        <div className="mb-4" data-collection-count>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[22px] tabular-nums text-white md:text-[26px]" style={H}>
              {t("profileCollection.collection.collectibles", { owned: summary.owned.toLocaleString(locale), total: summary.total.toLocaleString(locale) })}
            </span>
            {left > 0 && <span className="font-poppins text-[13px] font-semibold text-white/55">{t("profileCollection.collection.toEarn", { n: left.toLocaleString(locale) })}</span>}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
            <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${summary.total > 0 ? (100 * summary.owned) / summary.total : 0}%` }} />
          </div>
        </div>
      )}

      <SectionsProvider>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <ScopeToggle scope={scope} onChange={setScope} />
          <SlotChips slots={slots} summary={summary ?? null} withAlbum={!!album} />
        </div>
        <PlayOneProvider>
          <div className="space-y-4">
            {album && <AlbumSection album={album} />}
            {slots.length === 0 ? (
              <p className="rounded-[12px] bg-white/[0.03] px-4 py-3 font-poppins text-[13px] text-white/50" data-collection-state="empty">
                {isSelf ? t("profileCollection.collection.emptySelf") : t("profileCollection.collection.emptyOther")}
              </p>
            ) : slots.map((s) => (
              <SlotSection key={s} slot={s} scope={scope} ownerId={ownerId} ownerName={ownerName} owner={owner} isSelf={isSelf}
                counts={summary?.bySlot?.[s] ?? null} progressOf={progressOf} onOpen={setOpen} />
            ))}
          </div>
        </PlayOneProvider>
      </SectionsProvider>
      <ItemSheet entry={open} owner={owner} isSelf={isSelf} progress={open ? progressOf(open) : null} onClose={() => setOpen(null)} />
    </section>
  );
}

function ScopeToggle({ scope, onChange }: { scope: CollectionScope; onChange: (s: CollectionScope) => void }) {
  const { t } = useLocale();
  const options = ["all", "owned"] as const;
  return (
    <div className="inline-flex rounded-full bg-white/[0.07] p-0.5" role="radiogroup" aria-label={t("profileCollection.collection.show")} data-collection-scope>
      {options.map((s, i) => (
        <button key={s} type="button" role="radio" aria-checked={scope === s} tabIndex={scope === s ? 0 : -1} onClick={() => onChange(s)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const next = options[(i + 1) % options.length]!;
            onChange(next);
            (e.currentTarget.parentElement?.children[options.indexOf(next)] as HTMLElement | undefined)?.focus();
          }}
          data-collection-scope-option={s}
          className={cn("h-8 rounded-full px-4 font-poppins text-[12px] font-bold transition-colors", scope === s ? "bg-white text-surface-page" : "text-white/70 hover:text-white")}>
          {t(s === "all" ? "profileCollection.collection.scopeAll" : "profileCollection.collection.scopeOwned")}
        </button>
      ))}
    </div>
  );
}

/** One chip per slot that has collectibles: opens that section and scrolls to it. */
function SlotChips({ slots, summary, withAlbum }: { slots: CollectionSlot[]; summary: Summary | null; withAlbum: boolean }) {
  const { t } = useLocale();
  const { toggle } = useSections();
  const go = (id: string) => {
    toggle(id, true);
    requestAnimationFrame(() => document.getElementById(`collection-${id}`)?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  return (
    <div className="-mx-4 flex w-full gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:w-auto md:flex-wrap md:px-0" role="group" aria-label={t("profileCollection.collection.filters")} data-collection-filters>
      {withAlbum && <Chip onClick={() => go("album")} data="slot-album">{t("profileCollection.album.title")}</Chip>}
      {slots.map((s) => (
        <Chip key={s} onClick={() => go(s)} data={`slot-${s}`}>
          {t(`profileCollection.collection.slots.${s}` as MessageKey)}
          <span className="ml-1 tabular-nums opacity-60">{summary?.bySlot?.[s]?.owned ?? 0}/{summary?.bySlot?.[s]?.total ?? 0}</span>
        </Chip>
      ))}
    </div>
  );
}

/** One slot, collapsed by default (header + preview), its items read once it nears the screen (one page: a slot is small). */
function SlotSection({ slot, scope, ownerId, ownerName, owner, isSelf, counts, progressOf, onOpen }: {
  slot: CollectionSlot;
  scope: CollectionScope;
  ownerId: string;
  ownerName: string;
  owner: AvatarCustomization | null;
  isSelf: boolean;
  counts: { owned: number; total: number } | null;
  progressOf: (e: CollectionEntry) => Progress | null;
  onOpen: (entry: CollectionEntry) => void;
}) {
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();
  const [near, setNear] = useState(typeof IntersectionObserver === "undefined");
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (near || !el) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) setNear(true); }, { rootMargin: "400px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [el, near]);
  const query = useCollection(ownerId, scope, "all", slot, near);
  const refused = query.data?.pages.find((p) => !p.visible)?.visibility ?? null;
  useEffect(() => {
    // Refused now (the owner changed who sees it): the header (counts and the tab's hidden state) is read again.
    if (refused) void queryClient.invalidateQueries({ queryKey: ["profile-s3", "head"] });
  }, [refused, queryClient]);
  const items = useMemo(() => closestFirst(query.data?.pages.flatMap((p) => p.items) ?? [], progressOf), [query.data, progressOf]);
  const honours = HONOURS.has(slot);
  const name = t(`profileCollection.collection.slots.${slot}` as MessageKey);
  const toGo = (n: number) => t("profileCollection.collection.toEarn", { n: n.toLocaleString(locale) });

  const preview = !near || query.isLoading ? (
    <div className="h-[44px] w-[220px] animate-pulse rounded-[8px] bg-white/[0.04]" />
  ) : (
    <Preview items={items} owner={owner} honours={honours} />
  );

  return (
    <div ref={setEl}>
      <Collapsible id={slot} title={name} counts={counts} toGoLabel={toGo} completeLabel={t("profileCollection.collection.complete")} preview={preview}>
        {refused ? (
          <Hidden visibility={refused} name={ownerName} kind="collection" />
        ) : query.isError ? (
          <div className="flex items-center gap-3 rounded-[12px] bg-white/[0.04] px-4 py-3" data-collection-state="failed">
            <p className="font-poppins text-[13px] text-white/70">{t("profileCollection.collection.failed")}</p>
            <button type="button" onClick={() => void query.refetch()} className="h-8 rounded-full bg-white/[0.08] px-4 font-poppins text-[11px] font-bold uppercase text-white">
              {t("profileCollection.collection.retry")}
            </button>
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-[12px] bg-white/[0.03] px-4 py-3 font-poppins text-[13px] text-white/50" data-collection-state="empty">
            {isSelf ? t("profileCollection.collection.emptySelf") : t("profileCollection.collection.emptyOther")}
          </p>
        ) : (
          <div className={honours ? HONOUR_GRID : GRID}>
            {items.map((e) => (honours
              ? <HonourTile key={e.key} entry={e} progress={e.owned ? null : progressOf(e)} onOpen={onOpen} />
              : <ItemTile key={e.key} entry={e} owner={owner} progress={e.owned ? null : progressOf(e)} onOpen={onOpen} />))}
          </div>
        )}
      </Collapsible>
    </div>
  );
}

/** Closed section: the first few (earned first) as small still pictures, then "+N". */
function Preview({ items, owner, honours }: { items: CollectionEntry[]; owner: AvatarCustomization | null; honours: boolean }) {
  const shown = items.slice(0, honours ? 3 : 6);
  if (shown.length === 0) return null;
  return (
    <div className="flex min-w-0 items-center gap-1.5 overflow-hidden" aria-hidden>
      {shown.map((e) => (
        <span key={e.key} className={cn("shrink-0", !e.owned && "opacity-40 grayscale")}>
          {honours ? (
            e.kind === "title" && e.title ? (
              <span className="inline-flex max-w-[150px] rounded-full bg-white/[0.05] px-2.5 py-1.5"><TitleChip title={e.title} /></span>
            ) : (
              <span className="block size-[44px]"><ItemThumb entry={e} owner={owner} /></span>
            )
          ) : (
            <span className="block size-[44px] rounded-[8px] bg-white/[0.04] p-0.5"><ItemThumb entry={e} owner={owner} /></span>
          )}
        </span>
      ))}
      {items.length > shown.length && <span className="ml-1 font-poppins text-[11px] font-bold text-white/50">+{items.length - shown.length}</span>}
    </div>
  );
}

function Chip({ onClick, children, data }: { onClick: () => void; children: React.ReactNode; data: string }) {
  return (
    <button type="button" onClick={onClick} data-collection-chip={data}
      className="h-8 shrink-0 whitespace-nowrap rounded-full bg-white/[0.07] px-3.5 font-poppins text-[12px] font-bold text-white/75 transition-colors hover:bg-white/[0.11] hover:text-white">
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
