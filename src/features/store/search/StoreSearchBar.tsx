"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { CoinIcon } from "../components/CoinIcon";
import { STORE_SECTION_IDS, STORE_SECTION_TITLE, isStoreSectionId, type StoreSectionId } from "./storeSearch";

/** The element that scrolls the store: the app shell's column on wide screens, the page itself on phones. */
export function scrollParentOf(el: HTMLElement): HTMLElement {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    // The scroll box (the desktop shell's column) is sized to the window; a box taller than the window grows with the
    // page (a phone's shell column, which while the page loads can briefly overflow), and the page is what scrolls.
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1 && node.clientHeight <= window.innerHeight + 1) return node;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

const isPage = (scroller: HTMLElement) => scroller === document.scrollingElement || scroller === document.documentElement;

/** The visible top edge of the scroller in viewport px (below the desktop header). */
const viewTop = (scroller: HTMLElement) => (isPage(scroller) ? 0 : Math.max(0, scroller.getBoundingClientRect().top));

/** Browsers that say when a smooth scroll has finished (others: a quiet spell after the last scroll event). */
const hasScrollEnd = () => typeof window !== "undefined" && "onscrollend" in window;

const reducedMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The store sections in the page right now (rendered and not hidden), in page order. */
export function useStoreSections(root: HTMLElement | null, version: unknown): StoreSectionId[] {
  const [sections, setSections] = useState<StoreSectionId[]>([]);
  const read = useCallback(() => {
    if (!root) return;
    const found = STORE_SECTION_IDS.flatMap((id) => {
      const el = root.querySelector<HTMLElement>(`[id="${id}"]`);
      return el && !el.closest("[hidden]") ? [{ id, el }] : [];
    });
    found.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const next = found.map((f) => f.id);
    setSections((prev) => (prev.length === next.length && prev.every((id, i) => id === next[i]) ? prev : next));
  }, [root]);
  // Read synchronously after each search change, before paint, so "nothing found" never flashes between renders.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the sections are DOM layout, readable only after commit.
  useLayoutEffect(read, [read, version]);
  useEffect(() => {
    if (!root || typeof MutationObserver === "undefined") return;
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    });
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "id"] });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [root, read]);
  return sections;
}

interface Stuck {
  top: number;
  left: number;
  width: number;
}

/** The deep-linked section: `#card-animations` or `?cat=card-animations`. */
function linkedSection(): StoreSectionId | null {
  // Section ids are plain ASCII: compare the raw fragment (decoding a stray "%" would throw).
  const hash = window.location.hash.slice(1);
  if (isStoreSectionId(hash)) return hash;
  const cat = new URLSearchParams(window.location.search).get("cat");
  return isStoreSectionId(cat) ? cat : null;
}

