"use client";

import { Fragment, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft, Building2, ChevronRight, CircleDot, Coins, Flag, Frame, Glasses, HardHat, PartyPopper, Scissors, Shirt,
  Sparkles, Ticket, UserRound, Watch, Footprints, type LucideProps,
} from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { MessageKey } from "@/lib/i18n/messages";
import { AvatarPreview } from "@/components/AvatarPreview";
import { DrawBowlArt } from "@/features/chests/DrawBowlArt";
import { STORE_SECTION_TITLE, isStoreSectionId } from "../search/storeSearch";
import css from "./storeLayouts.module.css";
import { STORE_ICON } from "./StoreIcons";
import { useStoreSearchQuery } from "../search/StoreSearchProvider";

/**
 * Store layout prototypes (owner 12-05: "too much scrolling, give me 5 options"). Dev only: `?layout=` picks one, a
 * switcher at the bottom flips between them; every other build shows the current page unchanged.
 */
export const STORE_LAYOUTS = [
  { id: "now", name: "Now" },
  { id: "shelves", name: "1 · Shelves" },
  { id: "tabs", name: "2 · Tabs" },
  { id: "aisles", name: "3 · Aisles" },
  { id: "tiles", name: "4 · Tiles" },
  { id: "locker", name: "5 · Dressing room" },
] as const;
export type StoreLayoutId = (typeof STORE_LAYOUTS)[number]["id"];

type Icon = ComponentType<LucideProps>;
const SPLIT_LABEL: Record<string, MessageKey> = {
  shorts: "profile.avatarPicker.tabShorts", socks: "profile.avatarPicker.tabSocks", boots: "profile.avatarPicker.tabBoots",
  earwear: "store.earringsTitle", armwear: "store.armbandsTitle", wristwear: "store.wristbandsTitle", facePaint: "store.facePaintTitle",
};

/**
 * The Dressing room's list (owner 12-05): Season Pass sits above everything, Cup Draw first, then football groups.
 * Kit and Accessories are split into their own slots.
 */
const DRESSING_GROUPS = [
  { id: "draw", name: "", ids: ["crates"] },
  { id: "kitbag", name: "Kit bag", ids: ["jerseys", "shorts", "socks", "boots"] },
  { id: "look", name: "Look", ids: ["hair", "facialHair", "glasses", "headwear", "earwear", "armwear", "wristwear", "facePaint"] },
  { id: "card", name: "Player card", ids: ["frames", "card-animations"] },
  { id: "matchday", name: "Match day", ids: ["balls", "celebrations", "tifos", "stadiums"] },
  { id: "coins", name: "", ids: ["coins"] },
] as const;
const ICON: Record<string, Icon> = {
  seasonRoad: Ticket, jerseys: Shirt, hair: Scissors, glasses: Glasses, facialHair: UserRound, headwear: HardHat,
  accessories: Watch, kit: Footprints, frames: Frame, celebrations: PartyPopper, balls: CircleDot, tifos: Flag,
  stadiums: Building2, "card-animations": Sparkles, coins: Coins,
};

/** The page in four groups. Inside a group, sections keep the store order (STORE_ORDER). */
const GROUPS = [
  { id: "featured", name: "Featured", ids: ["new", "seasonRoad", "crates"] },
  { id: "player", name: "Your player", ids: ["jerseys", "hair", "glasses", "facialHair", "headwear", "accessories", "kit"] },
  { id: "match", name: "Match day", ids: ["frames", "celebrations", "balls", "tifos", "stadiums", "card-animations"] },
  { id: "coins", name: "Coins", ids: ["coins"] },
] as const;

interface Props {
  /** Section ids in page order, only the ones that have something to show. */
  order: readonly string[];
  sections: Record<string, ReactNode>;
  /** Cards per section where the page knows it up front. */
  counts: Partial<Record<string, number>>;
  /** Search bar + coin-debt line: shown by the layouts that still scroll one long page. */
  header: ReactNode;
  customization: AvatarCustomization;
  /** The Dressing room's split sections that have items (shorts, socks, boots, earwear…). */
  split: readonly string[];
  /** The search field and "Can afford" without section chips (the Dressing room has its own list). */
  searchOnly: ReactNode;
}

export function useStoreLayout(): StoreLayoutId {
  const params = useSearchParams();
  if (process.env.NODE_ENV !== "development") return "now";
  const id = params.get("layout");
  return STORE_LAYOUTS.some((l) => l.id === id) ? (id as StoreLayoutId) : "now";
}

