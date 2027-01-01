import { useLocale } from "@/contexts/LocaleContext";
import { normalizeCountryCode } from "@/lib/geo/countryCode";
import { useGeoEligibility } from "@/lib/geo/useGeoEligibility";
import type { Locale } from "@/lib/i18n/locale-config";
import { useAuthStore } from "@/stores/auth.store";

/** Languages mostly spoken in one football country; the others say nothing about where a player is. */
const LOCALE_COUNTRY: Partial<Record<Locale, string>> = { ka: "GE", tr: "TR", el: "GR", it: "IT", id: "ID", de: "DE" };

/** The player's football country: from the profile, else from where the visit comes from, else from the language. */
export function useHomeCountry(): string | null {
  const { locale } = useLocale();
  const profile = normalizeCountryCode(useAuthStore((state) => state.user?.country))?.toUpperCase() ?? null;
  const visit = useGeoEligibility({ enabled: !profile }).countryCode;
  return profile ?? visit ?? LOCALE_COUNTRY[locale] ?? null;
}
