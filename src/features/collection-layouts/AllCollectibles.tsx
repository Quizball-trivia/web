"use client";

import type { MessageKey } from "@/lib/i18n/messages";

import { useLocale } from "@/contexts/LocaleContext";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { AlbumBrowser, usePlayerAlbum } from "@/features/profile/season3/collection/album";
import type { CollectionSlot } from "@/features/profile/season3/collection/api";
import { TickIcon } from "@/features/season-road/art/RoadArt";
import { usePublicProfile } from "@/lib/queries/users.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { FAMILY, FAMILY_ORDER, SLOT_NAME, byClosest, countOwned, nextUp, type Collectible, type Family } from "./model";
import { OwnSwitcher, PreviewProvider } from "./ProfileCollectionPreview";
import { asTabLayout, COLLECTION_LAYOUT_PREVIEW, profileHref } from "./preview";
import { Bar, Lock, Tap, Thing, TierTag, albumCount, newFirst, useHow, useIsNew, useKindWord, useLab } from "./shared";

type View = "type" | "source";
type Filter = "all" | "earned" | "locked";
interface GroupDef { id: string; name: string; line?: string; color?: string; match: (c: Collectible) => boolean }

const TYPE_GROUPS: readonly GroupDef[] = [
  ...(["frame", "jersey", "kit", "ball", "celebration", "card_animation", "style", "stadium", "tifo"] as CollectionSlot[]).map((s) => ({ id: s, name: SLOT_NAME[s], match: (c: Collectible) => c.slot === s })),
  { id: "honours", name: "Medals & titles", match: (c) => c.slot === "badge" || c.slot === "title" },
];
const SOURCE_GROUPS: readonly GroupDef[] = FAMILY_ORDER.map((f: Family) => ({ id: f, name: FAMILY[f].name, color: FAMILY[f].color, match: (c: Collectible) => c.family === f }));

/**
 * /collection (local preview): every earn-only collectible of a profile, the page "See all" opens. By type or by
 * the way to earn it, All / Earned / To earn, a rail of groups (chips on phones), the closest goals on top for the owner.
 * Earned pieces as named cards; the rest as rows with the rule and the progress. Tap: the item sheet. Album: its regions.
 */
export function AllCollectiblesPage() {
  const params = useSearchParams();
  const layout = asTabLayout(params.get("collectionLayout")) ?? "d";
  const user = useAuthStore((s) => s.user);
  const ownerParam = params.get("owner");
  const isSelf = !ownerParam || ownerParam === user?.id;
  const ownerId = isSelf ? user?.id ?? "" : ownerParam!;
  const visited = usePublicProfile(isSelf ? undefined : ownerId);
  const name = isSelf ? user?.nickname ?? "You" : visited.data?.nickname ?? "Player";
  const customization = (isSelf ? user?.avatar_customization : visited.data?.avatarCustomization) as AvatarCustomization | null | undefined;
  const album = usePlayerAlbum(ownerId, isSelf ? user?.country ?? null : visited.data?.country ?? null);
  if (!ownerId) return <div className="mx-auto mt-10 h-40 max-w-[1240px] animate-pulse rounded-[18px] bg-white/[0.04]" />;
  return (
    // One group, the album or only what is still to earn would hide what is new: those views leave it waiting.
    <PreviewProvider layout={layout} owner={{ id: ownerId, name, customization: customization ?? null, album, isSelf }} takeNew={!params.get("group") && params.get("filter") !== "locked"}>
      {(data) => (
        <>
          <Catalogue back={profileHref(layout, isSelf ? null : ownerId)} loading={data.loading} />
          {COLLECTION_LAYOUT_PREVIEW && <OwnSwitcher floating />}
        </>
      )}
    </PreviewProvider>
  );
}

