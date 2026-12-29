"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { EmoteBubble } from "@/features/emotes/EmoteBubble";
import { EMOTE_SETS, type EmoteSetId } from "@/features/emotes/emotes";
import { GRID, PricePill, SectionHeader } from "@/features/play-redesign/cosmetics/CosmeticControls";
import { SearchItem } from "@/features/store/search/StoreSearchProvider";
import { TOXIC, TOXIC_SHELF, type ToxicItem, type ToxicShelfId } from "./catalog";
import { ToxicClip, useSeen } from "./ToxicClip";
import { SHELF_NOTE, SHELF_TITLE, useToxicText } from "./ToxicContents";
import { ToxicSheet } from "./ToxicSheet";
import { shownItems, useToxicItems, type ToxicItemsState } from "./useToxicItems";

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

/** A set's emotes said one after another. */
function EmoteTurns({ id }: { id: EmoteSetId }) {
  const [box, seen] = useSeen<HTMLSpanElement>();
  const reduce = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const kinds = EMOTE_SETS[id];
  useEffect(() => {
    if (!seen || reduce) return;
    const timer = window.setInterval(() => setAt((n) => n + 1), 1_700);
    return () => window.clearInterval(timer);
  }, [seen, reduce]);
  const kind = kinds[at % kinds.length]!;
  return (
    <span ref={box} className="grid size-full place-items-center overflow-hidden pb-2" style={{ backgroundColor: TOXIC.deep }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={kind} className="block" initial={{ scale: 0.3, rotate: -8 }} animate={{ scale: 1, rotate: -2 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ type: "spring", stiffness: 420, damping: 17 }}>
          <EmoteBubble kind={kind} size={104} compact />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function ToxicCard({ item, state, onOpen }: { item: ToxicItem; state: ToxicItemsState; onOpen: () => void }) {
  const { t } = useLocale();
  const { name, when } = useToxicText()(item);
  const is = state.stateOf(item);
  const [working, setWorking] = useState(false);
  const wear = async () => {
    setWorking(true);
    const ok = await state.wear(item);
    setWorking(false);
    if (ok) toast.success(t("store.equipped", { name }));
  };
  return (
    <div className="relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[16px] border-[3px] sm:rounded-[20px]" style={{ backgroundColor: TOXIC.floor, borderColor: is === "equipped" ? TOXIC.main : `${TOXIC.main}59` }} data-toxic-card={item.slug} data-toxic-state={is}>
      <button type="button" onClick={onOpen} aria-label={name} className="block aspect-[6/5] w-full shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white">
        {item.kind === "emotes" ? <EmoteTurns id={item.id} /> : <ToxicClip id={item.id} className="size-full" />}
      </button>
      <div className="flex flex-1 flex-col gap-2 p-2.5 sm:p-3.5">
        <div className="flex-1">
          <p className="text-[13px] uppercase leading-[1.15] text-white sm:text-[16px]" style={heavy}>{name}</p>
          <p className="mt-1 text-[11px] font-semibold leading-tight text-white/70 sm:text-[13px]">{item.kind === "emotes" ? t("store.toxic.lines", { count: EMOTE_SETS[item.id].length }) : when}</p>
        </div>
        {is === "sale" ? <PricePill price={state.price.get(item.slug) ?? 0} coins={state.signedIn ? state.coins : null} onBuy={onOpen} />
          : is === "owned" && item.kind === "goal" ? (
            <button type="button" disabled={working} onClick={() => void wear()} data-toxic-wear className="h-9 w-full rounded-[16px] text-[12px] uppercase text-black transition-opacity disabled:opacity-60 sm:h-[44px] sm:rounded-[20px] sm:text-[15px]" style={{ ...heavy, backgroundColor: TOXIC.main }}>{t("store.equip")}</button>
          ) : (
            <p className="flex min-h-9 items-center justify-center gap-1.5 text-center text-[11px] uppercase leading-tight sm:min-h-[44px] sm:text-[13px]" style={{ ...heavy, color: TOXIC.main }}>
              <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden />{t(is === "equipped" ? "cosmetics.equipped" : item.kind === "emotes" ? "store.toxic.ready" : "store.toxic.auto")}
            </p>
          )}
      </div>
    </div>
  );
}

/** One shelf of the Toxic Cards: every card plays what it sells while it is on screen. */
export function ToxicSection({ shelf }: { shelf: ToxicShelfId }) {
  const { t } = useLocale();
  const state = useToxicItems();
  const [open, setOpen] = useState<ToxicItem | null>(null);
  const items = shownItems(TOXIC_SHELF[shelf], state);
  if (items.length === 0) return null;
  return (
    <section id={shelf} data-toxic-shelf={shelf}>
      <SectionHeader title={t(SHELF_TITLE[shelf])} subtitle={t(SHELF_NOTE[shelf])} />
      <div className={GRID}>
        {items.map((item) => <SearchItem key={item.slug} section={shelf} itemKey={item.slug}><ToxicCard item={item} state={state} onOpen={() => setOpen(item)} /></SearchItem>)}
      </div>
      <AnimatePresence>{open && <ToxicSheet key={open.slug} item={open} state={state} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
