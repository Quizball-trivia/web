import { cn } from "@/lib/utils";
import { gameBrief } from "./brief.copy";

/** A two-player game's length and key rules, for the screens before its first round. */
export function GameBrief({ game, locale, className }: { game: string; locale: string; className?: string }) {
  const lines = gameBrief(game, locale);
  if (lines.length === 0) return null;
  return (
    <ul data-game-brief={game} className={cn("mx-auto w-full max-w-sm space-y-1.5 text-left", className)}>
      {lines.map((line) => <li key={line} className="flex gap-2.5 text-sm leading-snug text-white/80"><span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-green" />{line}</li>)}
    </ul>
  );
}