export function StoreLayout({ order, sections, counts, header, customization, split, searchOnly }: Props) {
  const layout = useStoreLayout();
  const { t } = useLocale();
  const titleOf = (id: string) =>
    SPLIT_LABEL[id] ? t(SPLIT_LABEL[id]) : id === "featured" ? "Featured" : id === "crates" ? t("crates.title") : id === "seasonRoad" ? "Season Pass" : isStoreSectionId(id) ? t(STORE_SECTION_TITLE[id] as MessageKey) : id;
  const groups = useMemo(
    () => GROUPS.map((g) => ({ ...g, ids: order.filter((id) => (g.ids as readonly string[]).includes(id)) })).filter((g) => g.ids.length > 0),
    [order],
  );
  const view = { order, sections, counts, header, customization, split, searchOnly, groups, titleOf };
  return (
    <div className="space-y-14" data-layout-root={layout}>
      {layout === "now" && <>{header}{order.map((id) => <Fragment key={id}>{sections[id]}</Fragment>)}</>}
      {layout === "shelves" && <Shelves {...view} />}
      {layout === "tabs" && <Tabs {...view} />}
      {layout === "aisles" && <Aisles {...view} />}
      {layout === "tiles" && <Tiles {...view} />}
      {layout === "locker" && <Locker {...view} />}
      {process.env.NODE_ENV === "development" && <LayoutSwitcher current={layout} />}
    </div>
  );
}

type View = Props & { groups: Array<{ id: string; name: string; ids: string[] }>; titleOf: (id: string) => string };

/** 1 · Shelves: the same page, but every section is one sideways row with "See all"; Featured stays open. */
function Shelves({ order, sections, header, counts }: View) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  return (
    <>
      {header}
      {order.map((id) => {
        if (id === "crates") return <div key={id} className={css.shelf} data-layout-shelf={id}>{sections[id]}</div>;
        const shelf = !["seasonRoad", "new", "coins"].includes(id);
        if (!shelf) return <Fragment key={id}>{sections[id]}</Fragment>;
        const isOpen = open.has(id);
        return (
          <div key={id} className={cn("relative", css.shelf, css.compact)} data-open={isOpen ? "" : undefined} data-layout-shelf={id}>
            <button type="button" onClick={() => setOpen((s) => { const n = new Set(s); if (isOpen) n.delete(id); else n.add(id); return n; })}
              className="absolute right-0 top-1 z-10 flex h-9 items-center gap-1 rounded-full border border-white/15 px-4 font-poppins text-[12px] font-semibold uppercase tracking-wide text-white/85 hover:bg-white/10">
              {isOpen ? "Less" : `See all${counts[id] ? ` ${counts[id]}` : ""}`}
              <ChevronRight className={cn("size-4 transition-transform", isOpen && "-rotate-90")} />
            </button>
            {sections[id]}
          </div>
        );
      })}
    </>
  );
}

