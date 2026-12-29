"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { EMOTE_FACE, EMOTE_SETS, EMOTE_TEXT, isEmoteFace, type Emote, type EmoteSetId } from "@/features/emotes/emotes";
import { cn } from "@/lib/utils";

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

/** Every emote of a set, to be read at once: the lines as the bubbles they are sent in, the faces large. `said`: the one that stands out now. */
export function EmoteLines({ id, said, className }: { id: EmoteSetId; said?: Emote; className?: string }) {
  const { t } = useLocale();
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)} data-toxic-lines={id}>
      {EMOTE_SETS[id].map((kind) => (isEmoteFace(kind) ? (
        <span key={kind} role="img" aria-label={t(EMOTE_TEXT[kind])} data-emote={kind} className={cn("px-1 text-4xl leading-none transition-transform duration-300 motion-reduce:transition-none", said === kind && "-translate-y-1 scale-125")}>{EMOTE_FACE[kind]}</span>
      ) : (
        <span key={kind} dir="auto" data-emote={kind} className={cn("rounded-xl px-2.5 py-1.5 text-start text-xs leading-tight text-black transition-colors duration-300 motion-reduce:transition-none", said === kind ? "bg-brand-yellow" : "bg-white")} style={heavy}>{t(EMOTE_TEXT[kind])}</span>
      )))}
    </span>
  );
}