function Catalogue({ back, loading }: { back: string; loading: boolean }) {
  const { t } = useLocale();
  const { data } = useLab();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const items = data.items;
  const groupParam = params.get("group");
  const view: View = params.get("view") === "source" || (groupParam && SOURCE_GROUPS.some((g) => g.id === groupParam)) ? "source" : "type";
  // A visitor continues the showcase they came from: earned first.
  const filterParam = params.get("filter") ?? (data.isSelf ? "all" : "earned");
  const filter: Filter = filterParam === "earned" ? "earned" : filterParam === "locked" ? "locked" : "all";
  const defs = (view === "type" ? TYPE_GROUPS : SOURCE_GROUPS).filter((g) => items.some(g.match)).map((g) => ({
    ...g,
    name: view === "source" || g.id === "honours"
      ? t(`profileCollection.shelf.${g.id}` as MessageKey)
      : t(`profileCollection.collection.slots.${g.id}` as MessageKey),
  }));
  const group = groupParam === "album" || defs.some((g) => g.id === groupParam) ? groupParam : null;
  const set = (next: Record<string, string | null>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) { if (v) q.set(k, v); else q.delete(k); }
    // Opening a group is a step Back undoes; filters and views replace in place.
    const url = `${pathname}?${q.toString()}`;
    if ("group" in next) router.push(url, { scroll: false });
    else router.replace(url, { scroll: false });
    if ("group" in next) requestAnimationFrame(() => document.querySelector("[data-all-collectibles] main")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const owned = countOwned(items);
  const current = defs.find((g) => g.id === group) ?? null;
  const currentCount = current ? { have: countOwned(items.filter(current.match)), total: items.filter(current.match).length } : null;
  const shown = group === null ? defs : defs.filter((g) => g.id === group);
  const closest = data.isSelf && group === null && filter !== "earned" ? nextUp(items, 3).filter((c) => c.ratio > 0) : [];
  const a = data.album ? albumCount(data.album) : null;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-36 pt-4 md:px-8 md:pt-6" data-all-collectibles data-view={view} data-group={group ?? "all"}>
      <Link href={back} className="-ml-2 inline-flex h-9 items-center gap-1 rounded-full pl-1.5 pr-3 font-poppins text-[13px] font-semibold text-white/65 hover:bg-white/[0.05] hover:text-white" data-back-to-profile>
        <ChevronLeft className="size-4" aria-hidden />{data.isSelf ? t("profileCollection.shelf.profile") : data.ownerName} · {t("profileCollection.tabs.collection")}
      </Link>
      <header className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {group === "album" && a ? (
            <>
              <h1 className="font-poppins text-[24px] font-bold uppercase leading-tight [overflow-wrap:anywhere] text-white md:text-[30px]">{t("profileCollection.album.title")}</h1>
              <p className="mt-2 font-poppins text-[13px] text-white/55">{t("profileCollection.album.progress", { owned: a.have, total: a.total })}</p>
            </>
          ) : (
            <>
              <h1 className="font-poppins text-[24px] font-bold uppercase leading-tight [overflow-wrap:anywhere] text-white md:text-[30px]">{current ? current.name : t("profileCollection.shelf.all")}</h1>
              <p className="mt-2 font-poppins text-[13px] text-white/55">
                {t("profileCollection.collection.collectibles", { owned: currentCount?.have ?? owned, total: currentCount?.total ?? items.length })}
              </p>
            </>
          )}
        </div>
        <div className={cn("flex flex-wrap gap-2", group === "album" && "hidden")}>
          <Segmented label={t("profileCollection.collection.filters")} value={view} onChange={(v) => set({ view: v === "type" ? null : v, group: null })} options={[["type", t("profileCollection.shelf.type")], ["source", t("profileCollection.shelf.source")]]} />
          <Segmented label={t("profileCollection.collection.show")} value={filter} onChange={(v) => set({ filter: v === (data.isSelf ? "all" : "earned") ? null : v })} options={[["all", t("profileCollection.collection.scopeAll")], ["earned", t("profileCollection.collection.earned")], ["locked", t("profileCollection.shelf.locked")]]} />
        </div>
      </header>
      {group === "album" && a ? <Bar value={a.have} target={a.total} className="mt-4 h-1.5" />
        : currentCount ? <Bar value={currentCount.have} target={currentCount.total} className="mt-4 h-1.5" />
        : <Bar value={owned} target={items.length} className="mt-4 h-1.5" />}

      <div className="mt-5 xl:grid xl:grid-cols-[230px_minmax(0,1fr)] xl:gap-8">
        <nav className="sticky top-0 z-20 -mx-4 flex gap-1.5 overflow-x-auto bg-surface-page/95 px-4 py-2 backdrop-blur [scrollbar-width:none] xl:top-20 xl:mx-0 xl:flex-col xl:gap-0.5 xl:self-start xl:overflow-visible xl:bg-transparent xl:px-0 xl:py-0 xl:backdrop-blur-none" aria-label={t("profileCollection.collection.filters")}>
          <RailItem active={group === null} onClick={() => set({ group: null })} name={t("profileCollection.collection.scopeAll")} have={owned} total={items.length} />
          {defs.map((g) => {
            const list = items.filter(g.match);
            return <RailItem key={g.id} active={group === g.id} onClick={() => set({ group: g.id })} name={g.name} color={g.color} have={countOwned(list)} total={list.length} />;
          })}
          {a && <RailItem active={group === "album"} onClick={() => set({ group: "album" })} name={t("profileCollection.album.title")} have={a.have} total={a.total} />}
        </nav>

        <main className="mt-5 min-w-0 xl:mt-0">
          {loading ? <div className="h-64 animate-pulse rounded-[16px] bg-white/[0.04]" /> : group === "album" && data.album ? (
            <section data-group-section="album">
              <p className="mb-3 font-poppins text-[12.5px] text-white/55">{t("profileCollection.album.regions")}</p>
              <AlbumBrowser album={data.album} />
            </section>
          ) : (
            <>
              {closest.length > 0 && (
                <section className="mb-8">
                  <h2 className="mb-3 font-poppins text-[12px] font-bold uppercase tracking-[0.14em] text-brand-yellow">{t("profileCollection.shelf.closest")}</h2>
                  <div className="grid gap-2 md:grid-cols-3 md:gap-3">{closest.map((c) => <Spotlight key={c.key} c={c} />)}</div>
                </section>
              )}
              {shown.map((g) => <Group key={g.id} def={g} items={items.filter(g.match)} filter={filter} preview={group === null} onAll={() => set({ group: g.id })} headed={group === null} />)}
              {shown.every((g) => { const l = items.filter(g.match); return filter === "earned" ? !l.some((c) => c.owned) : filter === "locked" ? l.every((c) => c.owned) : l.length === 0; }) && (
                <p className="rounded-[14px] bg-white/[0.04] px-4 py-6 text-center font-poppins text-[13px] text-white/55" data-collection-state="empty">
                  {filter === "earned" ? t("profileCollection.collection.emptyOther") : t("profileCollection.collection.complete")}
                </p>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="inline-flex max-w-full rounded-[18px] bg-white/[0.07] p-0.5" role="radiogroup" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)}
          className={cn("min-h-9 min-w-0 rounded-[18px] px-2 py-1 [overflow-wrap:anywhere] sm:px-3 font-poppins text-[12px] font-bold transition-colors", value === id ? "bg-white text-surface-page" : "text-white/65 hover:text-white")}>
          {text}
        </button>
      ))}
    </div>
  );
}

