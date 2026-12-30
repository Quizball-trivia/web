"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { EMOTE_SETS, type EmoteSetId } from "@/features/emotes/emotes";
import { GRID, SectionHeader } from "@/features/play-redesign/cosmetics/CosmeticControls";
import { SearchItem } from "@/features/store/search/StoreSearchProvider";
import { cn } from "@/lib/utils";
import { TOXIC, TOXIC_SHELF, type ToxicItem, type ToxicShelfId } from "./catalog";
import { EmoteLines } from "./EmoteLines";
import { ToxicClip, useSeen } from "./ToxicClip";
import { SHELF_NOTE, SHELF_TITLE, useToxicText } from "./ToxicContents";
import { ToxicPackButton } from "./ToxicPackButton";
import { ToxicSheet } from "./ToxicSheet";
import { shownItems, useToxicItems, type ToxicItemsState } from "./useToxicItems";

/** The emote sets are wider than the clips: every line in them is there to be read. */
const EMOTE_GRID = "grid gap-2.5 sm:gap-4 lg:grid-cols-2";
const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

/** All of a set's emotes, one after another standing out while they are on screen. */
function EmoteTurns({ id }: { id: EmoteSetId }) {
  const [box, seen] = useSeen<HTMLSpanElement>();
  const reduce = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const kinds = EMOTE_SETS[id];
  const turning = seen && !reduce;
  useEffect(() => {
    if (!turning) return;
    const timer = window.setInterval(() => setAt((n) => n + 1), 1_700);
    return () => window.clearInterval(timer);
  }, [turning]);
  return (
    <span ref={box} className="flex size-full items-center justify-center p-3 sm:p-4" style={{ backgroundColor: TOXIC.deep }}>
      <EmoteLines id={id} said={turning ? kinds[at % kinds.length] : undefined} className="justify-center" />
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
    <div className="relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-xl border-[3px] sm:rounded-xl" style={{ backgroundColor: TOXIC.floor, borderColor: is === "equipped" ? TOXIC.main : "transparent" }} data-toxic-card={item.slug} data-toxic-state={is}>
      <button type="button" onClick={onOpen} aria-label={name} className={cn("block w-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white", item.kind === "emotes" ? "flex-1" : "aspect-[6/5] shrink-0")}>
        {item.kind === "emotes" ? <EmoteTurns id={item.id} /> : <ToxicClip id={item.id} className="size-full" />}
      </button>
      <div className={cn("flex flex-col gap-2 p-2.5 sm:p-3.5", item.kind !== "emotes" && "flex-1")}>
        <div className="flex-1">
          <p className="text-sm leading-[1.15] text-white sm:text-base" style={heavy}>{name}</p>
          <p className="mt-1 text-xs font-semibold leading-tight text-white/70 sm:text-sm">{item.kind === "emotes" ? t("store.toxic.lines", { count: EMOTE_SETS[item.id].length }) : when}</p>
        </div>
        {is === "sale" ? <ToxicPackButton className="min-h-10 bg-raised text-xs text-white sm:min-h-12 sm:text-base" />
          : is === "owned" && item.kind === "goal" ? (
            <button type="button" disabled={working} onClick={() => void wear()} data-toxic-wear className="h-9 w-full rounded-xl text-xs text-black transition-opacity disabled:opacity-60 sm:h-[44px] sm:rounded-xl sm:text-base" style={{ ...heavy, backgroundColor: TOXIC.main }}>{t("store.equip")}</button>
          ) : (
            <p className="flex min-h-9 items-center justify-center gap-1.5 text-center text-xs leading-tight sm:min-h-[44px] sm:text-sm" style={{ ...heavy, color: TOXIC.main }}>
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
      <div className={shelf === "toxic-emotes" ? EMOTE_GRID : GRID}>
        {items.map((item) => <SearchItem key={item.slug} section={shelf} itemKey={item.slug}><ToxicCard item={item} state={state} onOpen={() => setOpen(item)} /></SearchItem>)}
      </div>
      <AnimatePresence>{open && <ToxicSheet key={open.slug} item={open} state={state} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
