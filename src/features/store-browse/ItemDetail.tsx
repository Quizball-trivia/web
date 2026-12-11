"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Lock, Shirt, X } from "lucide-react";
import { toast } from "sonner";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { formatUsd } from "@/features/store/coins/realMoney";
import { useFlairCopy } from "@/features/flair/copy";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { LOOK_SLOTS, RARITY_HEX, type BrowseItem } from "./catalog";
import { fill, useBrowseCopy } from "./copy";
import { Art } from "./ItemThumb";
import { LookPreview, lookWith, SCENE_LABEL, SCENES, sceneFor, type Look, type Scene } from "./LookPreview";
import { GameMini, gameName, notUsedIn, worksLines } from "./worksIn";

const DESKTOP = "(min-width: 1024px)";
const subscribeMq = (fn: () => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};
/** lg and up: panes beside the grid; below: bottom sheets. */
export const useIsDesktop = () => useSyncExternalStore(subscribeMq, () => window.matchMedia(DESKTOP).matches, () => false);

/** Desktop: the pane follows the pointer after a short pause (passing over cards on the way doesn't flicker it). */
export function useHoverIntent(enabled: boolean) {
  const [hovered, setHovered] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const onHover = useCallback(
    (item: BrowseItem) => {
      if (!enabled) return;
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setHovered(item.key), 160);
    },
    [enabled],
  );
  // Leaving the grid keeps the last hovered item, so the pointer can travel to the pane and press Buy.
  const leave = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);
  const clear = useCallback(() => setHovered(null), []);
  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);
  return { hovered: enabled ? hovered : null, onHover, leave, clear };
}

/** Prototype: nothing is charged or saved from these pages (the live store does that). */
export const protoBuy = (what: string) => toast.message(`Prototype: "${what}" — nothing was bought. Buying works in /store.`);

/**
 * One item in full: a live preview in the place it really shows (Card · VS · Results), its state and action, how to
 * get it when it is earned, and where it works, game by game.
 */
