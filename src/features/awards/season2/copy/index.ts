'use client';

/**
 * Season awards text in the player's language (their app language), with numbers, dates, countries and game names
 * in that language's formats. Game names come from the identity copy (flair/copy), which is already in every locale.
 */
import { useMemo } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { Locale } from '@/lib/i18n/locale-config';
import { FLAIR_COPY, fill } from '@/features/flair/copy';
import { countryLabel } from '@/features/leaderboard/boards';
import { de } from './de';
import { el } from './el';
import { en, type SeasonCopy } from './en';
import { es } from './es';
import { fr } from './fr';
import { ka } from './ka';
import { pt } from './pt';
import { ru } from './ru';
import { tr } from './tr';

export const SEASON_COPY: Record<Locale, SeasonCopy> = { en, ka, es, tr, ru, pt, de, fr, el };
export { fill };

/** Activity modes and cup games → the identity copy's game keys. */
const GAME_KEY: Record<string, string> = {
  quiz_match: 'zone_match', ranked: 'zone_match', friendly: 'zone_match', tic_tac_toe: 'football_grid', football_grid: 'football_grid',
  football_draft: 'draft', draft: 'draft', played_for_both: 'shared_player', shared_player: 'shared_player', minesweeper: 'buscaminas',
  buscaminas: 'buscaminas', what_minute: 'minuto', minuto: 'minuto', darts_501: 'darts501', darts501: 'darts501', closest_wins: 'aproximado',
  aproximado: 'aproximado', clues: 'pistas', pistas: 'pistas', connections: 'conexiones', conexiones: 'conexiones', horserace: 'football_race',
  football_race: 'football_race', daily_classics: 'daily_challenges', grid_daily: 'grid_daily',
};
/** Classic daily types (daily:<type>) → the app's daily game names (messages dailyGames.*). */
const DAILY_KEY: Record<string, string> = { true_false: 'trueOrFalse' };
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/**
 * Chrome ships no Georgian date or number data (Intl falls back to English: "Aug 16", "Tuesday", "05:00 PM"), so
 * Georgian is formatted here: day + month, the weekday, 24-hour time, a space between thousands.
 */
const KA = {
  monthsShort: ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'],
  months: ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'],
  weekdays: ['ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი', 'კვირა'],
};
/** Georgian country names (Chrome has none): the countries our players come from; others fall back to Intl. */
const KA_COUNTRIES: Record<string, string> = {
  GE: 'საქართველო', AR: 'არგენტინა', ES: 'ესპანეთი', BR: 'ბრაზილია', TR: 'თურქეთი', CO: 'კოლუმბია', MX: 'მექსიკა', CL: 'ჩილე',
  PE: 'პერუ', US: 'აშშ', UY: 'ურუგვაი', EC: 'ეკვადორი', VE: 'ვენესუელა', GT: 'გვატემალა', PY: 'პარაგვაი', BO: 'ბოლივია',
  GR: 'საბერძნეთი', PT: 'პორტუგალია', RO: 'რუმინეთი', IN: 'ინდოეთი', DE: 'გერმანია', IT: 'იტალია', FR: 'საფრანგეთი',
  GB: 'გაერთიანებული სამეფო', RU: 'რუსეთი', UA: 'უკრაინა', AZ: 'აზერბაიჯანი', AM: 'სომხეთი', NL: 'ნიდერლანდები',
  BE: 'ბელგია', PL: 'პოლონეთი', HK: 'ჰონკონგი', UZ: 'უზბეკეთი', KZ: 'ყაზახეთი', IL: 'ისრაელი', CA: 'კანადა',
  AU: 'ავსტრალია', NG: 'ნიგერია', EG: 'ეგვიპტე', MA: 'მაროკო', SA: 'საუდის არაბეთი', AE: 'არაბთა გაერთიანებული საამიროები',
};

const supported = (locale: string) => {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([locale]).length > 0 && Intl.NumberFormat.supportedLocalesOf([locale]).length > 0;
  } catch {
    return false;
  }
};
/** The Georgia-time calendar parts of an ISO date or timestamp. */
const tbilisi = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return null;
  const g = new Date(d.getTime() + 4 * 3_600_000);
  return { y: g.getUTCFullYear(), m: g.getUTCMonth(), d: g.getUTCDate() };
};
const groupThousands = (n: number, sep: string) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep);

