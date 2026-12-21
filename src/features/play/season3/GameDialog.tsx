"use client";

import type { ReactNode } from "react";
import { ChevronRight, Swords, Users, X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { GameSnapshot } from "./GameSnapshot";
import { KIND_LABEL_COLOR, KIND_LABEL_KEY, kindOf } from "./gameKinds";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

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
          <GameSnapshot slug={slug} aspect={2} className="w-full" artClassName="size-[62%]" sizes="440px" />
          <button type="button" aria-label={t("common.close")} onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-5">
          <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: KIND_LABEL_COLOR }}>{t(KIND_LABEL_KEY[kind])}</span>
          <DialogTitle className="mt-1 text-[28px] uppercase leading-none text-white" style={poppins}>{title}</DialogTitle>
          <DialogDescription className="mt-2 font-poppins text-[13px] leading-snug text-white/65">{description}</DialogDescription>
          {rankStrip && <div className="mt-4">{rankStrip}</div>}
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
