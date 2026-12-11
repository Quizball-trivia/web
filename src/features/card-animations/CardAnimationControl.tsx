"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { useCardAnimationCatalogue, useCardAnimationLocker, useSetCardAnimation } from "./api";
import { CARD_ANIMATIONS, CARD_ANIMATION_RARITY_KEY, EARNED_CARD_MOVE_IDS, cardMoveRarity, type CardMoveId } from "./catalog";
import { useCardMoveName } from "./names";
import { RarityDot } from "./RarityDot";

/**
 * Own profile, Preferences row: "Card animation [move ▾] [switch]" and a store link. Everyone who opens the profile
 * sees the move while it is on. Hidden while the items switch is off on the server.
 */
export function CardAnimationControl({ className }: { className?: string }) {
  const { t } = useLocale();
  const nameOf = useCardMoveName();
  const { locker, failed } = useCardAnimationLocker();
  const { set, busy } = useSetCardAnimation();
  const catalogue = useCardAnimationCatalogue();
  const anyForSale = Object.keys(catalogue.items).length > 0;
  const switchId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  if (!locker?.enabled && !failed) return null;

  const label = <label htmlFor={switchId} className="shrink-0 font-poppins text-[12px] font-semibold uppercase text-white/50">{t("cardAnimations.settings")}</label>;

  if (failed || !locker) {
    return (
      <div className={cn("flex items-center justify-between gap-3 py-3", className)} data-card-anim-control>
        {label}
        <span className="min-w-0 text-right font-poppins text-[11px] font-semibold text-white/45">{t("cardAnimations.loadFailed")}</span>
      </div>
    );
  }

  const owned = new Set<CardMoveId>(["idle-bounce", ...locker.owned]);
  // Earned Road moves are items of their own, listed beside the trick they borrow.
  const moves = [...CARD_ANIMATIONS.map((def) => def.id), ...EARNED_CARD_MOVE_IDS]
    .filter((id) => owned.has(id))
    .map((id) => ({ id, rarity: cardMoveRarity(id) }));

  const save = async (body: { animation?: CardMoveId; on?: boolean }, done: (name: string) => string) => {
    const next = await set(body);
    if (!next) {
      toast.error(t("cardAnimations.saveFailed"));
      return;
    }
    toast.success(done(nameOf(next.equipped)));
  };

  return (
    <div className={cn("py-3", className)} data-card-anim-control>
      <div className="flex items-center justify-between gap-3">
        {label}
        <div className="flex min-w-0 items-center gap-3">
          {/* While saving the trigger stays focusable (focus returns to it after a pick) but the menu won't open. */}
          <DropdownMenu open={menuOpen} onOpenChange={(next) => setMenuOpen(next && !busy)}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-disabled={busy || undefined}
                aria-label={`${t("cardAnimations.pick")}: ${nameOf(locker.equipped)}`}
                data-card-anim-picker
                className={cn(
                  "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-[10px] bg-white/[0.06] pl-2.5 pr-2 font-poppins text-[12px] font-semibold text-white outline-none transition-colors hover:bg-white/[0.1] focus-visible:ring-2 focus-visible:ring-brand-yellow/60 aria-disabled:opacity-50 data-[state=open]:bg-white/[0.1]",
                  !locker.on && "text-white/55",
                )}
              >
                <span className="truncate">{nameOf(locker.equipped)}</span>
                <ChevronDown className="size-3.5 shrink-0 text-white/50" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-64 rounded-[18px] border-0 bg-black/70 p-2 font-poppins text-white shadow-[0_12px_40px_rgba(0,0,0,0.35)] backdrop-blur-md"
              data-card-anim-panel
            >
              <DropdownMenuLabel className="px-3 pb-2 pt-1 text-[10px] font-black uppercase tracking-[0.18em] text-white/45">{t("cardAnimations.pick")}</DropdownMenuLabel>
              {moves.map((def) => {
                const picked = locker.equipped === def.id;
                return (
                  <DropdownMenuItem
                    key={def.id}
                    disabled={busy}
                    aria-current={picked ? "true" : undefined}
                    data-card-anim-pick={def.id}
                    onSelect={() => {
                      if (picked && locker.on) return;
                      void save({ animation: def.id, on: true }, (name) => t("cardAnimations.nowOnCard", { name }));
                    }}
                    className={cn("flex min-h-11 items-center gap-2.5 rounded-[12px] px-3 text-white focus:bg-white/10 focus:text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80", picked && "bg-white/[0.08]")}
                  >
                    <RarityDot rarity={def.rarity} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{nameOf(def.id)}</span>
                    <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-white/40">{t(CARD_ANIMATION_RARITY_KEY[def.rarity])}</span>
                    {picked && <Check className="size-4 shrink-0 text-brand-yellow" aria-hidden />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
          <Switch
            id={switchId}
            className="data-[state=unchecked]:bg-white/25"
            checked={locker.on}
            disabled={busy}
            aria-label={t("cardAnimations.animateMyCard")}
            data-card-anim-toggle
            onCheckedChange={(on) => void save({ on }, () => t(on ? "cardAnimations.turnedOn" : "cardAnimations.turnedOff"))}
          />
        </div>
      </div>
      {anyForSale && (
        <Link
          href="/store#card-animations"
          className="mt-1.5 inline-block font-poppins text-[11px] font-semibold text-white/60 underline decoration-white/30 underline-offset-2 transition-colors hover:text-white hover:decoration-white focus-visible:text-white focus-visible:decoration-white focus-visible:outline-none"
          data-card-anim-store
        >
          {t("cardAnimations.getMore")}
        </Link>
      )}
    </div>
  );
}
