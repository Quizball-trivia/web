"use client";

import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from "react";

import { MyProfilePanel } from "./MyProfilePanel";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { STORE_SECTION_TITLE, isStoreSectionId } from "../search/storeSearch";
import { useStoreSearchQuery } from "../search/StoreSearchProvider";
import css from "./dressingRoom.module.css";
import { STORE_ALIAS, openStoreSection, readStoreHash, subscribeStoreHash, toStoreRoom, writeStoreHash } from "./storeHash";
import { STORE_ICON } from "./StoreIcons";

/** Titles of the split slots (Kit and Accessories, one section per slot). */
const SPLIT_TITLE: Record<string, MessageKey> = {
  shorts: "profile.avatarPicker.tabShorts", socks: "profile.avatarPicker.tabSocks", boots: "profile.avatarPicker.tabBoots",
  earwear: "store.earringsTitle", armwear: "store.armbandsTitle", wristwear: "store.wristbandsTitle", facePaint: "store.facePaintTitle",
};

/**
 * The Store's tabs, in this order: shirts and kit (the Store opens on them), the star outfits (whole looks, for coins),
 * the rest of what the player wears, the celebrations and what he plays with, and Cup Draw or the Shmanini packs while
 * they are on. The Toxic Cards (and the emotes `under` them) come last, and only to who has them (`unlisted`): everyone
 * else sees them in the pack on top of the page, the only way to buy them. Coins and bundles are not in the tabs (owner
 * 12-21): what is sold for real money is always on top. `icon`: the section whose icon stands for the group; `under`: a
 * section shown below the group's own.
 */
const GROUPS: ReadonlyArray<{ id: string; title: MessageKey; icon: string; ids: readonly string[]; under?: string }> = [
  { id: "kitBag", title: "store.dressingRoom.kitBag", icon: "jerseys", ids: ["jerseys", "shorts", "socks", "boots"] },
  { id: "stars", title: "starPacks.title", icon: "star-outfits", ids: ["star-outfits"] },
  { id: "look", title: "store.dressingRoom.look", icon: "hair", ids: ["hair", "facialHair", "glasses", "headwear", "earwear", "armwear", "wristwear", "facePaint", "frames"] },
  { id: "celebrations", title: "cosmetics.celebrationsTitle", icon: "celebrations", ids: ["celebrations", "tifos", "card-animations"] },
  { id: "matchDay", title: "store.dressingRoom.matchDay", icon: "balls", ids: ["balls", "stadiums"] },
  { id: "crates", title: "crates.title", icon: "crates", ids: ["crates"] },
  { id: "stickers", title: "stickers.storeTitle", icon: "stickers", ids: ["stickers"] },
  { id: "toxic", title: "store.dressingRoom.toxic", icon: "toxic", ids: ["toxic-celebrations"], under: "toxic-emotes" },
];

const outsideSearch = new Set(["crates", "stickers"]);
/** The real-money offers on top of the page (StoreOffers): not a section of the list, but links still point at it. */
const OFFERS_ID = "coins";

interface Props {
  /** Every block of the page by id (STORE_ORDER's and the split slots'). */
  sections: Record<string, ReactNode>;
  /** The ids that have something to show. */
  present: ReadonlySet<string>;
  /** Tabs (group ids) left out of the row unless a link or the search opened them. */
  unlisted?: ReadonlySet<string>;
  /** Cards per section, where the page knows it up front. */
  counts: Partial<Record<string, number>>;
  /** Search field (no chip row) and the coin-debt line. */
  header: ReactNode;
  customization: AvatarCustomization;
}

/** The picked tab of a row that scrolls sideways is never left out of sight. */
function keepInView(row: HTMLElement | null) {
  if (!row) return;
  const show = () => {
    const on = row.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="true"]');
    if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  };
  show();
  const watch = new MutationObserver(show);
  watch.observe(row, { subtree: true, childList: true, attributeFilter: ["aria-pressed", "aria-current"] });
  const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(show);
  size?.observe(row);
  return () => { watch.disconnect(); size?.disconnect(); };
}

function toTop() {
  window.scrollTo({ top: 0 });
  for (let el = document.querySelector("[data-dressing-room]")?.parentElement; el; el = el.parentElement) if (el.scrollTop > 0) el.scrollTop = 0;
}

/**
 * The Season 3 Store: search on top, the bundles and coin packs (owner 12-21), then every category as a tab,
 * the open one's sections as chips under it, and the section picked. On a laptop the player's own
 * profile (`MyProfilePanel`) stands beside them; what they wear is tapped to get to its section. While searching, the tabs step aside and every section with a match shows.
 */
