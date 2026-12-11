import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { poppins } from "../board.style";

/** The game's name: first word white, second yellow. */
export function Brand({ copy, className }: { copy: BoardCopy; className?: string }) {
  return <p className={cn("font-black uppercase tracking-tight", className)} style={poppins}>{copy.brandA} <span className="text-brand-yellow">{copy.brandB}</span></p>;
}
