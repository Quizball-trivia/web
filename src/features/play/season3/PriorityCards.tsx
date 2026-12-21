"use client";

import { Users } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";

const title = { fontFamily: "'Poppins', sans-serif", fontWeight: 800 } as const;
const SHELL = "flex h-full w-full items-stretch gap-3 overflow-hidden rounded-[18px] p-4 text-left transition-[filter] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 md:gap-4 md:p-5";
const CTA = "mt-auto inline-flex h-11 min-w-[132px] items-center justify-center gap-1.5 self-start rounded-[10px] px-5 text-[15px] uppercase tracking-wide";

/** "Play with friends": the page's way into a private room (pick the game, invite by code or link). */
export function FriendsCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useLocale();
  return (
    <button type="button" onClick={onOpen} data-play-card="friendly" className={cn(SHELL, "bg-brand-green text-white hover:brightness-110")}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-white/85 md:text-[11px]">{t("playSeason3.badge.friends")}</span>
        <span className="mt-0.5 text-[24px] uppercase leading-[1.02] md:text-[32px]" style={title}>{t("playSeason3.friendsTitle")}</span>
        <span className="mb-3.5 mt-1.5 font-poppins text-[12px] leading-snug text-white/90 md:text-[14px]">{t("playSeason3.friendlyDescription")}</span>
        <span className={cn(CTA, "bg-brand-yellow text-black")} style={title}>{t("playSeason3.createRoom")}</span>
      </span>
      <span className="hidden size-20 shrink-0 items-center justify-center self-center rounded-full bg-black/15 sm:flex md:size-24" aria-hidden>
        <Users className="size-10 md:size-12" strokeWidth={2.2} />
      </span>
    </button>
  );
}