function RailItem({ active, onClick, name, color, have, total }: { active: boolean; onClick: () => void; name: string; color?: string; have: number; total: number }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex h-11 shrink-0 items-center gap-2 rounded-full px-4 font-poppins text-[12.5px] font-bold transition-colors xl:h-10 xl:w-full xl:rounded-[10px] xl:px-3 xl:text-[13px]",
        active ? "bg-white/[0.12] text-white" : "bg-white/[0.04] text-white/60 hover:text-white xl:bg-transparent")}>
      {color && <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />}
      <span className="whitespace-nowrap xl:flex-1 xl:text-left">{name}</span>
      <span className="tabular-nums text-white/40">{have}/{total}</span>
    </button>
  );
}

function Spotlight({ c }: { c: Collectible }) {
  const how = useHow();
  const p = c.progress!;
  return (
    <Tap c={c} className="flex w-full min-w-0 items-center gap-3 rounded-[14px] bg-white/[0.035] p-3 transition-colors hover:bg-white/[0.06] md:flex-col md:items-stretch md:p-4">
      <span className="relative size-[64px] shrink-0 overflow-hidden rounded-[10px] bg-white/[0.04] md:h-[110px] md:w-full"><span className="absolute inset-[6%]"><Thing c={c} sealSize={40} /></span></span>
      <span className="min-w-0 flex-1">
        <span className="block [overflow-wrap:anywhere] font-poppins text-[14px] font-bold text-white">{c.name}</span>
        <span className="mt-0.5 block [overflow-wrap:anywhere] font-poppins text-[12px] leading-snug text-white/60">{how(c)}</span>
        <span className="mt-2 flex items-center gap-2">
          <Bar value={p.value} target={p.target} className="h-1.5 flex-1" />
          <span className="font-poppins text-[12px] font-bold tabular-nums text-white">{p.value}<span className="text-white/40"> / {p.target}</span></span>
        </span>
      </span>
    </Tap>
  );
}

