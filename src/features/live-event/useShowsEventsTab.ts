import { useLocale } from '@/contexts/LocaleContext';
import { useGeoEligibility } from '@/lib/geo/useGeoEligibility';

/**
 * Whether the menu has the Events tab: every day of the week, for the people ორშაბათობა is for (located in Georgia, or
 * using the app in Georgian). Between shows the page has the next night's date and the past winners. Same audience as
 * useOrshabatobaAudience; this one reads no search params, so the shell can use it on static pages. False until known.
 */
export function useShowsEventsTab(): boolean {
  const { locale } = useLocale();
  const georgian = locale === 'ka';
  const geo = useGeoEligibility({ enabled: !georgian });
  return georgian || geo.isGeorgia;
}
