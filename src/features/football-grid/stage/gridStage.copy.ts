import type { Locale } from '@/lib/i18n/messages';

/** Said when a player needs one more square to win. */
export const MATCH_POINT: Record<Locale, string> = {
  en: 'One to win',
  ka: 'მოგებამდე ერთი',
  es: 'A una de ganar',
  tr: 'Galibiyete bir kaldı',
  ru: 'Одна до победы',
  pt: 'A uma da vitória',
  de: 'Nur noch eins',
  fr: 'Plus qu’une case',
  el: 'Ένα για τη νίκη',
  id: "Satu lagi untuk menang",
  ar: "نقطة واحدة للفوز",
  it: 'Ne manca una',
};

/** Over the wall when a right answer is refused because that footballer is already on the board. */
export const ALREADY_USED: Record<Locale, string> = {
  en: 'Already used',
  ka: 'უკვე გამოყენებულია',
  es: 'Ya usado',
  tr: 'Zaten kullanıldı',
  ru: 'Уже назван',
  pt: 'Já usado',
  de: 'Schon genannt',
  fr: 'Déjà cité',
  el: 'Ήδη χρησιμοποιήθηκε',
  id: 'Sudah dipakai',
  ar: 'مستخدم من قبل',
  it: 'Già usato',
};

/** The same, in the turn panel, when the player is told who it was. */
export const ALREADY_USED_NAME: Record<Locale, (name: string) => string> = {
  en: (name) => `${name} has already been used.`,
  ka: (name) => `${name} უკვე გამოყენებულია.`,
  es: (name) => `Ya se ha usado a ${name}.`,
  tr: (name) => `${name} zaten kullanıldı.`,
  ru: (name) => `Уже называли: ${name}`,
  pt: (name) => `${name} já foi usado.`,
  de: (name) => `${name} wurde schon genannt.`,
  fr: (name) => `${name} a déjà été cité.`,
  el: (name) => `Ο ${name} έχει ήδη χρησιμοποιηθεί.`,
  id: (name) => `${name} sudah dipakai.`,
  ar: (name) => `سبق استخدام ${name}`,
  it: (name) => `${name} è già stato usato.`,
};
