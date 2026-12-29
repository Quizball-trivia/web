import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { poppins } from "../board.style";

/** The game's name: first part white, second yellow; a line breaks between the two, never inside the second. */
export function Brand({ copy, className, dir }: { copy: BoardCopy; className?: string; dir?: "ltr" | "rtl" }) {
  return <p dir={dir} className={cn("font-black", className)} style={poppins}>{copy.brandA} <span className="whitespace-nowrap">{copy.brandB}</span></p>;
}