const PREVIEW_ROWS = 3;

function Group({ def, items, filter, preview, onAll, headed }: { def: GroupDef; items: Collectible[]; filter: Filter; preview: boolean; onAll: () => void; headed: boolean }) {
  const { t } = useLocale();
  const isNew = useIsNew();
  const earned = newFirst(items.filter((c) => c.owned).sort(byClosest), isNew);
  const locked = items.filter((c) => !c.owned).sort(byClosest);
  const rows = preview ? locked.slice(0, PREVIEW_ROWS) : locked;
  const cards = preview ? earned.slice(0, 6) : earned;
  if ((filter === "earned" && earned.length === 0) || (filter === "locked" && locked.length === 0)) return null;
  const hidden = (filter !== "locked" ? earned.length - cards.length : 0) + (filter !== "earned" ? locked.length - rows.length : 0);
  const count = filter === "locked" ? locked.length : filter === "earned" ? earned.length : items.length;
  const more = `${t("profileCollection.shelf.view")} (${count})`;
  return (
    <section className="mb-9" data-group-section={def.id}>
      <header className={cn("mb-3 flex items-center gap-3 border-b border-white/[0.07] pb-2.5", !headed && "hidden")}>
        {def.color && <span className="size-2.5 shrink-0 rounded-full" style={{ background: def.color }} />}
        <h2 className="font-poppins text-[16px] font-bold uppercase text-white md:text-[18px]">{def.name}</h2>
        {def.line && <span className="hidden font-poppins text-[12px] text-white/45 sm:inline">{def.line}</span>}
        <span className="ml-auto font-poppins text-[13px] font-bold tabular-nums text-white">{earned.length}<span className="text-white/40"> / {items.length}</span></span>
      </header>
      {filter !== "locked" && earned.length === 1 && <EarnedRow c={earned[0]!} />}
      {filter !== "locked" && earned.length > 1 && (
        <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {cards.map((c, i) => <EarnedCard key={c.key} c={c} className={preview && i >= 3 ? "max-sm:hidden" : undefined} />)}
        </div>
      )}
      {filter !== "earned" && locked.length > 0 && (
        <div className="divide-y divide-white/[0.05]">{rows.map((c) => <Row key={c.key} c={c} />)}</div>
      )}
      {preview && (hidden > 0 || (filter !== "locked" && earned.length > 3)) && (
        <button type="button" onClick={onAll} className="mt-1.5 inline-flex h-10 items-center gap-1 rounded-full bg-white/[0.06] px-4 font-poppins text-[12.5px] font-bold text-white/80 hover:bg-white/[0.1] hover:text-white" data-show-all={def.id}>
          {more}<span aria-hidden>›</span>
        </button>
      )}
    </section>
  );
}

