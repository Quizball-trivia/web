"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { ChevronDown } from "lucide-react";

import { DressingRoomPlayer } from "./DressingRoomPlayer";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { STORE_SECTION_TITLE, isStoreSectionId } from "../search/storeSearch";
import { useStoreSearchQuery } from "../search/StoreSearchProvider";
import css from "./dressingRoom.module.css";
import { STORE_ICON } from "./StoreIcons";

/** Titles of the split slots (Kit and Accessories, one section per slot). */
const SPLIT_TITLE: Record<string, MessageKey> = {
  shorts: "profile.avatarPicker.tabShorts", socks: "profile.avatarPicker.tabSocks", boots: "profile.avatarPicker.tabBoots",
  earwear: "store.earringsTitle", armwear: "store.armbandsTitle", wristwear: "store.wristbandsTitle", facePaint: "store.facePaintTitle",
};

/**
 * The list, in this order (owner 12-05): Cup Draw (and Shmanini packs) while they are on, then four football groups.
 * Coins are not in it (owner 12-21): what is sold for real money is always on top of the page.
 */
const GROUPS: ReadonlyArray<{ id: string; title: MessageKey | null; ids: readonly string[] }> = [
  { id: "draw", title: null, ids: ["crates", "stickers"] },
  { id: "kitBag", title: "store.dressingRoom.kitBag", ids: ["jerseys", "shorts", "socks", "boots"] },
  { id: "look", title: "store.dressingRoom.look", ids: ["hair", "facialHair", "glasses", "headwear", "earwear", "armwear", "wristwear", "facePaint"] },
  { id: "playerCard", title: "store.dressingRoom.playerCard", ids: ["frames", "card-animations"] },
  { id: "matchDay", title: "store.dressingRoom.matchDay", ids: ["balls", "celebrations", "tifos", "stadiums"] },
];

const outsideSearch = new Set(["crates", "stickers"]);
/** The real-money offers on top of the page (StoreOffers): not a section of the list, but links still point at it. */
const OFFERS_ID = "coins";

interface Props {
  /** Every block of the page by id (STORE_ORDER's and the split slots'). */
  sections: Record<string, ReactNode>;
  /** The ids that have something to show. */
  present: ReadonlySet<string>;
  /** Cards per section, where the page knows it up front. */
  counts: Partial<Record<string, number>>;
  /** Search field (no chip row) and the coin-debt line. */
  header: ReactNode;
  customization: AvatarCustomization;
}

/** Old whole-group links land on a slot of the group. */
const ALIAS: Record<string, string> = { kit: "boots", accessories: "earwear" };
const HASH_EVENT = "dressing-room:hash";
const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(HASH_EVENT, onChange);
  };
};
const readHash = () => {
  const id = decodeURIComponent(window.location.hash.slice(1));
  return ALIAS[id] ?? id;
};
function writeHash(id: string) {
  const url = new URL(window.location.href);
  url.hash = id;
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  window.dispatchEvent(new Event(HASH_EVENT));
}

function toTop() {
  window.scrollTo({ top: 0 });
  for (let el = document.querySelector("[data-dressing-room]")?.parentElement; el; el = el.parentElement) if (el.scrollTop > 0) el.scrollTop = 0;
}

/** Up to the player and the picked section, past the offers above them; stays put when they already start in the upper half of the screen. */
function toRoom() {
  const room = document.querySelector<HTMLElement>("[data-dressing-room]");
  if (!room) return;
  const top = room.getBoundingClientRect().top;
  const bar = document.querySelector("[data-store-search-bar]")?.getBoundingClientRect().bottom ?? 0;
  if (top < bar || top > window.innerHeight / 2) room.scrollIntoView?.({ block: "start" });
}

/**
 * The Season 3 Store (owner 12-05, "Dressing room"): search on top, then the bundles (owner 12-21, in the Season Pass
 * ticket's place; the ticket comes back above them with the Season Road), then your player with a list of
 * sections (left on a laptop, chips beside the player on a phone) and the one section you picked. While searching,
 * every section shows and each hides itself without a match (a section picked from the list narrows it).
 */
