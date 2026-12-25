/** The few words QuizBall Ads shows players. Every paid placement says "Sponsored" and names the brand. */

import type { Locale } from '@/lib/i18n/locale-config';

interface SponsorCopy {
  sponsored: string;
  /** The search screen's line; `{brand}` is replaced by the sponsor's name. */
  withBrand: string;
  copyCode: string;
  copied: string;
}

const EN: SponsorCopy = { sponsored: 'Sponsored', withBrand: 'with {brand}', copyCode: 'Copy code', copied: 'Copied' };

const COPY: Partial<Record<Locale, SponsorCopy>> = {
  en: EN,
  ka: { sponsored: 'სპონსორი', withBrand: 'მხარდამჭერი: {brand}', copyCode: 'კოდის კოპირება', copied: 'დაკოპირდა' },
  es: { sponsored: 'Patrocinado', withBrand: 'con {brand}', copyCode: 'Copiar código', copied: 'Copiado' },
  tr: { sponsored: 'Sponsorlu', withBrand: '{brand} ile', copyCode: 'Kodu kopyala', copied: 'Kopyalandı' },
  ru: { sponsored: 'Спонсор', withBrand: 'при поддержке {brand}', copyCode: 'Скопировать код', copied: 'Скопировано' },
  pt: { sponsored: 'Patrocinado', withBrand: 'com {brand}', copyCode: 'Copiar código', copied: 'Copiado' },
  de: { sponsored: 'Gesponsert', withBrand: 'mit {brand}', copyCode: 'Code kopieren', copied: 'Kopiert' },
  fr: { sponsored: 'Sponsorisé', withBrand: 'avec {brand}', copyCode: 'Copier le code', copied: 'Copié' },
  el: { sponsored: 'Χορηγούμενο', withBrand: 'με {brand}', copyCode: 'Αντιγραφή κωδικού', copied: 'Αντιγράφηκε' },
  it: { sponsored: 'Sponsorizzato', withBrand: 'con {brand}', copyCode: 'Copia codice', copied: 'Copiato' },
  id: { sponsored: 'Bersponsor', withBrand: 'bersama {brand}', copyCode: 'Salin kode', copied: 'Disalin' },
  ar: { sponsored: 'برعاية', withBrand: 'مع {brand}', copyCode: 'نسخ الرمز', copied: 'تم النسخ' },
};

export const sponsorCopy = (locale: string | undefined): SponsorCopy => COPY[locale as Locale] ?? EN;
