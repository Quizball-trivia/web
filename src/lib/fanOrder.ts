import { useHomeCountry } from "@/features/onboarding/useHomeCountry";
import { clubs, getClub } from "@/lib/clubs";
import { useAuthStore } from "@/stores/auth.store";

/** Whose something is to one fan: their club's, their country's team's, another club's of their country, or nobody's. */
export type Whose = "club" | "country" | "homeClub" | null;
/** `club`: canonical id; `country`: ISO code. */
export interface Fan { club: string | null; country: string | null }

/** The UK is one country to us: any of its four teams is home. */
const HOME_NATIONS = ["GB-ENG", "GB-SCT", "GB-WLS", "GB-NIR"];
export const isHome = (country: string | null, team: string | null | undefined): boolean =>
  Boolean(country && team) && (team === country || (country === "GB" && HOME_NATIONS.includes(team!)));

const homeClub = (fan: Fan, club: string) => isHome(fan.country, getClub(club)?.countryCode);

export function whoseIs(fan: Fan, owner: { club?: string | null; country?: string | null }): Whose {
  if (owner.club && owner.club === fan.club) return "club";
  if (isHome(fan.country, owner.country)) return "country";
  return owner.club && homeClub(fan, owner.club) ? "homeClub" : null;
}

/**
 * What a fan cares about first, the rest as it was: their club's, their country's, then the other clubs' of their
 * country. For a fan of a club abroad, one from home and one of the club's in turn, so both are on the first row.
 */
export function fanOrder<T>(items: readonly T[], fan: Fan, whose: (item: T) => Whose): T[] {
  const of = (one: Whose) => items.filter((item) => whose(item) === one);
  const club = of("club");
  const home = [...of("country"), ...of("homeClub")];
  const own = fan.club && homeClub(fan, fan.club)
    ? [...club, ...home]
    : Array.from({ length: Math.max(club.length, home.length) }, (_, i) => [...home.slice(i, i + 1), ...club.slice(i, i + 1)]).flat();
  return [...own, ...of(null)];
}

/** The canonical id of the club an account names. Five Turkish clubs are in the registry twice, and by name the hidden copy ("wl-besiktas") is found. */
export function fanClubId(stored: string | null | undefined): string | null {
  const club = getClub(stored);
  return ((club?.hidden && clubs.find((c) => !c.hidden && c.value === club.value)) || club)?.id ?? null;
}

/** Their club, and their country: from the profile, else from where they visit from. */
export function useFan(): Fan {
  const club = useAuthStore((s) => s.user?.favorite_club ?? null);
  return { club: fanClubId(club), country: useHomeCountry() };
}
