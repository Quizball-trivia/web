import type { Locale } from '@/lib/i18n/locale-config';

/** The shell's own two lines: every game wears the shell, and must not load all the mini-games' words for them. */
export const SHELL_BACK: Record<Locale, string> = { en: 'Back', ka: 'უკან', pt: 'Voltar', de: 'Zurück', es: 'Atrás', tr: 'Geri', ru: 'Назад', fr: 'Retour', el: 'Πίσω', it: 'Indietro', id: 'Kembali', ar: 'رجوع' };
export const SHELL_PROTOTYPE: Record<Locale, string> = {
  en: 'Prototype — virtual points only, no real money or rewards',
  ka: 'პროტოტიპი — მხოლოდ ვირტუალური ქულები, რეალური ფული ან ჯილდო არ არსებობს',
  pt: 'Protótipo — apenas pontos virtuais, sem dinheiro ou recompensas reais',
  de: 'Prototyp — nur virtuelle Punkte, kein echtes Geld und keine echten Belohnungen',
  es: 'Prototipo — solo puntos virtuales, sin dinero ni recompensas reales',
  tr: 'Prototip — sadece sanal puanlar, gerçek para veya ödül yok',
  ru: 'Прототип — только виртуальные очки, без реальных выплат',
  fr: 'Prototype — points virtuels uniquement, aucune récompense réelle',
  el: 'Πρωτότυπο — μόνο εικονικοί πόντοι, χωρίς έπαθλα με πραγματική αξία ή ανταμοιβές',
  it: 'Prototipo — solo punti virtuali, niente soldi o premi reali',
  id: 'Prototipe — hanya poin virtual, tanpa uang atau hadiah nyata',
  ar: 'نموذج أولي — نقاط افتراضية فقط، بلا أموال أو مكافآت حقيقية',
};