export function DressingRoom({ sections, present, counts, header, customization }: Props) {
  const { t } = useLocale();
  const search = useStoreSearchQuery();
  const searching = Boolean(search && search.applied !== "");
  const groups = GROUPS.map((g) => ({ ...g, ids: g.ids.filter((id) => present.has(id)) })).filter((g) => g.ids.length > 0);
  const all = groups.flatMap((g) => g.ids);
  // The open section lives in the address (`/store#coins`): the header's coin pill and links from the profile open it,
  // and a reload stays on it.
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const shown = all.includes(hash) ? hash : all.includes("jerseys") ? "jerseys" : all[0];
  const [listOpen, setListOpen] = useState(false);
  // While searching, a section picked from the list narrows the results to it (until the search changes).
  const searchKey = search?.applied ?? "";
  const [pick, setPick] = useState<{ key: string; id: string } | null>(null);
  const scope = searching && pick?.key === searchKey && all.includes(pick.id) ? pick.id : null;
  const clearSearch = search?.clear;
  const choose = (id: string) => {
    if (outsideSearch.has(id)) clearSearch?.();
    else if (searching) setPick(scope === id ? null : { key: searchKey, id });
    writeHash(id);
    setListOpen(false);
    requestAnimationFrame(toRoom);
  };
  const allKey = all.join();

  // Same-page links to a section (`<Link href="/store#coins">` while on the Store): open it here instead of letting
  // the router only change the address.
  useEffect(() => {
    const ids = allKey.split(",");
    const onClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      const raw = decodeURIComponent(url.hash.slice(1));
      const id = ALIAS[raw] ?? raw;
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search) return;
      // The coin pill (`/store#coins`): the offers on top of the page, which a search hides. Clear it, then go up to them.
      if (id === OFFERS_ID) {
        e.preventDefault();
        clearSearch?.();
        toTop();
        return;
      }
      if (!ids.includes(id)) return;
      e.preventDefault();
      if (outsideSearch.has(id)) clearSearch?.();
      else if (searchKey) setPick({ key: searchKey, id });
      writeHash(id);
      requestAnimationFrame(toRoom);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [allKey, searchKey, clearSearch]);
  const shownGroup = groups.find((g) => shown && g.ids.includes(shown));
  const ShownIcon = shown ? STORE_ICON[shown] : undefined;
  const titleOf = (id: string) =>
    id === "crates" ? t("crates.title") : id === "stickers" ? t("stickers.storeTitle") : SPLIT_TITLE[id] ? t(SPLIT_TITLE[id]) : isStoreSectionId(id) ? t(STORE_SECTION_TITLE[id] as MessageKey) : id;

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const room = useRef<HTMLDivElement>(null);
  const selectFromPlayer = (id: string) => {
    const group = groups.find(g => g.ids.includes(id));
    if (!group) return;
    clearSearch?.();
    setPick(null);
    setExpanded(prev => ({ ...prev, [group.id]: true }));
    writeHash(id);
    requestAnimationFrame(() => {
      const root = room.current;
      if (!root) return;
      root.scrollIntoView?.({ block: "start" });
      const row = root.querySelector<HTMLElement>(`[data-dressing-nav="${id}"]`);
      row?.scrollIntoView?.({ block: "nearest" });
    });
  };
  const renderGroups = (blue: boolean) => groups.map(group => {
    const open = !group.title || !!expanded[group.id];
    const selected = searching ? scope : shown;
    const active = selected != null && group.ids.includes(selected);
    return (
      <div key={group.id} className="pt-2">
        {group.title && (
          <button type="button" aria-expanded={open} data-store-group={group.id}
            onClick={() => setExpanded(prev => ({ ...prev, [group.id]: !prev[group.id] }))}
            className={cn("flex min-h-11 w-full items-center justify-between gap-2 rounded-[10px] px-3 text-left font-poppins text-xs font-bold uppercase tracking-[0.1em] hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand-yellow",
              active ? "text-brand-yellow" : blue ? "text-white" : "text-white/75")}>
            {t(group.title)}
            <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
          </button>
        )}
        {open && group.ids.map(id => (
          <Row key={id} id={id} active={id === selected} onClick={() => choose(id)} title={titleOf(id)}
            count={group.title ? counts[id] : undefined} blue={blue} />
        ))}
      </div>
    );
  });

  return (
    <>
      {header}
      {sections.seasonRoad}
      {sections.bundles}
      <div ref={room} className="min-h-[calc(100dvh-150px)] scroll-mt-16 md:grid md:scroll-mt-[76px] md:grid-cols-[280px_1fr] md:gap-8" data-dressing-room data-searching={searching ? "" : undefined}>
        <aside className="md:sticky md:top-[76px] md:self-start">
          <div className="flex flex-row items-center gap-2 rounded-[18px] bg-white/[0.05] p-3 sm:gap-4 sm:p-4 md:max-h-[calc(100dvh-172px)] md:flex-col md:items-stretch">
            <DressingRoomPlayer customization={customization} present={present} titleOf={titleOf} onSelect={selectFromPlayer} />
            <nav aria-label={t("store.dressingRoom.sections")} className="min-h-0 min-w-0 flex-auto overflow-y-auto [scrollbar-width:thin] max-md:hidden">
              {renderGroups(false)}
            </nav>
            {/* Phone: the open section on one big button; the whole list opens in a sheet (no sideways scrolling). */}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 md:hidden">
              {shownGroup?.title && <span className="px-1 font-poppins text-[11px] font-bold uppercase tracking-[0.12em] text-white/45">{t(shownGroup.title)}</span>}
              <button type="button" onClick={() => setListOpen(true)} data-dressing-picker aria-haspopup="dialog"
                className="flex min-h-12 w-full items-center gap-1.5 rounded-[14px] bg-white px-2 py-2 text-start font-poppins text-[14px] sm:gap-2.5 sm:px-3.5 sm:text-[15px] font-bold text-black">
                {ShownIcon && <ShownIcon className="size-5 shrink-0 max-[375px]:hidden" />}
                <span className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere]">{shown ? titleOf(shown) : ""}</span>
                {shown && counts[shown] && shown !== "coins" ? <span className="text-[12px] font-semibold text-black/50">{counts[shown]}</span> : null}
                <ChevronDown className="size-5 shrink-0" />
              </button>
              <button type="button" onClick={() => setListOpen(true)} className="self-start px-1 font-poppins text-[11px] font-semibold text-white/55 underline-offset-2 hover:underline">
                {t("store.dressingRoom.more", { count: all.length })}
              </button>
            </div>
          </div>
        </aside>
        <div className={cn("mt-6 min-w-0 md:mt-0", css.compact, css.row3, searching && "space-y-12")} data-dressing-section={searching ? (scope ?? "search") : shown}>
          {searching ? (scope ? [scope] : all.filter((id) => id !== "crates" && id !== "stickers")).map((id) => <Fragment key={id}>{sections[id]}</Fragment>) : shown && sections[shown]}
        </div>
      </div>
      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent side="bottom" aria-describedby={undefined}
          className="mx-auto max-h-[85dvh] w-full max-w-lg gap-0 rounded-t-2xl border-white/15 bg-brand-blue text-white md:hidden">
          <SheetTitle className="px-5 pb-1 pt-3 font-poppins text-[18px] font-black uppercase tracking-wide text-white">{t("store.dressingRoom.sections")}</SheetTitle>
          <nav className="overflow-y-auto px-3 pb-[max(16px,env(safe-area-inset-bottom))]" data-dressing-sheet>
            {renderGroups(true)}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Row({ id, active, onClick, title, count, blue }: { id: string; active: boolean; onClick: () => void; title: string; count?: number; blue?: boolean }) {
  const Icon = STORE_ICON[id];
  return (
    <button type="button" onClick={onClick} data-dressing-nav={id} aria-current={active ? "true" : undefined}
      className={cn("flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left font-poppins text-[14px] font-semibold",
        active ? (blue ? "bg-white text-brand-blue" : "bg-white text-black") : blue ? "text-white hover:bg-white/[0.12]" : "text-white/80 hover:bg-white/[0.06]")}>
      {Icon && <Icon className="size-5 shrink-0" />}
      <span className="flex-1 truncate">{title}</span>
      {count ? <span className={cn("text-[12px]", active ? (blue ? "text-brand-blue/70" : "text-black/55") : blue ? "text-white/65" : "text-white/45")}>{count}</span> : null}
    </button>
  );
}
