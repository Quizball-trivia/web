import { CountryFlag } from "@/components/CountryFlag";
import { cn } from "@/lib/utils";

// Line height inline: cn() drops a leading-* class when the caller passes a text-[size].
const FONT = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1.15 } as const;

/**
 * A store tile's item name, never cut off: it wraps (a long word breaks) and every tile keeps room for two lines, so a
 * one-line name doesn't move its tile's button out of line with its neighbours'. Size and margins come from `className`.
 */
export function TileName({ name, country, className }: { name: string; country?: string; className?: string }) {
  return (
    <div className={cn("flex min-h-[2.3em] w-full items-center justify-center gap-1.5 text-center uppercase text-white", className)} style={FONT} data-tile-name>
      {country && <CountryFlag code={country} className="h-3 w-[18px] shrink-0 overflow-hidden rounded-[2px]" />}
      <span className="min-w-0 text-balance break-words">{name}</span>
    </div>
  );
}
