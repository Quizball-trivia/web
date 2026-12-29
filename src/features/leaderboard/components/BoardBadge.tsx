import { Shield } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { useLocale } from "@/contexts/LocaleContext";
import { useBoardClub } from "@/hooks/useClub";
import { useClubNames } from "@/hooks/useClubNames";
import { cn } from "@/lib/utils";
import { countryLabel } from "../boards";
import { CrestDisc } from "@/components/shared/CrestDisc";

interface BoardBadgeProps {
  kind: "country" | "club";
  value: string;
  className?: string;
}

/** Flag or crest for a country/club board key. */
export function BoardBadge({ kind, value, className }: BoardBadgeProps) {
  const club = useBoardClub(kind === "club" ? value : null);
  if (kind === "country") {
    return <CountryFlag code={value} className={cn("rounded-[2px] text-[20px]", className)} />;
  }
  if (!club) return <Shield className={cn("size-6 text-white/40", className)} aria-hidden />;
  return <CrestDisc src={club.logo} className={cn("size-7", className)} />;
}

/** Names a board's country or club in the player's language. `kind`: which board is open; null or "global" when none. */
export function useBoardName(kind: "country" | "club" | "global" | null): (kind: "country" | "club", value: string) => string {
  const { locale } = useLocale();
  const clubName = useClubNames(kind === "club");
  return (of, value) => (of === "country" ? countryLabel(value, locale) : clubName(value));
}
