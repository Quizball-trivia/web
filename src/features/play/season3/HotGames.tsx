"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Flame, Play, Star } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { SnippetStage } from "@/features/play-redesign/v2/Snippets";
import { useCardTone } from "./cardArt";
import { KIND_COLOR } from "./gameKinds";
import { PreviewSheet, showsSnapshot, useCardPlay, type CardEnv } from "./Season3Card";
import type { Season3Card } from "./season3Cards";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
/** How many of the hot games the row shows: the most played ones. */
export { HOT_ROW_SIZE } from "../playCatalog";

function HotCard({ card, env, rank }: { card: Season3Card; env: CardEnv; rank: number }) {
  const { t } = useLocale();
  const play = useCardPlay(card, env);
  const fav = env.favs.includes(card.slug);
  const snapshot = showsSnapshot(card, env);
  const blue = useCardTone() === "blue";
  const badge = card.isNew ? { text: t("play.newBadge"), tone: "bg-brand-red" } : rank === 0 ? { text: t("playSeason3.trending"), tone: "bg-brand-red" } : null;
  // Mouse: rest on the card and its picture turns into the game being played. Touch: ▶ Preview opens the sheet.
  const [playing, setPlaying] = useState(false);
  const [sheet, setSheet] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const enter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPlaying(true), 380);
  };
  const leave = () => { window.clearTimeout(timer.current); setPlaying(false); };
  return (
    <div className="relative w-[72%] shrink-0 snap-start sm:w-[44%] md:w-auto" data-play-hot={card.slug} onPointerEnter={enter} onPointerLeave={leave}>
      <button type="button" onClick={play ?? undefined} disabled={!play} aria-label={card.title}
        className={cn("flex h-full w-full flex-col overflow-hidden rounded-[18px] bg-surface-deep text-center ring-1 ring-white/[0.08] transition-colors hover:bg-surface-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-default", blue && "bg-brand-blue hover:bg-brand-blue-soft/90")}>
        <span className="relative block aspect-[16/10] w-full overflow-hidden">
          {snapshot
            ? <span className="absolute inset-0 flex items-center"><SnippetStage slug={card.slug} glow={KIND_COLOR[card.kind]} frame="still" /></span>
            : <ArtPanel slug={card.slug} className="absolute inset-0 size-full" artClassName="size-[72%]" sizes="(min-width: 768px) 280px, 260px" />}
          <AnimatePresence>
            {playing && (
              <motion.span key="clip" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
                className="absolute inset-0 flex items-center bg-surface-deep" data-play-preview={card.slug}>
                <SnippetStage slug={card.slug} glow={KIND_COLOR[card.kind]} frame={snapshot ? "resume" : undefined} />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <div className="flex flex-1 flex-col items-center px-4 pb-4 pt-3">
          <h3 className="line-clamp-2 text-[19px] uppercase leading-[1.08] text-white md:text-[22px]" style={poppins}>{card.title}</h3>
          <p className={cn("mt-1.5 line-clamp-3 font-poppins text-[12px] leading-snug md:text-[13px]", blue ? "text-white/85" : "text-white/60")}>{card.description}</p>
          <span className={cn("mt-auto inline-flex h-10 min-w-[112px] items-center justify-center gap-1.5 rounded-[10px] px-6 pt-0 text-[15px] uppercase tracking-wide",
            play ? "bg-brand-yellow text-black" : "bg-white/[0.08] text-white/60")} style={{ ...poppins, marginTop: 14 }}>
            {card.dailyDone && !play ? <><Check className="size-4" strokeWidth={3} />{t("play.completed")}</> : t("playSeason3.play")}
          </span>
        </div>
      </button>
      {badge && (
        <span className={cn("pointer-events-none absolute left-2.5 top-2.5 rounded-[6px] px-2 py-0.5 font-poppins text-[10px] font-black uppercase tracking-wide text-white", badge.tone)}>{badge.text}</span>
      )}
      {/* Touch only, on the picture's bottom-left corner, like the other game cards. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[16/10]">
        <button type="button" aria-label={t("playSeason3.previewOf", { title: card.title })} onClick={() => setSheet(true)} data-play-preview-open={card.slug}
          className={cn("pointer-events-auto absolute bottom-2 left-2 z-10 hidden h-7 items-center gap-1 rounded-full bg-black/60 font-poppins text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm [@media(hover:none)]:inline-flex",
            snapshot ? "w-7 justify-center" : "pl-2 pr-2.5")}>
          <Play className="size-3 fill-current" />{!snapshot && t("playSeason3.preview")}
        </button>
      </div>
      <AnimatePresence>
        {sheet && <PreviewSheet card={card} onPlay={play && ((event) => { setSheet(false); play(event); })} onClose={() => setSheet(false)} unlockLabel={env.unlockLabel} resume={snapshot} />}
      </AnimatePresence>
      <button type="button" aria-pressed={fav} aria-label={t(fav ? "playSeason3.unpin" : "playSeason3.pin", { title: card.title })}
        onClick={() => env.onToggleFav(card.slug)}
        className={cn("absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-full bg-black/30 backdrop-blur-sm transition-colors", fav ? "text-brand-yellow" : "text-white/80 hover:text-white")}>
        <Star className={cn("size-[18px]", fav && "fill-current")} />
      </button>
    </div>
  );
}

/** The Season 3 "Hot games" row: the most played of the hot games, biggest cards on the page. */
export function HotGames({ cards, env }: { cards: Season3Card[]; env: CardEnv }) {
  const { t } = useLocale();
  if (cards.length === 0) return null;
  return (
    <section data-play-section="hot">
      <h2 className="mb-2.5 flex items-center gap-2 text-[15px] uppercase text-white md:text-lg" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600 }}>
        <Flame className="size-5 fill-brand-orange text-brand-orange" />{t("playSeason3.hotGames")}
      </h2>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
        {cards.map((card, index) => <HotCard key={card.slug} card={card} env={env} rank={index} />)}
      </div>
    </section>
  );
}