/** 2 · Tabs: four tabs at the top (Featured · Your player · Match day · Coins); one tab's sections at a time. */
function Tabs({ groups, sections, titleOf }: View) {
  const [tab, setTab] = useState(groups[0]?.id ?? "featured");
  const group = groups.find((g) => g.id === tab) ?? groups[0];
  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 bg-surface-page/95 px-4 py-3 backdrop-blur md:mx-0 md:px-0">
        <div className="grid grid-cols-4 gap-1 rounded-[14px] bg-white/[0.06] p-1" role="tablist">
          {groups.map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={g.id === tab} onClick={() => { setTab(g.id); toTop(); }}
              className={cn("h-11 rounded-[10px] font-poppins text-[12px] font-bold uppercase tracking-wide sm:text-[14px]",
                g.id === tab ? "bg-white text-black" : "text-white/70 hover:text-white")} data-layout-tab={g.id}>
              {g.name}
            </button>
          ))}
        </div>
        {group && group.ids.length > 2 && (
          <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {group.ids.map((id) => (
              <button key={id} type="button" onClick={() => document.getElementById(`layout-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="h-9 shrink-0 rounded-full border border-white/15 px-4 font-poppins text-[13px] font-semibold text-white/85 hover:bg-white/10">
                {titleOf(id)}
              </button>
            ))}
          </div>
        )}
      </div>
      {group?.ids.map((id) => <div key={id} id={`layout-${id}`} className="scroll-mt-36">{sections[id]}</div>)}
    </>
  );
}

function toTop() {
  window.scrollTo({ top: 0 });
  for (let el = document.querySelector("[data-layout-root]")?.parentElement; el; el = el.parentElement) if (el.scrollTop > 0) el.scrollTop = 0;
}

/** The list entries of the one-section-at-a-time layouts: Season Pass and Cup Draw together as "Featured". */
const FEATURED = "featured";
function entriesOf(groups: View["groups"]) {
  return groups.flatMap((g) => (g.id === FEATURED ? [FEATURED] : g.ids));
}
function renderEntry(id: string, view: View) {
  if (id !== FEATURED) return view.sections[id];
  return <div className="space-y-10">{view.groups.find((g) => g.id === FEATURED)?.ids.map((f) => <Fragment key={f}>{view.sections[f]}</Fragment>)}</div>;
}

function NavRow({ id, active, onClick, titleOf, counts }: { id: string; active: boolean; onClick: () => void; titleOf: (id: string) => string; counts: View["counts"] }) {
  const Icon = ICON[id];
  return (
    <button type="button" onClick={onClick} data-layout-nav={id}
      className={cn("flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left font-poppins text-[14px] font-semibold",
        active ? "bg-white text-black" : "text-white/80 hover:bg-white/[0.06]")}>
      {id === "crates" || id === FEATURED ? <DrawBowlArt id="final" className="size-5" /> : Icon ? <Icon className="size-[18px] shrink-0" /> : null}
      <span className="flex-1 truncate">{titleOf(id)}</span>
      {counts[id] ? <span className={cn("text-[12px]", active ? "text-black/55" : "text-white/45")}>{counts[id]}</span> : null}
    </button>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={cn("h-9 shrink-0 rounded-full px-4 font-poppins text-[13px] font-semibold",
        active ? "bg-white text-black" : "border border-white/15 text-white/85 hover:bg-white/10")}>
      {label}
    </button>
  );
}

/** 3 · Aisles: a list of every section on the left (chips on a phone); the right side shows only the one you picked. */
function Aisles(view: View) {
  const { groups, titleOf, counts } = view;
  const all = entriesOf(groups);
  const [pick, setPick] = useState(all[0] ?? FEATURED);
  const choose = (id: string) => { setPick(id); toTop(); };
  return (
    <div className="md:grid md:grid-cols-[230px_1fr] md:gap-8">
      <nav className="hidden md:block">
        <div className="sticky top-4 space-y-5">
          {groups.map((g) => (
            <div key={g.id}>
              {g.id !== FEATURED && <div className="mb-1.5 px-3 font-poppins text-[11px] font-bold uppercase tracking-[0.12em] text-white/45">{g.name}</div>}
              {(g.id === FEATURED ? [FEATURED] : g.ids).map((id) => <NavRow key={id} id={id} active={id === pick} onClick={() => choose(id)} titleOf={titleOf} counts={counts} />)}
            </div>
          ))}
        </div>
      </nav>
      <div className="sticky top-0 z-20 -mx-4 mb-4 flex gap-2 overflow-x-auto bg-surface-page/95 px-4 py-3 backdrop-blur [scrollbar-width:none] md:hidden">
        {all.map((id) => <Chip key={id} label={titleOf(id)} active={id === pick} onClick={() => choose(id)} />)}
      </div>
      <div className={cn("min-w-0", css.row3)}>{renderEntry(pick, view)}</div>
    </div>
  );
}

/** 4 · Tiles: Featured on top, then a tile per section; a tile opens that section on its own page with a back arrow. */
function Tiles({ groups, sections, titleOf, counts }: View) {
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { toTop(); }, [open]);
  if (open) {
    const siblings = groups.find((g) => g.ids.includes(open))?.ids ?? [open];
    return (
      <>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setOpen(null)} className="flex h-10 items-center gap-2 rounded-full border border-white/15 pl-3 pr-4 font-poppins text-[13px] font-semibold text-white hover:bg-white/10" data-layout-back>
            <ArrowLeft className="size-4" /> Store
          </button>
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {siblings.length > 1 && siblings.map((id) => <Chip key={id} label={titleOf(id)} active={id === open} onClick={() => setOpen(id)} />)}
          </div>
        </div>
        {sections[open]}
      </>
    );
  }
  return (
    <>
      {sections.seasonRoad}
      {groups.map((g) => ({ ...g, ids: g.ids.filter((id) => id !== "seasonRoad" && id !== "new") })).filter((g) => g.ids.length > 0).map((g) => (
        <section key={g.id}>
          <h3 className="mb-4 font-poppins text-[22px] font-black uppercase text-white sm:text-[26px]">{g.name}</h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {g.ids.map((id) => {
              const Icon = ICON[id] ?? Sparkles;
              return (
                <button key={id} type="button" onClick={() => setOpen(id)} data-layout-tile={id}
                  className="group flex h-[112px] flex-col justify-between rounded-[16px] bg-white/[0.06] p-4 text-left transition-colors hover:bg-white/[0.1] sm:h-[128px]">
                  {id === "crates"
                    ? <DrawBowlArt id="final" className="h-9 w-12 transition-transform group-hover:-translate-y-0.5" />
                    : <Icon className="size-7 text-white/85 transition-transform group-hover:-translate-y-0.5" />}
                  <span className="flex items-end justify-between gap-2">
                    <span className="font-poppins text-[15px] font-bold uppercase leading-tight text-white sm:text-[16px]">{titleOf(id)}</span>
                    <span className="font-poppins text-[12px] font-semibold text-white/50">{counts[id] ?? ""}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

/**
 * 5 · Dressing room: Season Pass always on top; under it your player with the list (left on a laptop, chips under the
 * player on a phone) and the one section you picked beside it.
 */
function Locker(view: View) {
  const { titleOf, counts, customization, sections, order, split, searchOnly } = view;
  const search = useStoreSearchQuery();
  // Searching (or "Can afford"): every section, each hiding itself unless it has a match, so results come from all.
  const searching = Boolean(search && (search.applied !== "" || search.afford !== null));
  const present = new Set([...order, ...split]);
  const groups = DRESSING_GROUPS.map((g) => ({ ...g, ids: (g.ids as readonly string[]).filter((id) => present.has(id)) })).filter((g) => g.ids.length > 0);
  const all = groups.flatMap((g) => g.ids);
  const [pick, setPick] = useState(all.find((id) => id === "jerseys") ?? all[0] ?? "crates");
  const choose = (id: string) => { setPick(id); toTop(); };
  return (
    <>
      {searchOnly}
      {sections.seasonRoad}
      <div className="md:grid md:grid-cols-[280px_1fr] md:gap-8" data-dressing-room data-searching={searching ? "" : undefined}>
        <aside>
          <div className="sticky top-4 flex flex-row items-center gap-4 rounded-[18px] bg-white/[0.05] p-4 md:max-h-[calc(100dvh-140px)] md:flex-col md:items-stretch md:overflow-y-auto md:[scrollbar-width:thin]">
            <div className="flex shrink-0 justify-center">
              <AvatarPreview customization={customization} width={96} fullBody className="hidden md:block" />
              <AvatarPreview customization={customization} width={84} className="md:hidden" />
            </div>
            <div className="min-w-0 flex-1 max-md:hidden">
              {groups.map((g) => (
                <div key={g.id} className="pt-2">
                  {g.name && <div className="mb-1 px-3 font-poppins text-[11px] font-bold uppercase tracking-[0.12em] text-white/45">{g.name}</div>}
                  {g.ids.map((id) => <DressingRow key={id} id={id} active={!searching && id === pick} onClick={() => choose(id)} title={titleOf(id)} count={id === "crates" || id === "coins" ? undefined : counts[id]} />)}
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] md:hidden">
              {all.map((id) => {
                const Icon = STORE_ICON[id];
                return (
                  <button key={id} type="button" onClick={() => choose(id)} data-layout-nav={id}
                    className={cn("flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-poppins text-[13px] font-semibold",
                      !searching && id === pick ? "bg-white text-black" : "border border-white/15 text-white/85 hover:bg-white/10")}>
                    {Icon && <Icon className="size-4" />}{titleOf(id)}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
        <div className={cn("mt-6 min-w-0 md:mt-0", css.compact, css.row3, searching && "space-y-12")}>
          {searching ? all.filter((id) => id !== "crates").map((id) => <Fragment key={id}>{sections[id]}</Fragment>) : sections[pick]}
        </div>
      </div>
    </>
  );
}

function DressingRow({ id, active, onClick, title, count }: { id: string; active: boolean; onClick: () => void; title: string; count?: number }) {
  const Icon = STORE_ICON[id];
  return (
    <button type="button" onClick={onClick} data-layout-nav={id}
      className={cn("flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left font-poppins text-[14px] font-semibold",
        active ? "bg-white text-black" : "text-white/80 hover:bg-white/[0.06]")}>
      {Icon && <Icon className="size-5 shrink-0" />}
      <span className="flex-1 truncate">{title}</span>
      {count ? <span className={cn("text-[12px]", active ? "text-black/55" : "text-white/45")}>{count}</span> : null}
    </button>
  );
}

function LayoutSwitcher({ current }: { current: StoreLayoutId }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const go = (id: StoreLayoutId) => {
    const next = new URLSearchParams(params.toString());
    if (id === "now") next.delete("layout"); else next.set("layout", id);
    toTop();
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
  };
  return (
    <div className="fixed bottom-[84px] left-1/2 z-[60] md:bottom-4 flex max-w-[calc(100vw-24px)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full border border-white/15 bg-black/85 p-1 backdrop-blur [scrollbar-width:none]" data-layout-switcher>
      {STORE_LAYOUTS.map((l) => (
        <button key={l.id} type="button" onClick={() => go(l.id)} data-layout-option={l.id}
          className={cn("h-9 shrink-0 rounded-full px-3.5 font-poppins text-[12px] font-bold",
            l.id === current ? "bg-brand-yellow text-black" : "text-white/80 hover:bg-white/10")}>
          {l.name}
        </button>
      ))}
    </div>
  );
}
