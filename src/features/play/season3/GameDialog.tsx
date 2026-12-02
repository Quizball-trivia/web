"use client";

import type { ReactNode } from "react";
import { ChevronRight, Swords, Users, X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { useRankedProfile, useUserRanks } from "@/lib/queries/ranked.queries";
import { cn } from "@/lib/utils";
import { getNextTierBand, getRankedTierProgress } from "@/utils/rankedTier";
import { getTierVisual } from "@/utils/tierVisuals";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { KIND_COLOR, KIND_LABEL_KEY, kindOf } from "./gameKinds";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

type RankedProfileData = ReturnType<typeof useRankedProfile>["data"];

/** Your rank in the game: tier, RP, progress to the next tier and world position (members), or how to get one. */
function RankStrip() {
  const isGuest = useIsGuest();
  const { data: profile } = useRankedProfile({ enabled: !isGuest });
  const { data: ranks } = useUserRanks({ enabled: !isGuest });
  return <RankStripView isGuest={isGuest} profile={profile} world={ranks?.globalRank?.rank ?? null} />;
}

/** The rank strip drawn from data (the dev storyboard passes fixture profiles). */
export function RankStripView({ isGuest, profile, world }: { isGuest: boolean; profile: RankedProfileData; world: number | null }) {
  const { t } = useLocale();
  const tierLabel = useTierLabel();
  const box = "rounded-[12px] bg-white/[0.06] px-3 py-2.5";
  if (isGuest) return <div className={cn(box, "font-poppins text-[12px] font-semibold text-white/70")}>{t("playSeason3.dialog.guest")}</div>;
  if (!profile) return <div className={cn(box, "h-[62px] animate-pulse")} aria-hidden />;
  if (profile.placementStatus !== "placed") {
    const left = Math.max(1, (profile.placementRequired ?? 3) - (profile.placementPlayed ?? 0));
    return <div className={cn(box, "font-poppins text-[12px] font-semibold text-white/70")}>{t("playSeason3.dialog.placement", { n: String(left) })}</div>;
  }
  const progress = getRankedTierProgress(profile.rp);
  const next = getNextTierBand(profile.rp);
  const { Icon, color } = getTierVisual(profile.tier);
  return (
    <div className={box} data-game-dialog-rank>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-poppins text-[12px] font-bold uppercase text-white">
          <Icon weight="fill" className={cn("size-4", color)} />{tierLabel(profile.tier)}
        </span>
        {world != null && <span className="font-poppins text-[11px] font-black tabular-nums text-white/80">{t("playSeason3.dialog.world", { rank: world.toLocaleString() })}</span>}
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${progress.progress}%` }} /></div>
      <div className="mt-1 flex justify-between gap-2 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/55">
        <span className="tabular-nums">{profile.rp.toLocaleString()} RP</span>
        <span>{next && progress.pointsToNext != null ? t("playSeason3.dialog.rpToNext", { rp: progress.pointsToNext.toLocaleString(), tier: tierLabel(next.tier) }) : t("playSeason3.dialog.topTier")}</span>
      </div>
    </div>
  );
}

export interface GameDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  title: string;
  description: string;
  onFindOpponent: () => void;
  onPlayFriend: () => void;
  onHowToPlay: () => void;
  onTable: () => void;
  /** Replaces the live rank strip (dev storyboard fixtures). */
  rankStrip?: ReactNode;
}

/** Season 3 game dialog ("Clean card"): art, title, your rank, one big button, then the other ways to play. */
export function GameDialog({ isOpen, onOpenChange, slug, title, description, onFindOpponent, onPlayFriend, onHowToPlay, onTable, rankStrip }: GameDialogProps) {
  const { t } = useLocale();
  const kind = kindOf(slug);
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="!flex w-[92vw] max-w-[440px] flex-col !gap-0 overflow-hidden rounded-[22px] border-0 bg-surface-deep p-0 ring-1 ring-white/10 [&>button]:hidden" data-game-dialog={slug}>
        <div className="relative">
          <ArtPanel slug={slug} className="aspect-[16/8] w-full" artClassName="size-[62%]" sizes="440px" />
          <button type="button" aria-label={t("common.close")} onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-5">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: KIND_COLOR[kind] }}>{t(KIND_LABEL_KEY[kind])}</span>
          <DialogTitle className="mt-1 text-[28px] uppercase leading-none text-white" style={poppins}>{title}</DialogTitle>
          <DialogDescription className="mt-2 font-poppins text-[13px] leading-snug text-white/65">{description}</DialogDescription>
          <div className="mt-4">{rankStrip ?? <RankStrip />}</div>
          <button type="button" onClick={onFindOpponent} data-game-dialog-find
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-brand-yellow text-[15px] uppercase tracking-wide text-black transition-[filter] hover:brightness-105" style={poppins}>
            <Swords className="size-5" />{t("playSeason3.dialog.findOpponent")}
          </button>
          <button type="button" onClick={onPlayFriend} data-game-dialog-friend
            className="mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-[12px] bg-white/[0.08] text-[12px] uppercase tracking-wide text-white transition-colors hover:bg-white/[0.12]" style={poppins}>
            <Users className="size-4" />{t("playSeason3.dialog.playFriend")}
          </button>
          <div className="mt-4 flex justify-center gap-6 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50">
            <button type="button" onClick={onHowToPlay} className="hover:text-white" data-game-dialog-training>{t("playSeason3.dialog.howToPlay")}</button>
            <button type="button" onClick={onTable} className="inline-flex items-center hover:text-white">{t("playSeason3.dialog.table")}<ChevronRight className="size-3.5" /></button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
