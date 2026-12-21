"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Check, ChevronRight, Play, Trophy, X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { DAILY_COINS, KIND_LABEL, type ProtoGame } from "../fixtures";
import { KIND_COLOR } from "../InkFinder";
import { poppins } from "../parts";
import { SnippetStage } from "./Snippets";

export const PREVIEW_W = 320;

function Actions({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-1.5", className)}>
      <span className={cn("flex h-10 items-center justify-center gap-1 rounded-[10px] text-[12px] uppercase tracking-wide", game.dailyDone ? "bg-white/[0.07] text-white/60" : "bg-brand-blue text-white")} style={poppins}>
        {game.dailyDone ? <><Check className="size-4" strokeWidth={3} />Daily done</> : <><CoinIcon size={15} />Daily +{DAILY_COINS}</>}
      </span>
      <span className="flex h-10 items-center justify-center gap-1 rounded-[10px] bg-brand-green text-[12px] uppercase tracking-wide text-white" style={poppins}>
        {game.tier ? <Trophy className="size-4" /> : <Play className="size-4 fill-current" />}Ranked
      </span>
    </div>
  );
}

/** Desktop: the enlarged card shown over a game card while the mouse rests on it. `dx` keeps it inside the window. */
export function GamePreview({ game, onOpen, dx }: { game: ProtoGame; onOpen: () => void; dx: number }) {
  const color = KIND_COLOR[game.kind];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}
      style={{ left: dx, width: PREVIEW_W }}
      className="absolute top-[-14px] z-50 cursor-pointer overflow-hidden rounded-[16px] bg-surface-play-card shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      <div className="relative">
        <SnippetStage slug={game.slug} glow={color} />
      </div>
      <div className="p-3">
        <span className="font-poppins text-[9px] font-black uppercase tracking-[0.14em]" style={{ color }}>{KIND_LABEL[game.kind]}</span>
        <h3 className="text-[16px] uppercase leading-tight text-white" style={poppins}>{game.title}</h3>
        <p className="mt-1 line-clamp-2 font-poppins text-[11px] leading-snug text-white/60">{game.description}</p>
        <Actions game={game} className="mt-2.5" />
      </div>
    </motion.div>
  );
}

/** Phones and tablets: tap ▶ on a card to see the same preview in a bottom sheet. */
export function PreviewSheet({ game, onOpen, onClose }: { game: ProtoGame; onOpen: () => void; onClose: () => void }) {
  const color = KIND_COLOR[game.kind];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    // Portal events still bubble through the React tree to the card, so stop them here.
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={`${game.title} preview`}
      onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} onPointerEnter={(e) => e.stopPropagation()}>
      <motion.button type="button" aria-label="Close preview" onClick={onClose} className="absolute inset-0 bg-black/65"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="relative w-full max-w-md overflow-hidden rounded-t-[22px] bg-surface-play-card pb-[max(16px,env(safe-area-inset-bottom))] sm:mb-0 sm:rounded-[22px] sm:pb-4">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-3">
          <div className="min-w-0">
            <span className="font-poppins text-[10px] font-black uppercase tracking-[0.14em]" style={{ color }}>{KIND_LABEL[game.kind]}</span>
            <h3 className="text-[20px] uppercase leading-tight text-white" style={poppins}>{game.title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/80"><X className="size-4" /></button>
        </div>
        <div className="relative mx-4 overflow-hidden rounded-[14px]">
          <SnippetStage slug={game.slug} glow={color} />
        </div>
        <p className="mx-4 mt-3 font-poppins text-[13px] leading-snug text-white/65">{game.description}</p>
        <Actions game={game} className="mx-4 mt-3" />
        <button type="button" onClick={onOpen} className="mx-4 mt-2 flex h-10 w-[calc(100%-2rem)] items-center justify-center gap-1 rounded-[10px] bg-white/[0.07] font-poppins text-[12px] font-bold uppercase tracking-wide text-white/80">
          Game page · table & rules<ChevronRight className="size-4" />
        </button>
      </motion.div>
    </div>,
    document.body,
  );
}

/** Game page: the preview as its own panel. */
export function HowItPlays({ game, className }: { game: ProtoGame; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center gap-1.5 font-poppins text-[10px] font-black uppercase tracking-[0.14em] text-white/55">
        <span className="size-1.5 animate-pulse rounded-full bg-brand-red" />How it plays
      </div>
      <div className="overflow-hidden rounded-[16px] ring-1 ring-white/10">
        <SnippetStage slug={game.slug} glow={KIND_COLOR[game.kind]} />
      </div>
    </div>
  );
}