export function DressingRoom({ sections, present, unlisted, counts, header, customization }: Props) {
  const { t } = useLocale();
  const search = useStoreSearchQuery();
  const searching = Boolean(search && search.applied !== "");
  const groups = GROUPS.map((g) => ({ ...g, ids: g.ids.filter((id) => present.has(id)) })).filter((g) => g.ids.length > 0);
  const all = groups.flatMap((g) => g.ids);
  // The open section lives in the address (`/store#balls`): links from the profile open it, and a reload stays on it.
  const hash = useSyncExternalStore(subscribeStoreHash, readStoreHash, () => "");
  const shown = all.includes(hash) ? hash : all[0];
  const group = groups.find((g) => shown !== undefined && g.ids.includes(shown));
  const clearSearch = search?.clear;
  const choose = (id: string) => {
    writeStoreHash(id);
    // A tab is tapped where it stands: the page only moves when its section would start out of sight.
    const section = document.querySelector("[data-dressing-section]")?.getBoundingClientRect();
    const menu = document.querySelector("[data-store-menu]")?.getBoundingClientRect();
    if (section && menu && section.top < menu.bottom) requestAnimationFrame(toStoreRoom);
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
      const id = STORE_ALIAS[raw] ?? raw;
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
      clearSearch?.();
      openStoreSection(id);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [allKey, clearSearch]);
  const titleOf = (id: string) =>
    id === "crates" ? t("crates.title") : id === "stickers" ? t("stickers.storeTitle") : SPLIT_TITLE[id] ? t(SPLIT_TITLE[id]) : isStoreSectionId(id) ? t(STORE_SECTION_TITLE[id] as MessageKey) : id;

  const selectFromPlayer = (id: string) => {
    if (!all.includes(id)) return;
    clearSearch?.();
    openStoreSection(id);
  };

  return (
    <>
      {header}
      {sections.seasonRoad}
      {sections.bundles}
      <div className="min-h-[calc(100dvh-150px)] scroll-mt-16 md:grid md:scroll-mt-[76px] md:grid-cols-[240px_minmax(0,1fr)] md:gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-8" data-dressing-room data-searching={searching ? "" : undefined}>
        <aside className="hidden md:sticky md:top-[76px] md:block md:self-start">
          <MyProfilePanel customization={customization} present={present} titleOf={titleOf} onSelect={selectFromPlayer} />
        </aside>
        <div className="min-w-0">
          {!searching && (
            <nav aria-label={t("store.dressingRoom.sections")} data-store-menu className="sticky top-12 z-20 -mx-4 bg-surface-page px-4 pt-2 md:top-[60px] md:mx-0 md:px-0">
              <div ref={keepInView} className={cn(css.strip, "flex gap-1.5 overflow-x-auto")} data-store-tabs>
                {groups.filter((g) => g === group || !unlisted?.has(g.id)).map((g) => {
                  const Icon = STORE_ICON[g.icon];
                  const active = g === group;
                  return (
                    <button key={g.id} type="button" aria-pressed={active} data-store-group={g.id} onClick={() => choose(g.ids[0]!)}
                      className={cn("flex h-11 shrink-0 grow items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 font-poppins text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white",
                        active ? "bg-white text-black focus-visible:ring-brand-blue" : "bg-raised text-white hover:bg-line")}>
                      {Icon && <Icon className="size-5 shrink-0" />}{t(g.title)}
                    </button>
                  );
                })}
              </div>
              {group && group.ids.length > 1 && (
                <div key={group.id} ref={keepInView} className={cn(css.strip, "flex gap-4 overflow-x-auto border-b border-line md:gap-8")} data-store-chips={group.id}>
                  {group.ids.map((id) => {
                    const active = id === shown;
                    return (
                      <button key={id} type="button" onClick={() => choose(id)} data-dressing-nav={id} aria-current={active ? "true" : undefined}
                        className={cn("flex h-12 shrink-0 items-center gap-2 whitespace-nowrap border-b-4 pt-1 font-poppins text-base font-bold transition-colors md:h-14 md:text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white",
                          active ? "border-white text-white" : "border-transparent text-white hover:border-line")}>
                        {titleOf(id)}{counts[id] ? <span className="text-sm font-semibold tabular-nums text-white/70 md:text-base">{counts[id]}</span> : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </nav>
          )}
          <div className={cn("min-w-0", !searching && "mt-4", css.compact, css.row3, !searching && group && group.ids.length > 1 && css.named, searching && "space-y-12")} data-dressing-section={searching ? "search" : shown}>
            {searching ? groups.flatMap((g) => (g.under && present.has(g.under) ? [...g.ids, g.under] : g.ids)).filter((id) => !outsideSearch.has(id)).map((id) => <Fragment key={id}>{sections[id]}</Fragment>) : shown && <>{sections[shown]}{group?.under && present.has(group.under) && <div className="mt-10">{sections[group.under]}</div>}</>}
          </div>
        </div>
      </div>
    </>
  );
}