/** A lone earned piece: one compact row, not a grid row of one card. */
function EarnedRow({ c }: { c: Collectible }) {
  const { t } = useLocale();
  const kind = useKindWord(c);
  return (
    <Tap c={c} className="mb-3 flex w-full min-w-0 items-center gap-3 rounded-[12px] bg-white/[0.035] p-2 pr-4 transition-colors hover:bg-white/[0.06]">
      <span className="relative size-[60px] shrink-0 overflow-hidden rounded-[10px] bg-white/[0.04]"><span className="absolute inset-[6%]"><Thing c={c} sealSize={30} /></span></span>
      <span className="min-w-0 flex-1">
        <span className="block [overflow-wrap:anywhere] font-poppins text-[13.5px] font-bold text-white">{c.name}</span>
        <span className="mt-0.5 flex items-center gap-2">{kind ? <span className="font-poppins text-[10px] font-bold uppercase tracking-[0.08em] text-white/50">{kind}</span> : <TierTag c={c} />}{c.entry.ownedShare && c.entry.ownedShare.owners > 0 && <span className="font-poppins text-[11px] text-white/45">{t("profileCollection.collection.ownCount", { n: c.entry.ownedShare.owners.toLocaleString() })}</span>}</span>
      </span>
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-surface-page"><TickIcon className="size-3" /></span>
    </Tap>
  );
}

function EarnedCard({ c, className }: { c: Collectible; className?: string }) {
  const kind = useKindWord(c);
  return (
    <Tap c={c} className={cn(className, "flex flex-col gap-1.5 rounded-[12px] bg-white/[0.035] p-2 transition-colors hover:bg-white/[0.06]", c.iconic && "ring-1 ring-inset ring-[#E9C85B]/50")}>
      <span className="relative block aspect-square">
        <span className="absolute inset-[6%] overflow-hidden"><Thing c={c} sealSize={36} /></span>
        <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-brand-yellow text-surface-page"><TickIcon className="size-2.5" /></span>
      </span>
      <span className="block [overflow-wrap:anywhere] min-h-[2.4em] font-poppins text-[11.5px] font-bold leading-tight text-white">{c.name}</span>
      <span className="flex items-center gap-1.5">{kind ? <span className="font-poppins text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/45">{kind}</span> : <TierTag c={c} className="text-[9.5px]" />}</span>
    </Tap>
  );
}

function Row({ c }: { c: Collectible }) {
  const how = useHow();
  const p = c.progress;
  const kind = useKindWord(c);
  return (
    <Tap c={c} className="grid w-full min-w-0 grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 transition-colors hover:bg-white/[0.02] md:grid-cols-[56px_minmax(0,1fr)_minmax(0,220px)_84px] md:gap-x-4">
      <span className="relative size-[52px] rounded-[10px] bg-white/[0.04] md:size-[56px]">
        <span className="absolute inset-[6%]"><Thing c={c} sealSize={26} /></span>
        <span className="absolute bottom-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="block [overflow-wrap:anywhere] font-poppins text-[13.5px] font-bold leading-tight text-white/90">{c.name}</span>
          {kind && <span className="shrink-0 rounded-[4px] bg-white/[0.07] px-1.5 py-px font-poppins text-[9.5px] font-bold uppercase tracking-[0.06em] text-white/55">{kind}</span>}
        </span>
        <span className="mt-0.5 block [overflow-wrap:anywhere] font-poppins text-[12px] leading-snug text-white/60">{how(c)}</span>
        <span className="mt-1 flex items-center gap-2 md:hidden">
          <TierTag c={c} className="text-[9.5px]" />
          {p && <Bar value={p.value} target={p.target} className="h-1 max-w-[140px] flex-1" />}
        </span>
      </span>
      <span className="flex items-center gap-2 md:min-w-0">
        {p && <Bar value={p.value} target={p.target} className="hidden h-1.5 flex-1 md:block" />}
        {!p && <span className="hidden flex-1 md:block" />}
        <span className="max-w-[92px] whitespace-nowrap text-right font-poppins text-[12px] font-bold tabular-nums text-white/80 md:w-[64px] md:max-w-none">
          {p ? <>{p.value}<span className="text-white/40"> / {p.target}</span></> : <span className="block truncate text-white/40">{c.entry.path?.source === "event" || c.entry.path?.source === "road" ? c.stepLabel : ""}</span>}
        </span>
      </span>
      <TierTag c={c} className="hidden text-right md:block" />
    </Tap>
  );
}
