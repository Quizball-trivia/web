import { cn } from "@/lib/utils";
import { poppins } from "@/features/wordgames/ui";
import type { CardKind } from "./codenames.view";

const DOT: Record<CardKind, string> = { mine: "bg-brand-green", theirs: "bg-brand-blue", neutral: "bg-brand-slate-light", owngoal: "bg-brand-red" };

/** Every word of a finished board with its football meaning and its everyday one. */
export function CodenamesMeanings({ cards }: { cards: ReadonlyArray<{ id: string; word: string; kind: CardKind; football: string; other: string }> }) {
  return (
    <ul data-codenames-meanings className="mt-4 space-y-1.5">
      {cards.map((card) => (
        <li key={card.id} className="flex items-start gap-2 text-xs leading-snug text-white/75">
          <span className={cn("mt-1 size-2 shrink-0 rounded-full", DOT[card.kind])} aria-hidden />
          <span><span className="font-black uppercase text-white" style={poppins}>{card.word}</span> · {card.football} · {card.other}</span>
        </li>
      ))}
    </ul>
  );
}