export function ItemDetail({
  item,
  look,
  byKey,
  customization,
  onEquip,
  onTryOn,
  onSelect,
  showPreview = true,
  coins = null,
  initialScene,
  minimal = false,
  split = false,
}: {
  item: BrowseItem;
  /** Your current look (the preview puts the item on it). */
  look: Look;
  byKey: Map<string, BrowseItem>;
  customization: AvatarCustomization;
  onEquip?: (item: BrowseItem) => void;
  onTryOn?: (item: BrowseItem) => void;
  onSelect?: (item: BrowseItem) => void;
  /** Off where the page already shows the look large (the dressing room). */
  showPreview?: boolean;
  /** Your balance (null: signed out or not loaded): an item you can't afford says how many coins are missing. */
  coins?: number | null;
  /** The scene to open on (Discord-style stores open on your profile card). */
  initialScene?: Scene;
  /** Calm stores: no set / New chips, rarity as a dot, fewer "Works in" lines until expanded. */
  minimal?: boolean;
  /** Desktop modal: preview left, details right. */
  split?: boolean;
}) {
  const { c } = useBrowseCopy();
  const { copy: flair } = useFlairCopy();
  const wearable = LOOK_SLOTS.includes(item.slot);
  // Calm stores open balls and entrances on the item itself (in a scene they're small); the scenes stay a tap away.
  const artFirst = (slot: BrowseItem["slot"]) => minimal && (slot === "balls" || slot === "entrances");
  const [scene, setScene] = useState<Scene | "item">(artFirst(item.slot) ? "item" : initialScene ?? sceneFor(item.slot));
  const [replay, setReplay] = useState(0);
  const [moreGames, setMoreGames] = useState(false);
  // Another item: its own best scene, the games list folded (state adjusted during render, not in an effect).
  const [shownKey, setShownKey] = useState(item.key);
  if (shownKey !== item.key) {
    setShownKey(item.key);
    setScene(artFirst(item.slot) ? "item" : initialScene ?? sceneFor(item.slot));
    setMoreGames(false);
  }
  const preview = lookWith(look, item, byKey);
  const lines = worksLines(item.slot);
  const notUsed = notUsedIn(item.slot);
  const rarity = item.rarity ? RARITY_HEX[item.rarity] : null;

  const shortList = minimal ? 2 : 4;
  return (
    <div className={cn(split ? "grid gap-5 lg:grid-cols-2 lg:items-start lg:gap-7" : "flex flex-col gap-4")}>
      {showPreview && (
        <div className={cn(split && "lg:sticky lg:top-0")}>
        {
        wearable ? (
          <div className="overflow-hidden rounded-[14px] border border-white/10 bg-surface-card-deeper">
            <div className={cn("h-[260px] overflow-hidden sm:h-[280px]", split && "lg:h-[360px]")}>
              {scene === "item" ? (
                <div className="flex h-full items-center justify-center p-6"><div className="flex size-[78%] max-w-[260px] items-center justify-center"><Art item={item} customization={customization} /></div></div>
              ) : (
                <LookPreview look={preview} scene={scene} replay={replay} />
              )}
            </div>
            <div className="flex items-center gap-1 border-t border-white/10 p-1.5" role="tablist" aria-label="See it in">
              <span className="px-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/45">See it in</span>
              {(artFirst(item.slot) ? (["item", ...SCENES] as const) : SCENES).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={scene === s}
                  onClick={() => (scene === s ? setReplay((r) => r + 1) : setScene(s))}
                  className={cn("h-8 flex-1 rounded-full font-poppins text-[12px] font-semibold", scene === s ? "bg-white text-black" : "text-white/70 hover:bg-white/10")}
                >
                  {s === "item" ? c.itemTab : SCENE_LABEL[s]}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-[180px] items-center justify-center rounded-[14px] border border-white/10 bg-surface-card-deeper">
            <div className="flex h-[150px] w-[150px] items-center justify-center"><Art item={item} customization={customization} /></div>
          </div>
        )}
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {rarity && item.rarity && (minimal ? (
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white/60"><span className="size-2 rounded-full" style={{ background: rarity }} />{c.rarity[item.rarity]}</span>
          ) : (
            <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-black" style={{ background: rarity }}>{c.rarity[item.rarity]}</span>
          ))}
          {!minimal && item.set && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white/75">{item.set}</span>}
          {!minimal && item.isNew && <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-[10px] font-extrabold uppercase text-black">{c.isNew}</span>}
        </div>
        <h3 className="mt-2 font-poppins text-[20px] font-bold leading-tight text-white">{item.name}</h3>
        {item.slot === "helplines" && item.how && <p className="mt-1 text-[13px] text-white/70">{item.how}</p>}
        {item.slot === "helplines" && <p className="mt-1 text-[12px] text-white/50">{c.helplinesNote}{item.quantity ? ` · ${fill(c.youHave, { n: item.quantity })}` : ""}</p>}
      </div>

      {item.bundle && (
        <div>
          <p className="mb-2 text-[12px] text-white/60">{fill(c.bundleOf, { n: item.bundle.items.length })}</p>
          <div className="grid grid-cols-4 gap-1.5">
            {item.bundle.items.map((key) => {
              const child = byKey.get(key);
              if (!child) return null;
              return (
                <button key={key} type="button" onClick={() => onSelect?.(child)} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[8px] border border-white/10 bg-store-card" title={child.name}>
                  <Art item={child} customization={customization} />
                  {child.owned && <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-brand-green-light text-black"><Check className="size-3" strokeWidth={3} /></span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {item.contents && (
        <ul className="space-y-1 text-[13px] text-white/75">
          {item.contents.map((line) => <li key={line}>· {line}</li>)}
        </ul>
      )}

      <Action item={item} coins={coins} onEquip={onEquip} onTryOn={wearable ? onTryOn : undefined} />

      {item.acquire === "earn" && item.how && (
        <div className="rounded-[12px] border border-brand-yellow-soft/30 bg-brand-yellow-soft/[0.06] p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-yellow-soft"><Lock className="size-3.5" />{c.howToGet}</p>
          <p className="mt-1 text-[14px] text-white">{item.how}</p>
          <p className="mt-1 text-[11px] text-white/45">{c.earnedNever}</p>
        </div>
      )}

      {lines.length > 0 && (
        <div>
          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-white/50">{c.worksIn}</h4>
          <ul className="space-y-1.5">
            {(moreGames ? lines : lines.slice(0, shortList)).map((line) => (
              <li key={line.game + line.how} className="flex items-center gap-2.5">
                <GameMini line={line} item={item.bundle ? byKey.get(item.bundle.items[0]) ?? item : item} />
                <span className="min-w-0">
                  <span className="block truncate font-poppins text-[13px] font-semibold text-white">{gameName(flair, line.game)}</span>
                  <span className="block text-[12px] leading-snug text-white/60">{line.how}</span>
                </span>
              </li>
            ))}
          </ul>
          {(lines.length > shortList || notUsed.length > 0) && (
            <button type="button" onClick={() => setMoreGames((v) => !v)} className="mt-2 flex items-center gap-1 text-[12px] font-semibold text-white/60 hover:text-white">
              <ChevronDown className={cn("size-4 transition-transform", moreGames && "rotate-180")} />
              {moreGames ? c.close : lines.length > shortList ? `+${lines.length - shortList}` : fill(c.notUsedIn, { n: notUsed.length })}
            </button>
          )}
          {moreGames && notUsed.length > 0 && (
            <p className="mt-1.5 text-[12px] text-white/45">{fill(c.notUsedIn, { n: notUsed.length })}: {notUsed.map((g) => gameName(flair, g)).join(", ")}</p>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

function Action({ item, coins, onEquip, onTryOn }: { item: BrowseItem; coins: number | null; onEquip?: (item: BrowseItem) => void; onTryOn?: (item: BrowseItem) => void }) {
  const { c, locale } = useBrowseCopy();
  const base = "flex h-12 flex-1 items-center justify-center gap-2 rounded-full font-poppins text-[15px] font-bold";
  let main: ReactNode;
  if (item.equipped) main = <span className={cn(base, "border border-brand-green-light/60 text-brand-green-light")}><Check className="size-4" strokeWidth={3} />{c.equipped}</span>;
  else if (item.acquire === "earn" && !item.owned) main = <span className={cn(base, "border border-white/15 text-white/60")}><Lock className="size-4" />{c.earnOnly}</span>;
  else if (item.acquire === "cash") main = <span className={cn(base, "border border-white/15 text-white/60")}>{item.cashCents ? formatUsd(item.cashCents) : ""} · {c.coinsSoon}</span>;
  else if (item.owned || item.acquire === "free") main = <button type="button" onClick={() => onEquip?.(item)} className={cn(base, "bg-white text-black hover:bg-white/90")}>{c.equip}</button>;
  else if (coins !== null && item.price !== null && item.price > coins)
    // Cash is off, so there's nothing to buy coins with yet: just say how far off you are.
    main = (
      <span className={cn(base, "flex-col gap-0 border border-white/15 text-white")} data-browse-short>
        <span className="flex items-center gap-1.5 text-[15px]"><CoinIcon size={16} />{item.price.toLocaleString(locale)}</span>
        <span className="text-[11px] font-semibold text-brand-yellow-soft">{fill(c.needMore, { n: (item.price - coins).toLocaleString(locale) })}</span>
      </span>
    );
  else
    main = (
      <button type="button" onClick={() => protoBuy(item.name)} className={cn(base, "bg-store-accent text-white hover:brightness-110")}>
        {c.buy} <CoinIcon size={18} /> {item.price?.toLocaleString(locale) ?? "—"}
      </button>
    );
  return (
    <div className="flex gap-2">
      {main}
      {onTryOn && !item.equipped && (
        <button type="button" onClick={() => onTryOn(item)} className="flex h-12 items-center gap-1.5 rounded-full border border-white/20 px-4 font-poppins text-[14px] font-semibold text-white hover:bg-white/10">
          <Shirt className="size-4" />
          {c.tryOn}
        </button>
      )}
    </div>
  );
}

/** Phone: the detail as a bottom sheet over the page (thumb-reach action, swipe-free close button and backdrop). */
export function DetailSheet({ open, onClose, children, label, centered = false, full = false }: { open: boolean; onClose: () => void; children: ReactNode; label?: string; /** Desktop: a centred dialog instead of a bottom sheet. */ centered?: boolean; /** The whole screen (search). */ full?: boolean }) {
  const { c } = useBrowseCopy();
  const closeRef = useRef<HTMLButtonElement>(null);
  // The latest onClose without re-running the open effect (a new callback each render would steal focus).
  const closeFn = useRef(onClose);
  useEffect(() => {
    closeFn.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    // Focus moves into the sheet and back to what opened it on close.
    const before = document.activeElement as HTMLElement | null;
    // Full screen (search) keeps the focus its content asks for (the search field).
    if (!full) closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeFn.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      before?.focus?.({ preventScroll: true });
    };
  }, [open, full]);
  if (!open || typeof document === "undefined") return null;
  if (full) {
    return createPortal(
      <div className="fixed inset-0 z-[90] overflow-y-auto overscroll-contain bg-surface-page" role="dialog" aria-modal aria-label={label} data-browse-full>
        <div className="mx-auto max-w-[1100px] px-4 pb-16 pt-4 lg:px-6">
          <div className="mb-4 flex justify-end">
            <button ref={closeRef} type="button" onClick={onClose} aria-label={c.close} className="flex size-10 items-center justify-center rounded-full bg-white/[0.07] text-white"><X className="size-5" /></button>
          </div>
          {children}
        </div>
      </div>,
      document.body,
    );
  }
  return createPortal(
    <div className={cn("fixed inset-0 z-[90] flex items-end", centered && "lg:items-center lg:justify-center lg:p-8")} role="dialog" aria-modal aria-label={label}>
      <button type="button" aria-label={c.close} onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div className={cn("relative max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-[20px] border-t border-white/15 bg-surface-page px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3", centered && "lg:max-h-[86dvh] lg:max-w-[860px] lg:rounded-[20px] lg:border lg:px-7 lg:pb-7")} data-browse-sheet>
        <div className="sticky top-0 z-[2] -mx-4 mb-2 flex items-center justify-center bg-surface-page px-4 pb-1">
          <span className={cn("h-1 w-10 rounded-full bg-white/25", centered && "lg:invisible")} />
          <button ref={closeRef} type="button" onClick={onClose} aria-label={c.close} className="absolute right-3 top-0 flex size-8 items-center justify-center rounded-full bg-white/10 text-white">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Desktop: the detail as a sticky pane beside the grid; phone: a bottom sheet while an item is open. */
export function DetailHost({ desktop, open, onClose, empty, children, label }: { desktop: boolean; open: boolean; onClose: () => void; empty?: ReactNode; children: ReactNode; label?: string }) {
  if (desktop) {
    return (
      <aside className="sticky top-[60px] max-h-[calc(100dvh-76px)] w-[340px] shrink-0 overflow-y-auto rounded-[16px] border border-white/10 bg-surface-page-alt p-4 xl:w-[380px]" data-browse-pane>
        {open ? children : empty}
      </aside>
    );
  }
  return <DetailSheet open={open} onClose={onClose} label={label}>{children}</DetailSheet>;
}
