"use client";

import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { useFlairCopy } from "@/features/flair/copy";
import { RarityDot } from "@/features/store/rarity";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { CollectionEntry } from "./api";
import { entryName, ownedLine, serialLine } from "./entry";
import { ItemThumb } from "./ItemThumb";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1.1 } as const;

/** One owned item: still picture, rarity dot, name, and for earned items the serial or how many own it. */
export function ItemTile({ entry, owner, onOpen, selected, className }: {
  entry: CollectionEntry;
  owner: AvatarCustomization | null;
  onOpen: (entry: CollectionEntry) => void;
  /** Showcase picker: picked (a tick in the corner). */
  selected?: boolean;
  className?: string;
}) {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const name = entryName(entry, copy, locale);
  // A title's text is its picture: the caption says what it is.
  const caption = entry.kind === "title" ? t("profileCollection.collection.title") : name;
  const line = serialLine(entry, t, locale) ?? ownedLine(entry, t, locale);
  const iconic = entry.rarity === "iconic";
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-[14px] bg-white/[0.04] text-left transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        iconic && "ring-1 ring-[#D4AF37]/60",
        selected && "ring-2 ring-brand-yellow",
        className,
      )}
      aria-label={name}
      aria-pressed={selected}
      data-collection-item={entry.key}
      data-slot={entry.slot}
    >
      {entry.rarity && entry.rarity !== "starter" && <RarityDot rarity={entry.rarity} label={t(`store.rarity.${entry.rarity}` as MessageKey)} />}
      {selected && (
        <span className="absolute right-2 top-2 z-[1] flex size-5 items-center justify-center rounded-full bg-brand-yellow text-surface-page">
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
        </span>
      )}
      <div className="aspect-square w-full p-2.5">
        <ItemThumb entry={entry} owner={owner} />
      </div>
      <div className="px-2.5 pb-2.5">
        <div className="line-clamp-2 min-h-[2.2em] text-[11px] uppercase text-white sm:text-[12px]" style={H}>{caption}</div>
        <div className={cn("mt-1 min-h-[1.2em] truncate font-poppins text-[10px] font-semibold sm:text-[11px]", iconic ? "text-[#E9C85B]" : "text-white/50")}>
          {line ?? (entry.earnedOnly && entry.kind === "item" ? t("profileCollection.collection.earnedOnly") : "")}
        </div>
      </div>
    </button>
  );
}
