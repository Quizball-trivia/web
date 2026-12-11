"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { useFlairCopy } from "@/features/flair/copy";
import { RarityDot } from "@/features/store/rarity";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import type { CollectionEntry } from "./api";
import { entryName, getItHref, howLine, ownedLine, serialLine } from "./entry";
import { ItemThumb } from "./ItemThumb";
import type { Progress } from "./progress";

const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1.1 } as const;

/**
 * Tap any collection item: a bigger (moving) preview, name, tier, how many own it, its serial, how to get it, and
 * either "You own it too" or a "Get it" link (the store slot, the Season Road, the badge cabinet).
 */
export function ItemSheet({ entry, owner, isSelf, progress = null, how = null, compactPreview = false, art = null, onClose }: {
  entry: CollectionEntry | null;
  owner: AvatarCustomization | null;
  isSelf: boolean;
  /** The viewer's progress toward it (not held yet). */
  progress?: Progress | null;
  /** A more specific "how to get it" line than the default (the layout previews' rule for titles and badges). */
  how?: string | null;
  /** A shorter preview band (a title, whose name the sheet already shows). */
  compactPreview?: boolean;
  /** Art in place of the item's own picture (the layout previews: a title shows the medal it comes from). */
  art?: ReactNode;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const open = entry !== null;
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      {entry && (
        <DialogContent className="max-h-[min(90dvh,640px)] gap-0 overflow-y-auto border-white/10 bg-surface-play-card p-0 text-white sm:max-w-[400px]" data-item-sheet={entry.key}>
          <div className={cn("relative flex items-center justify-center overflow-hidden rounded-t-2xl bg-white/[0.04] px-6 py-4", compactPreview ? "h-[110px]" : "h-[220px]")}>
            {art ?? <ItemThumb entry={entry} owner={owner} still={false} />}
          </div>
          <div className="space-y-3 px-5 pb-5 pt-4">
            <div>
              <div className="flex items-center gap-2">
                {entry.rarity && entry.rarity !== "starter" && <RarityDot rarity={entry.rarity} inline label={t(`store.rarity.${entry.rarity}` as MessageKey)} />}
                <span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">
                  {[entry.rarity && entry.rarity !== "starter" ? t(`store.rarity.${entry.rarity}` as MessageKey) : null, t(`profileCollection.collection.slots.${entry.slot}` as MessageKey), entry.earnedOnly && entry.kind === "item" ? t("profileCollection.collection.earnedOnly") : null, entry.owned ? null : t("profileCollection.collection.notOwned")].filter(Boolean).join(" · ")}
                </span>
              </div>
              <DialogTitle className="mt-1.5 text-[20px] uppercase text-white" style={H}>{entryName(entry, copy, locale)}</DialogTitle>
            </div>
            {(serialLine(entry, t, locale) || ownedLine(entry, t, locale)) && (
              <div className="flex flex-wrap gap-2" data-item-sheet-rarity>
                {serialLine(entry, t, locale) && (
                  <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-1 font-poppins text-[12px] font-bold text-[#E9C85B]" data-item-serial>{serialLine(entry, t, locale)}</span>
                )}
                {ownedLine(entry, t, locale) && (
                  <span className="rounded-full bg-white/[0.07] px-2.5 py-1 font-poppins text-[12px] font-semibold text-white/80" data-item-owned>{ownedLine(entry, t, locale)}</span>
                )}
              </div>
            )}
            <div>
              <div className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/45">{t("profileCollection.collection.howToGet")}</div>
              <DialogDescription className="mt-1 font-poppins text-[14px] leading-snug text-white/85">{how ?? howLine(entry, t, locale)}</DialogDescription>
            </div>
            {!(isSelf ? entry.owned : entry.kind === "item" && entry.viewerOwns) && <ViewerProgress progress={progress} />}
            <SheetAction entry={entry} isSelf={isSelf} onClose={onClose} />
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** The viewer's own progress toward an item, badge or title they don't hold yet ("37 / 100"). */
function ViewerProgress({ progress }: { progress: Progress | null }) {
  const { t, locale } = useLocale();
  if (!progress || progress.target <= 0) return null;
  const pct = Math.min(100, (100 * progress.value) / progress.target);
  return (
    <div data-item-progress>
      <div className="flex items-baseline justify-between font-poppins text-[11px] font-bold uppercase tracking-wide text-white/45">
        <span>{t("profileCollection.collection.yourProgress")}</span>
        <span className="tabular-nums text-white/80">{progress.value.toLocaleString(locale)} / {progress.target.toLocaleString(locale)}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
        <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function SheetAction({ entry, isSelf, onClose }: { entry: CollectionEntry; isSelf: boolean; onClose: () => void }) {
  const { t } = useLocale();
  // Held by the viewer: their own collection says "In your collection"; someone else's "You own it too" when the
  // profile's owner has it as well, else "You own it".
  const viewerHolds = entry.kind === "item" ? (isSelf ? entry.owned : entry.viewerOwns) : isSelf && entry.owned;
  if (viewerHolds) {
    const label = isSelf ? "profileCollection.collection.inYourCollection" : entry.owned ? "profileCollection.collection.youOwn" : "profileCollection.collection.youOwnIt";
    return (
      <div className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-brand-green/15 font-poppins text-[13px] font-bold uppercase text-brand-green" data-item-you-own>
        <Check className="size-4" aria-hidden />
        {t(label)}
      </div>
    );
  }
  const href = getItHref(entry);
  if (!href) return null;
  const label = entry.kind === "item" ? t("profileCollection.collection.getIt") : t("profileCollection.collection.seeCabinet");
  return (
    <Link href={href} onClick={onClose} className="flex h-11 items-center justify-center rounded-[12px] bg-brand-yellow font-poppins text-[13px] font-bold uppercase text-surface-page transition-opacity hover:opacity-90" data-item-get-it>
      {label}
    </Link>
  );
}
