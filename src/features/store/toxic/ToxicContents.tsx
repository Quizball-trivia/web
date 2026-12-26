"use client";

import type { ReactNode } from "react";
import { Check, Play } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { darkArtName, momentCopy } from "@/features/zone-match/dark-arts/names";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { TOXIC_SHELF, TOXIC_SHELF_IDS, clipOf, type ToxicItem, type ToxicShelfId } from "./catalog";
import { EmoteSetIcon } from "./EmoteSetIcon";

export const SHELF_TITLE: Record<ToxicShelfId, MessageKey> = { "toxic-celebrations": "cosmetics.celebrationsTitle", "toxic-emotes": "emotes.title" };
export const SHELF_NOTE: Record<ToxicShelfId, MessageKey> = { "toxic-celebrations": "store.toxic.celebrationsSub", "toxic-emotes": "store.toxic.emotesSub" };

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

/** What an item of the Toxic Cards is called, and when it plays. */
export function useToxicText() {
  const { t, locale } = useLocale();
  return (item: ToxicItem): { name: string; when: string } => (item.kind === "emotes"
    ? { name: t(`store.toxic.set.${item.id}` as MessageKey), when: "" }
    : { name: darkArtName(item.id, locale) ?? item.id, // (A goal celebration plays for a won Tic Tac Toe board too.)
      when: item.moment ? momentCopy(locale).moments[item.moment] : `${t("store.toxic.onGoal")} · ${momentCopy(locale).moments.gridWon}` });
}

/** The picture of an item: a still of the game, or the set's bubble. Fills its box. */
function Still({ item }: { item: ToxicItem }) {
  if (item.kind === "emotes") return <span className="grid size-full place-items-center bg-toxic-deep"><EmoteSetIcon id={item.id} size={54} /></span>;
  // eslint-disable-next-line @next/next/no-img-element -- a small still of the game.
  return <img src={clipOf(item.id).still} alt="" draggable={false} loading="lazy" className="size-full object-cover" />;
}

/** Everything in the pack by where it is used, as pictures: a tap plays one on the stage above. `mine`: what the buyer has already. */
export function ToxicContents({ slugs, mine, shown, picked, onPick, only }: {
  /** Which of them (the ones a purchase gave); all when left out. */
  slugs?: ReadonlySet<string>;
  mine?: ReadonlySet<string>;
  shown?: string | null;
  /** The one that plays after a goal now. */
  picked?: string | null;
  onPick: (item: ToxicItem) => void;
  only?: readonly ToxicShelfId[];
}) {
  const { t } = useLocale();
  const text = useToxicText();
  return (
    <div className="space-y-5" data-toxic-contents>
      {(only ?? TOXIC_SHELF_IDS).map((shelf): ReactNode => {
        const items = TOXIC_SHELF[shelf].filter((item) => !slugs || slugs.has(item.slug));
        if (items.length === 0) return null;
        return (
          <div key={shelf}>
            <p className="flex items-baseline gap-2 text-[14px] uppercase leading-tight text-white" style={heavy}>{t(SHELF_TITLE[shelf])}<span className="text-[12px] text-white/55">{items.length}</span></p>
            <ul className={"mt-2 grid grid-cols-4 gap-2"}>
              {items.map((item) => {
                const { name, when } = text(item);
                const on = shown === item.slug;
                const has = mine?.has(item.slug) === true;
                return (
                  <li key={item.slug} className="min-w-0">
                    <button type="button" onClick={() => onPick(item)} aria-pressed={on} title={when ? `${name} · ${when}` : name} data-toxic-item={item.slug}
                      className="group block w-full text-center focus-visible:outline-none">
                      <span className={cn("relative block aspect-square overflow-hidden rounded-[12px] border-2 transition-colors group-focus-visible:border-white", on ? "border-toxic" : "border-white/10 group-hover:border-white/40")}>
                        <Still item={item} />
                        {!on && !has && <span className="absolute bottom-1 end-1 grid size-5 place-items-center rounded-full bg-black/60 text-white"><Play className="size-2.5 fill-current" aria-hidden /></span>}
                        {picked === item.slug && <span className="absolute bottom-1 end-1 grid size-5 place-items-center rounded-full bg-toxic text-black"><Check className="size-3.5" strokeWidth={4} aria-hidden /></span>}
                        {has && <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-[9px] uppercase leading-tight text-brand-yellow" style={heavy} data-owned-note>{t("store.owned")}</span>}
                      </span>
                      <span className="mt-1 block text-[10px] font-semibold leading-[1.15] text-white/85 [overflow-wrap:anywhere] sm:text-[11px]">{name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
