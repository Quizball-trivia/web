"use client";

import type { ReactNode } from "react";
import { Check, Clock3, Users } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { SnippetStage, hasSnippet } from "@/features/play-redesign/v2/Snippets";
import { KIND_COLOR } from "./gameKinds";
import { CardBadges, useCardPlay, type CardEnv } from "./Season3Card";
import type { Season3Card } from "./season3Cards";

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

/** The one daily challenge the page puts forward (Sky Shot); the streak line sits under it (`children`). */
export function DailyChallengeCard({ card, env, children }: { card: Season3Card | null; env: CardEnv; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2" data-play-section="daily-challenge">
      {card && <DailyCard card={card} env={env} />}
      {children}
    </div>
  );
}

function DailyCard({ card, env }: { card: Season3Card; env: CardEnv }) {
  const { t } = useLocale();
  const play = useCardPlay(card, env);
  const done = card.dailyDone;
  return (
    <button type="button" onClick={play ?? undefined} disabled={!play} data-play-card={card.slug}
      className={cn(SHELL, "flex-1 bg-brand-yellow text-black hover:brightness-105 disabled:cursor-default disabled:hover:brightness-100")}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-black/75 md:text-[11px]">{t("playSeason3.dailyChallenge")}</span>
        <span className="mt-0.5 text-[24px] uppercase leading-[1.02] md:text-[32px]" style={title}>{card.title}</span>
        <span className="mt-1.5 line-clamp-2 font-poppins text-[12px] leading-snug text-black/80 md:text-[14px]">{card.description}</span>
        <CardBadges card={card} env={env} tone="dark" className="mb-3.5 mt-2" />
        <span className={cn(CTA, done ? "bg-black/15 text-black" : "bg-black text-white")} style={title}>
          {done ? <><Check className="size-4" strokeWidth={3} />{t("playSeason3.dailyDone")}</> : t("playSeason3.play")}
        </span>
        {done && env.unlockLabel && (
          <span className="mt-1.5 inline-flex items-center gap-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-black/75">
            <Clock3 className="size-3" />{t("play.unlocksIn", { time: env.unlockLabel })}
          </span>
        )}
      </span>
      {/* A still of the game where it has a preview (Sky Shot has no icon art), its art otherwise. Hidden while the card is one of two narrow columns. */}
      {hasSnippet(card.slug)
        ? <SnippetStage slug={card.slug} glow={KIND_COLOR[card.kind]} frame="still" className="hidden aspect-[16/10] w-40 shrink-0 self-center overflow-hidden rounded-[14px] sm:block md:hidden xl:block xl:w-52" />
        : <ArtPanel slug={card.slug} className="hidden size-20 shrink-0 self-center overflow-hidden rounded-[14px] sm:block md:size-28" artClassName="size-[80%]" sizes="112px" />}
    </button>
  );
}
