"use client";

import type { ReactNode } from "react";
import { Check, Play } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { EMOTE_SETS } from "@/features/emotes/emotes";
import { darkArtName, momentCopy } from "@/features/zone-match/dark-arts/names";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { TOXIC_SHELF, TOXIC_SHELF_IDS, clipOf, momentsOf, type ToxicItem, type ToxicShelfId } from "./catalog";
import { EmoteLines } from "./EmoteLines";

export const SHELF_TITLE: Record<ToxicShelfId, MessageKey> = { "toxic-celebrations": "cosmetics.celebrationsTitle", "toxic-emotes": "emotes.title" };
export const SHELF_NOTE: Record<ToxicShelfId, MessageKey> = { "toxic-celebrations": "store.toxic.celebrationsSub", "toxic-emotes": "store.toxic.emotesSub" };

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

/** What an item of the Toxic Cards is called, and when it plays. */
export function useToxicText() {
  const { t, locale } = useLocale();
  return (item: ToxicItem): { name: string; when: string } => (item.kind === "emotes"
    ? { name: t(`store.toxic.set.${item.id}` as MessageKey), when: "" }
    : { name: darkArtName(item.id, locale) ?? item.id,
      when: [...(item.moment ? [] : [t("store.toxic.onGoal")]), ...momentsOf(item.id).map((moment) => momentCopy(locale).moments[moment])].join(" · ") });
}

/** A celebration's picture: a still of the game. Fills its box. */
function Still({ item }: { item: ToxicItem }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small still of the game.
  return <img src={clipOf(item.id).still} alt="" draggable={false} loading="lazy" className="size-full object-cover" />;
}

/** Everything in the pack by where it is used, the celebrations as pictures and the emotes in full: a tap plays one on the stage above. `mine`: what the buyer has already. */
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
            <p className="flex items-baseline gap-2 text-sm leading-tight text-white" style={heavy}>{t(SHELF_TITLE[shelf])}<span className="text-xs text-white/70">{items.reduce((n, item) => n + (item.kind === "emotes" ? EMOTE_SETS[item.id].length : 1), 0)}</span></p>
            <ul className={cn("mt-2 grid gap-2", shelf === "toxic-emotes" ? "grid-cols-1" : "grid-cols-4")}>
              {items.map((item) => {
                const { name, when } = text(item);
                const on = shown === item.slug;
                const has = mine?.has(item.slug) === true;
                if (item.kind === "emotes") {
                  return (
                    <li key={item.slug} className="min-w-0">
                      <button type="button" onClick={() => onPick(item)} aria-pressed={on} data-toxic-item={item.slug}
                        className={cn("block w-full rounded-xl border-2 bg-line/30 p-3 text-start transition-colors focus-visible:border-white focus-visible:outline-none", on ? "border-toxic" : "border-line")}>
                        <span className="flex items-baseline gap-2 text-sm leading-tight text-white" style={heavy}>{name}
                          {has && <span className="ms-auto text-xs text-brand-yellow" data-owned-note>{t("store.owned")}</span>}</span>
                        <EmoteLines id={item.id} className="mt-2" />
                      </button>
                    </li>
                  );
                }
                return (
                  <li key={item.slug} className="min-w-0">
                    <button type="button" onClick={() => onPick(item)} aria-pressed={on} title={when ? `${name} · ${when}` : name} data-toxic-item={item.slug}
                      className="group block w-full text-center focus-visible:outline-none">
                      <span className={cn("relative block aspect-square overflow-hidden rounded-xl border-2 transition-colors group-focus-visible:border-white", on ? "border-toxic" : "border-line group-hover:border-line")}>
                        <Still item={item} />
                        {!on && !has && <span className="absolute bottom-1 end-1 grid size-5 place-items-center rounded-full bg-black/60 text-white"><Play className="size-2.5 fill-current" aria-hidden /></span>}
                        {picked === item.slug && <span className="absolute bottom-1 end-1 grid size-5 place-items-center rounded-full bg-toxic text-black"><Check className="size-3.5" strokeWidth={4} aria-hidden /></span>}
                        {has && <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-xs leading-tight text-brand-yellow" style={heavy} data-owned-note>{t("store.owned")}</span>}
                      </span>
                      <span className="mt-1 block text-xs font-semibold leading-[1.15] text-white [overflow-wrap:anywhere] sm:text-xs">{name}</span>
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
