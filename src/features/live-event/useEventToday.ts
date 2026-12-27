import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { useGeoEligibility } from '@/lib/geo/useGeoEligibility';
import { useOrshabatobaHistory } from './useOrshabatobaHistory';

/** A show starts at 22:00 and runs past midnight: its day lasts until 06:00 the next morning, results included. */
const DAY_ENDS_HOURS = 6;

/** The Georgian date whose show night this moment belongs to, as YYYY-MM-DD. */
function showDay(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tbilisi' }).format(Date.now() - DAY_ENDS_HOURS * 3_600_000);
}

/** The show day now, kept right on a page left open: the tab comes and goes without a reload. */
function useShowDay(): string {
  const [day, setDay] = useState(showDay);
  useEffect(() => {
    const id = setInterval(() => setDay(showDay()), 60_000);
    return () => clearInterval(id);
  }, []);
  return day;
}

/**
 * Whether the Events tab has something behind it today: a ორშაბათობა night, for the people the show is for (see
 * useOrshabatobaAudience; this one reads no search params, so the shell can use it on static pages). False until known.
 * Shows are only ever on a Monday, so nothing is asked on the other days.
 */
export function useEventToday(): boolean {
  const { locale } = useLocale();
  const day = useShowDay();
  const monday = new Date(`${day}T00:00:00Z`).getUTCDay() === 1;
  const geo = useGeoEligibility({ enabled: monday && locale !== 'ka' });
  const audience = monday && (locale === 'ka' || geo.isGeorgia);
  const { data } = useOrshabatobaHistory({ enabled: audience });
  // `next` moves on when tonight's show ends; its results then lead the past nights.
  return audience && (data?.next.event_date === day || data?.editions[0]?.event_date === day);
}
