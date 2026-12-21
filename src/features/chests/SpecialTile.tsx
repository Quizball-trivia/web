import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { RARITY_COLOR } from "./chests";

/** The secret legendary tier: a gold tile with a star and a question mark, never the item itself. */
export function SpecialMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative flex items-center justify-center", className)} aria-hidden>
      <Star className="size-[62%] fill-current" style={{ color: RARITY_COLOR.legendary }} strokeWidth={1.5} />
      <span className="absolute font-poppins text-[0.9em] font-black" style={{ fontSize: "inherit", color: "#3A2A00" }}>?</span>
    </span>
  );
}
