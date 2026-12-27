import Image from "next/image";
import { cn } from "@/lib/utils";
import type { PartnerGameId } from "../api/partnerApi.types";

/** The Play page's flat posters; the games without one there are drawn by scripts/art/partner-posters. */
export function PartnerGameArt({ gameId, className, sizes = "(min-width: 1024px) 50vw, 100vw", priority = false }: { gameId: PartnerGameId; className?: string; sizes?: string; priority?: boolean }) {
  const ranked = gameId === "ranked";
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ backgroundColor: ranked ? "#37b209" : "#041a33" }} aria-hidden>
      <Image
        src={ranked ? "/assets/play-redesign/matchday/flat/kick-off.webp" : `/assets/partner/${gameId}.webp`}
        alt=""
        fill
        sizes={sizes}
        preload={priority}
        className={cn(ranked ? "object-cover object-[50%_52%]" : "object-contain")}
      />
    </div>
  );
}
