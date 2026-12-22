import type { Locale } from '@/lib/i18n/locale';

export const downloadPath = (locale: Locale) => `/${locale}/download`;

/** The footer's link to the download page, apart from that page's full text (app-download.ts). */
export const DOWNLOAD_HOME_CTA: Record<Locale, string> = {
  en: 'Quizball on Google Play',
  ka: 'Quizball Google Play-ზე',
  es: 'Quizball en Google Play',
  tr: 'Google Play’de Quizball',
  ru: 'Quizball в Google Play',
  pt: 'Quizball no Google Play',
  de: 'Quizball bei Google Play',
  id: "Quizball di Google Play",
  ar: "Quizball على Google Play",
  it: "Quizball su Google Play",
  fr: 'Quizball sur Google Play',
  el: 'Quizball στο Google Play',
};