export interface SeasonText {
  c: SeasonCopy;
  locale: Locale;
  f: (template: string, params?: Record<string, string | number | null | undefined>) => string;
  num: (n: number | null | undefined) => string;
  pct: (n: number) => string;
  /** "16 Aug" / "16 авг." from an ISO date (yyyy-mm-dd or full). */
  day: (iso: string) => string;
  dayYear: (iso: string) => string;
  monthYear: (ym: string) => string;
  /** ISO weekday 1–7 → "Tuesday" in the player's language. */
  weekday: (isoDow: number) => string;
  hour: (h: number) => string;
  country: (code: string) => string;
  game: (key: string) => string;
}

export function seasonText(locale: Locale, t?: (key: string) => string): SeasonText {
  const c = SEASON_COPY[locale] ?? en;
  const games = (FLAIR_COPY[locale] ?? FLAIR_COPY.en).games as Record<string, string>;
  if (locale === 'ka' && !supported('ka')) return georgian(c, games, t);
  const date = (iso: string, opts: Intl.DateTimeFormatOptions) => {
    const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(locale, { timeZone: 'Asia/Tbilisi', ...opts });
  };
  return {
    c,
    locale,
    f: (template, params = {}) => fill(template, params),
    num: (n) => (n == null ? '–' : Math.round(n).toLocaleString(locale)),
    pct: (n) => `${n.toLocaleString(locale)} %`,
    day: (iso) => date(iso, { day: 'numeric', month: 'short' }),
    dayYear: (iso) => date(iso, { day: 'numeric', month: 'short', year: 'numeric' }),
    monthYear: (ym) => date(`${ym}-15`, { month: 'long', year: 'numeric' }),
    weekday: (isoDow) => new Date(Date.UTC(2024, 0, isoDow, 12)).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' }),
    hour: (h) => new Date(Date.UTC(2024, 0, 1, h, 0)).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }),
    country: (code) => countryLabel(code, locale),
    game: (key) => gameNameOf(games, t, key),
  };
}

function gameNameOf(games: Record<string, string>, t: ((key: string) => string) | undefined, key: string): string {
  const daily = /^daily:(.+)$/.exec(key);
  if (daily && t) {
    const k = `dailyGames.${DAILY_KEY[daily[1]!] ?? camel(daily[1]!)}`;
    const name = t(k);
    if (name && name !== k) return name;
  }
  const g = games[GAME_KEY[key] ?? key];
  if (g) return g;
  const base = (daily ? daily[1]! : key).replace(/^(room|duel):/, '').replace(/[_-]+/g, ' ');
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/** Georgian without Intl's help (see KA). */
export function georgian(c: SeasonCopy, games: Record<string, string>, t?: (key: string) => string): SeasonText {
  const day = (iso: string) => {
    const p = tbilisi(iso);
    return p ? `${p.d} ${KA.monthsShort[p.m]}` : iso;
  };
  return {
    c,
    locale: 'ka',
    f: (template, params = {}) => fill(template, params),
    num: (n) => (n == null ? '–' : groupThousands(n, '\u00a0')),
    pct: (n) => `${n} %`,
    day,
    dayYear: (iso) => {
      const p = tbilisi(iso);
      return p ? `${p.d} ${KA.monthsShort[p.m]} ${p.y}` : iso;
    },
    monthYear: (ym) => {
      const [y, m] = ym.split('-').map(Number);
      return y && m ? `${KA.months[m - 1]}, ${y}` : ym;
    },
    weekday: (isoDow) => KA.weekdays[(isoDow - 1 + 7) % 7] ?? '',
    hour: (h) => `${String(h).padStart(2, '0')}:00`,
    country: (code) => KA_COUNTRIES[code.toUpperCase()] ?? countryLabel(code, 'ka'),
    game: (key) => gameNameOf(games, t, key),
  };
}

export function useSeasonText(): SeasonText {
  const { locale, t } = useLocale();
  return useMemo(() => seasonText(locale as Locale, t as unknown as (key: string) => string), [locale, t]);
}
