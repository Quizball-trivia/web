"use client";

import { useRef, useState } from "react";
import { Lock } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { BadgeMedal } from "@/features/flair/BadgeMedal";
import { useFlairCopy } from "@/features/flair/copy";
import { badgeView } from "@/features/flair/display";
import { RarityDot } from "@/features/store/rarity";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { CollectionEntry } from "./api";
import { entryName, howLine, ownedLine, serialLine } from "./entry";
import type { Progress } from "./progress";
import { ItemThumb, TitleChip } from "./ItemThumb";
import { usePlayOne } from "./playOne";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1.1 } as const;
const HOLD_MS = 350;

/**
 * Hover (mouse) or press-and-hold (touch) plays the item; a tap opens its sheet. A hold that started the animation
 * doesn't also open the sheet.
 */
function usePlayGestures(key: string, el: HTMLElement | null, onOpen: () => void) {
  const { playing, start, stop } = usePlayOne(key, el);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const clear = () => {
    if (hold.current) clearTimeout(hold.current);
    hold.current = null;
  };
  return {
    playing,
    handlers: {
      onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") start(); },
      onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === "mouse") stop(); clear(); },
      onPointerDown: (e: React.PointerEvent) => {
        if (e.pointerType === "mouse") return;
        held.current = false;
        clear();
        hold.current = setTimeout(() => { held.current = true; start(); }, HOLD_MS);
      },
      // Lifting the finger ends a hold's animation.
      onPointerUp: (e: React.PointerEvent) => { clear(); if (e.pointerType !== "mouse" && held.current) stop(); },
      onPointerCancel: () => { clear(); if (held.current) stop(); },
      onContextMenu: (e: React.MouseEvent) => { if (held.current) e.preventDefault(); },
      // Keyboard focus plays it too (a tap's focus doesn't: it opens the sheet).
      onFocus: (e: React.FocusEvent<HTMLElement>) => {
        try {
          if (e.currentTarget.matches(":focus-visible")) start();
        } catch {
          // Older Safari has no :focus-visible: no play on focus there.
        }
      },
      onBlur: stop,
      onClick: () => {
        if (held.current) {
          held.current = false;
          return;
        }
        // The sheet plays its own copy: the tile stops.
        stop();
        onOpen();
      },
    },
  };
}

/** One catalogue item: still picture (its own animation on its turn), rarity dot, name, serial or owners; not owned: greyed with a lock. */
export function ItemTile({ entry, owner, onOpen, progress = null, className }: {
  entry: CollectionEntry;
  owner: AvatarCustomization | null;
  onOpen: (entry: CollectionEntry) => void;
  /** Not earned yet: the viewer's progress toward it. */
  progress?: Progress | null;
  className?: string;
}) {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const [el, setEl] = useState<HTMLButtonElement | null>(null);
  const { playing, handlers } = usePlayGestures(entry.key, el, () => onOpen(entry));
  const name = entryName(entry, copy, locale);
  const line = serialLine(entry, t, locale) ?? ownedLine(entry, t, locale);
  const iconic = entry.rarity === "iconic";
  const locked = !entry.owned;
  return (
    <button
      ref={setEl}
      type="button"
      {...handlers}
      className={cn(
        "group relative flex min-w-0 select-none flex-col overflow-hidden rounded-[14px] text-left transition-colors [-webkit-touch-callout:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        locked ? "bg-white/[0.025] hover:bg-white/[0.05]" : "bg-white/[0.05] hover:bg-white/[0.08]",
        iconic && !locked && "ring-1 ring-[#D4AF37]/60",
        className,
      )}
      aria-label={locked ? `${name}, ${t("profileCollection.collection.locked")}` : name}
      data-collection-item={entry.key}
      data-owned={entry.owned || undefined}
      data-playing={playing || undefined}
      data-slot={entry.slot}
    >
      {entry.rarity && entry.rarity !== "starter" && <RarityDot rarity={entry.rarity} label={t(`store.rarity.${entry.rarity}` as MessageKey)} className={locked ? "opacity-50" : undefined} />}
      {locked && (
        <span className="absolute right-2 top-2 z-[1] flex size-5 items-center justify-center rounded-full bg-black/45 text-white/70" aria-hidden>
          <Lock className="size-3" />
        </span>
      )}
      <div className={cn("aspect-square w-full p-2.5 transition-[filter,opacity]", locked && !playing && "opacity-45 grayscale")}>
        <ItemThumb entry={entry} owner={owner} playing={playing} />
      </div>
      <div className="px-2.5 pb-2.5">
        <div className={cn("line-clamp-2 min-h-[2.2em] text-[11px] uppercase sm:text-[12px]", locked ? "text-white/55" : "text-white")} style={H}>{name}</div>
        {locked ? (
          <LockedLine entry={entry} progress={progress} />
        ) : (
          <div className={cn("mt-1 min-h-[1.2em] truncate font-poppins text-[10px] font-semibold sm:text-[11px]", iconic ? "text-[#E9C85B]" : "text-white/45")}>
            {line ?? t("profileCollection.collection.earned")}
          </div>
        )}
      </div>
    </button>
  );
}