function replaceHash(id: StoreSectionId | null) {
  const url = new URL(window.location.href);
  url.hash = id ?? "";
  url.searchParams.delete("cat");
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

/** The element can scroll vertically (an `overflow-x` row scrolling sideways doesn't count). */
const scrollsVertically = (el: HTMLElement) => {
  const { overflowY } = getComputedStyle(el);
  return (overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1;
};

export const SEARCH_DEBOUNCE_MS = 120;

export interface StoreSearchBarProps {
  root: HTMLElement | null;
  sections: readonly StoreSectionId[];
  /** The search applied to the page; empty when not searching. */
  applied: string;
  /** Called with the typed search, debounced (clearing goes through at once). */
  onApply: (query: string) => void;
  /** "Can afford" switch (signed in only): only what the coins can buy right now stays. */
  affordToggle?: { on: boolean; set: (on: boolean) => void } | null;
  /** The last search set from outside the bar (`?q=` changed); a new `seq` puts its query in the field. */
  external?: { query: string; seq: number };
  /** The section chips beside the field; off where the page has its own section list (the Dressing room). */
  chips?: boolean;
}

export interface StoreSearchBarHandle {
  clear: () => void;
}

/**
 * The store's top bar: a chip per section (tap scrolls there; the chip of the section you're in lights up as you
 * scroll) and a search field, which filters every section. It sticks under the header. The app shell's scroll boxes
 * defeat `position: sticky` (on phones an `overflow-y-auto` column that doesn't itself scroll), so it pins itself
 * with `position: fixed` once its slot scrolls past the top.
 */
export const StoreSearchBar = forwardRef<StoreSearchBarHandle, StoreSearchBarProps>(function StoreSearchBar({ root, sections, applied, onApply, affordToggle, external, chips: showChips = true }, ref) {
  const { t } = useLocale();
  // What is typed lives here, so the store re-renders only when a search applies.
  const [value, setValue] = useState(applied);
  const slot = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const chipRow = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLElement | null>(null);
  const [stuck, setStuck] = useState<Stuck | null>(null);
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState<StoreSectionId | "all">("all");
  const [expanded, setExpanded] = useState(() => applied !== "");
  const spyLock = useRef<{ timer: number } | null>(null);
  const pendingLink = useRef<StoreSectionId | null>(null);
  // The section a chip's smooth scroll is headed for and the box scrolling there, checked once it stops (see `land`).
  const landing = useRef<{ id: StoreSectionId; box: HTMLElement } | null>(null);
  // Stops a deep link's follower (a chip tapped while it still keeps the linked section in place).
  const stopFollow = useRef<(() => void) | null>(null);
  // The viewer took over the scroll: a deep link stops realigning, a chip's scroll stops holding its chip lit.
  const userScrolled = useRef(false);
  const sectionsRef = useRef(sections);
  useLayoutEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);
  const searching = applied !== "";

  // A scroll event names the scroller for sure; until one has, look it up each time (while the page is still loading
  // it may not overflow yet, and the page would wrongly look like the scroller).
  const getScroller = useCallback(() => {
    if (scroller.current?.isConnected) return scroller.current;
    return slot.current ? scrollParentOf(slot.current) : null;
  }, []);

  const sectionEl = useCallback((id: StoreSectionId) => root?.querySelector<HTMLElement>(`[id="${id}"]`) ?? null, [root]);

  const update = useCallback(() => {
    const place = slot.current;
    const box = getScroller();
    if (!place || !box) return;
    const top = viewTop(box);
    const rect = place.getBoundingClientRect();
    let next: Stuck | null = null;
    if (rect.top < top) {
      const frame = isPage(box) ? { left: 0, width: document.documentElement.clientWidth } : box.getBoundingClientRect();
      next = { top, left: frame.left, width: frame.width };
    }
    setStuck((prev) => (prev === next || (prev && next && prev.top === next.top && prev.left === next.left && prev.width === next.width) ? prev : next));

    if (spyLock.current) return;
    const line = Math.max(rect.top, top) + (bar.current?.offsetHeight ?? 0) + 16;
    let current: StoreSectionId | "all" = "all";
    for (const id of sectionsRef.current) {
      const el = sectionEl(id);
      if (el && el.getBoundingClientRect().top <= line) current = id;
    }
    // At the very bottom a short last section can never reach the bar: take the last one that has come into view.
    const atEnd = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    if (atEnd) {
      const bottom = isPage(box) ? window.innerHeight : box.getBoundingClientRect().bottom;
      for (const id of sectionsRef.current) {
        const el = sectionEl(id);
        if (el && el.getBoundingClientRect().top < bottom - 120) current = id;
      }
    }
    setActive(current);
  }, [getScroller, sectionEl]);

  /** How far to scroll to put the section just under the pinned bar. */
  const deltaTo = useCallback((el: HTMLElement, box: HTMLElement) => el.getBoundingClientRect().top - viewTop(box) - (bar.current?.offsetHeight ?? 0) - 12, []);

  // Cards off screen hold an estimated size until they first show (StoreScreen ITEM_GRID): those a smooth scroll passes
  // can move its target on the way. Once it stops, a jump puts the section exactly under the bar.
  const land = useCallback(() => {
    const target = landing.current;
    landing.current = null;
    if (!target?.box.isConnected) return;
    const { id, box } = target;
    // Not when a search has since hidden it.
    const el = sectionsRef.current.includes(id) ? sectionEl(id) : null;
    if (!el || el.closest("[hidden]")) return;
    const delta = deltaTo(el, box);
    if (Math.abs(delta) > 2) (isPage(box) ? window : box).scrollBy({ top: delta, behavior: "auto" });
  }, [sectionEl, deltaTo]);

  useEffect(() => {
    let frame = 0;
    const onScroll = (e: Event) => {
      const target = e.target;
      // The capture listener hears every scroll; the one that moves the store is its scroller.
      if (target instanceof HTMLElement && slot.current && target.contains(slot.current) && scrollsVertically(target)) scroller.current = target;
      else if (target === document) scroller.current = (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
      else return;
      if (spyLock.current) {
        window.clearTimeout(spyLock.current.timer);
        spyLock.current.timer = window.setTimeout(releaseSpy, 160);
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const releaseSpy = () => {
      if (spyLock.current) window.clearTimeout(spyLock.current.timer);
      spyLock.current = null;
      if (!hasScrollEnd()) land();
      update();
    };
    const onScrollEnd = (e: Event) => {
      const box = landing.current?.box;
      if (box && (e.target === box || (e.target === document && isPage(box)))) land();
    };
    const onResize = () => {
      scroller.current = null;
      update();
    };
    const onUserInput = (e: Event) => {
      // Typing in the search field isn't taking over the scroll.
      if (e.type === "keydown" && e.target instanceof Node && bar.current?.contains(e.target)) return;
      userScrolled.current = true;
      landing.current = null;
      if (spyLock.current) releaseSpy();
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("scrollend", onScrollEnd, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    inputs.forEach((name) => window.addEventListener(name, onUserInput, { passive: true }));
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("scrollend", onScrollEnd, { capture: true });
      window.removeEventListener("resize", onResize);
      inputs.forEach((name) => window.removeEventListener(name, onUserInput));
      cancelAnimationFrame(frame);
      if (spyLock.current) window.clearTimeout(spyLock.current.timer);
      spyLock.current = null;
    };
  }, [update, land]);

  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    setHeight(el.offsetHeight);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scrollToY = useCallback((delta: number, smooth: boolean) => {
    const box = getScroller();
    if (!box) return;
    const target = isPage(box) ? window : box;
    target.scrollBy({ top: delta, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
  }, [getScroller]);

  const goTo = useCallback((id: StoreSectionId | "all", smooth: boolean) => {
    const box = getScroller();
    const place = slot.current;
    if (!box || !place) return;
    const el = id === "all" ? null : sectionEl(id);
    if (id !== "all" && !el) return;
    // A section lands just under the pinned bar; "All" goes back to the bar's own place.
    const delta = el ? deltaTo(el, box) : place.getBoundingClientRect().top - viewTop(box);
    landing.current = el && smooth && id !== "all" ? { id, box } : null;
    if (spyLock.current) window.clearTimeout(spyLock.current.timer);
    spyLock.current = { timer: window.setTimeout(() => { spyLock.current = null; land(); update(); }, 700) };
    setActive(id);
    scrollToY(delta, smooth);
  }, [getScroller, sectionEl, scrollToY, update, deltaTo, land]);

  // Deep links: wait for the linked section to appear (some load their catalogue first), then keep it under the bar
  // while the sections above it finish loading (they push it down), until the viewer scrolls themselves.
  useEffect(() => {
    pendingLink.current = linkedSection();
    userScrolled.current = false;
  }, []);
  useEffect(() => {
    const id = pendingLink.current;
    if (!id || !sections.includes(id) || userScrolled.current) return;
    pendingLink.current = null;
    let frame = requestAnimationFrame(() => goTo(id, false));
    const el = sectionEl(id);
    const observer = typeof ResizeObserver === "undefined" || !root ? null : new ResizeObserver(() => {
      if (userScrolled.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!userScrolled.current && el?.isConnected) goTo(id, false);
      });
    });
    observer?.observe(root!);
    let settled = false;
    const done = window.setTimeout(() => {
      settled = true;
      observer?.disconnect();
    }, 4000);
    stopFollow.current = () => {
      settled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.clearTimeout(done);
    };
    return () => {
      stopFollow.current = null;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.clearTimeout(done);
      // Re-run (StrictMode, or the section list changed) while still settling: keep following the link.
      if (!settled && !userScrolled.current) pendingLink.current = id;
    };
  }, [sections, goTo, sectionEl, root]);

  // A new search starts at its first result, not wherever the shorter page left the scroll.
  const lastApplied = useRef(applied);
  useEffect(() => {
    if (lastApplied.current === applied) return;
    lastApplied.current = applied;
    landing.current = null;
    const box = getScroller();
    const place = slot.current;
    if (!box || !place) return;
    const delta = place.getBoundingClientRect().top - viewTop(box);
    if (delta < 0) scrollToY(delta, false);
  }, [applied, getScroller, scrollToY]);

  // The page changed under the bar (a search, a section loading): re-read where things are.
  useEffect(() => {
    const frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [sections, applied, update]);

  // Keep the lit chip in view in the chip row (scrolling the row only, never the page).
  useEffect(() => {
    const row = chipRow.current;
    const chip = row?.querySelector<HTMLElement>(`[data-store-chip="${active}"]`);
    if (!row || !chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    if (typeof row.scrollTo === "function") row.scrollTo({ left: Math.max(0, left), behavior: reducedMotion() ? "auto" : "smooth" });
  }, [active, sections]);

  /** The viewer asked for a section (a chip, or a link to it from this page): an earlier deep link stops following. */
  const jump = useCallback((id: StoreSectionId | "all") => {
    stopFollow.current?.();
    pendingLink.current = null;
    userScrolled.current = false;
    replaceHash(id === "all" ? null : id);
    goTo(id, true);
  }, [goTo]);

  // Links to a section from elsewhere on this page (the header's coin pill → #coins): the router would only change the
  // address (desktop: the shell column doesn't scroll) or put the section under the pinned bar.
  useEffect(() => {
    const onClick = (e: globalThis.MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download") || bar.current?.contains(link)) return;
      const url = new URL(link.href, window.location.href);
      const id = url.hash.slice(1);
      // A link that also changes the query (`/store?x=1#coins`) is a real navigation.
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search || !isStoreSectionId(id)) return;
      if (!sectionsRef.current.includes(id)) return;
      e.preventDefault();
      jump(id);
    };
    const onHash = () => {
      const id = window.location.hash.slice(1);
      if (isStoreSectionId(id) && sectionsRef.current.includes(id)) jump(id);
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash);
    };
  }, [jump]);

  const onChip = (id: StoreSectionId | "all") => (e: MouseEvent<HTMLAnchorElement>) => {
    // A modified click (new tab, new window) keeps the link's own behaviour.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    jump(id);
    // From the keyboard (no pointer: detail 0), Tab goes on into the section, not along the chips.
    const el = id === "all" ? null : sectionEl(id);
    if (e.detail === 0 && el) {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    }
  };

  // Typing applies after a pause; clearing applies at once (and drops a pending search, which would reapply it).
  const debounce = useRef(0);
  const change = useCallback((next: string) => {
    setValue(next);
    window.clearTimeout(debounce.current);
    if (!next.trim()) onApply("");
    else debounce.current = window.setTimeout(() => onApply(next.trim()), SEARCH_DEBOUNCE_MS);
  }, [onApply]);
  useEffect(() => () => window.clearTimeout(debounce.current), []);
  useImperativeHandle(ref, () => ({ clear: () => change("") }), [change]);
  // A search set from outside (the address's `?q=` changed on the mounted store): the field shows it, and a typed
  // query still waiting to apply is dropped so it can't replace it.
  const [externalSeq, setExternalSeq] = useState(external?.seq ?? 0);
  if (external && external.seq !== externalSeq) {
    setExternalSeq(external.seq);
    setValue(external.query);
    setExpanded(external.query !== "");
  }
  // Before any timer can run (a passive effect may wait for the paint).
  useLayoutEffect(() => window.clearTimeout(debounce.current), [externalSeq]);

  const openSearch = () => {
    setExpanded(true);
    requestAnimationFrame(() => input.current?.focus());
  };
  // The yellow ✕ works like the Play page's: it clears the search and folds the field away.
  const closeSearch = () => {
    change("");
    setExpanded(false);
  };

  const chips: (StoreSectionId | "all")[] = ["all", ...sections];
  const label = (id: StoreSectionId | "all") => (id === "all" ? t("store.search.all") : t(STORE_SECTION_TITLE[id]));

  return (
    <div ref={slot} className="mb-8" style={stuck ? { height } : undefined} data-store-search-slot>
      <div
        ref={bar}
        data-store-search-bar
        data-stuck={stuck ? "" : undefined}
        className={cn("z-30", stuck && "fixed border-b border-white/10 bg-surface-page/90 shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md")}
        style={stuck ? { top: stuck.top, left: stuck.left, width: stuck.width } : undefined}
      >
        <div className={cn("flex items-center gap-2 py-2.5", stuck && "container mx-auto max-w-5xl px-4 md:px-0")}>
          {/* Same search as the Play page: a round button on the left that slides open into the blue field. */}
          <form
            role="search"
            aria-label={t("store.search.label")}
            onSubmit={(e) => {
              e.preventDefault();
              input.current?.blur();
            }}
            className="flex shrink-0 items-center"
          >
            <button
              type="button"
              onClick={expanded ? closeSearch : openSearch}
              aria-label={expanded ? t("common.close") : t("store.search.label")}
              aria-controls={expanded ? "store-search" : undefined}
              aria-expanded={expanded}
              className={cn(
                "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                expanded ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/75 hover:bg-white/[0.12] hover:text-white",
              )}
              data-store-search-toggle={expanded ? "close" : "open"}
            >
              {expanded ? <X className="size-[18px]" aria-hidden /> : <Search className="size-[18px]" aria-hidden />}
            </button>
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div
                  key="field"
                  initial={reducedMotion() ? false : { width: 0, opacity: 0 }}
                  animate={{ width: "min(288px, 56vw)", opacity: 1 }}
                  exit={reducedMotion() ? { opacity: 0 } : { width: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  className="overflow-hidden pl-2"
                >
                  <input
                    ref={input}
                    id="store-search"
                    type="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    spellCheck={false}
                    value={value}
                    onChange={(e) => change(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape" && value) {
                        e.preventDefault();
                        change("");
                      }
                    }}
                    onBlur={() => {
                      // After the tap that moved focus has landed: collapsing re-flows the chips, which would otherwise
                      // slide under the finger mid-tap.
                      if (value) return;
                      window.setTimeout(() => {
                        if (document.activeElement !== input.current && !input.current?.value) setExpanded(false);
                      }, 250);
                    }}
                    placeholder={t("store.search.placeholder")}
                    aria-label={t("store.search.label")}
                    className="h-10 w-full appearance-none rounded-full border-none bg-brand-blue px-4 font-poppins text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/60 [&::-webkit-search-cancel-button]:hidden"
                    data-store-search-input
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          <div className="flex min-w-0 flex-1 items-center gap-2">
            {affordToggle && (
              <button
                type="button"
                aria-pressed={affordToggle.on}
                onClick={() => affordToggle.set(!affordToggle.on)}
                data-store-afford-toggle={affordToggle.on ? "on" : "off"}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border pl-2 pr-3 font-poppins text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-store-accent",
                  affordToggle.on ? "border-brand-yellow bg-brand-yellow text-black" : "border-white/12 text-white/75 hover:bg-white/[0.06] hover:text-white",
                )}
              >
                <CoinIcon size={18} />
                {t("store.canAfford")}
              </button>
            )}
            {showChips && <nav aria-label={t("store.search.sections")} className="min-w-0 flex-1">
              <div
                ref={chipRow}
                className="flex gap-1.5 overflow-x-auto scroll-px-4 py-0.5 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {chips.map((id) => {
                  const on = active === id;
                  return (
                    <a
                      key={id}
                      href={id === "all" ? "#" : `#${id}`}
                      onClick={onChip(id)}
                      aria-current={on ? "location" : undefined}
                      data-store-chip={id}
                      className={cn(
                        "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 font-poppins text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-store-accent last:mr-6",
                        on ? "border-store-accent bg-store-accent text-white" : "border-white/12 text-white/75 hover:bg-white/[0.06] hover:text-white",
                      )}
                    >
                      {label(id)}
                    </a>
                  );
                })}
              </div>
            </nav>}
          </div>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {searching ? (sections.length ? t("store.search.found", { count: sections.length }) : t("store.search.noResults", { query: applied })) : ""}
      </p>
    </div>
  );
});