/** Not earned yet: its rule in one line and the viewer's progress (a thin bar with "37 / 100"). */
function LockedLine({ entry, progress }: { entry: CollectionEntry; progress: Progress | null }) {
  const { t, locale } = useLocale();
  return (
    <div className="mt-1 min-h-[1.2em]" data-locked-line>
      <div className="line-clamp-2 font-poppins text-[10px] font-semibold leading-snug text-white/45 sm:text-[11px]">{howLine(entry, t, locale)}</div>
      {progress && (
        <div className="mt-1 flex items-center gap-1.5" data-item-progress>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-brand-yellow/80" style={{ width: `${Math.min(100, (100 * progress.value) / progress.target)}%` }} />
          </div>
          <span className="font-poppins text-[9px] font-bold tabular-nums text-white/60 sm:text-[10px]">{progress.value.toLocaleString(locale)}/{progress.target.toLocaleString(locale)}</span>
        </div>
      )}
    </div>
  );
}

/** A title or a badge as a compact row tile: the chip (or medal + name) fits; not held: greyed, its progress. */
export function HonourTile({ entry, onOpen, progress = null }: { entry: CollectionEntry; onOpen: (entry: CollectionEntry) => void; progress?: Progress | null }) {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const locked = !entry.owned;
  const view = entry.badge ? badgeView(entry.badge, copy, locale) : null;
  const name = entryName(entry, copy, locale);
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className={cn(
        "relative flex min-h-[56px] min-w-0 items-center gap-2.5 rounded-[12px] px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        locked ? "bg-white/[0.025] hover:bg-white/[0.05]" : "bg-white/[0.05] hover:bg-white/[0.08]",
      )}
      aria-label={locked ? `${name}, ${t("profileCollection.collection.locked")}` : name}
      data-collection-item={entry.key}
      data-owned={entry.owned || undefined}
      data-slot={entry.slot}
    >
      <span className={cn("flex min-w-0 flex-1 items-center gap-2.5", locked && "opacity-45 grayscale")}>
        {entry.kind === "title" && entry.title ? (
          <TitleChip title={entry.title} />
        ) : (
          <>
            {view && <BadgeMedal art={view.art} grade={view.grade} size={36} locked={locked} />}
            <span className="line-clamp-2 min-w-0 font-poppins text-[11px] font-bold uppercase leading-tight text-white sm:text-[12px]">{name}</span>
          </>
        )}
      </span>
      {locked && progress && (
        <span className="shrink-0 font-poppins text-[10px] font-bold tabular-nums text-white/55" data-item-progress>{progress.value.toLocaleString(locale)}/{progress.target.toLocaleString(locale)}</span>
      )}
      {locked && <Lock className="size-3.5 shrink-0 text-white/45" aria-hidden />}
    </button>
  );
}
