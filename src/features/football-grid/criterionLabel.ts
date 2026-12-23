import type { Locale } from '@/lib/i18n/messages';

interface LabelledCriterion {
  labelEn: string;
  labelKa: string;
  labelEs?: string | null;
  labelTr?: string | null;
  labelRu?: string | null;
  labelPt?: string | null;
  labelDe?: string | null;
  labelFr?: string | null;
  labelIt?: string | null;
  labelId?: string | null;
  labelAr?: string | null;
  labelEl?: string | null;
}

/** Criterion label in the app locale; English when that language has no label yet. */
export function criterionLabel(criterion: LabelledCriterion, locale: Locale): string {
  switch (locale) {
    case 'ka':
      return criterion.labelKa || criterion.labelEn;
    case 'es':
      return criterion.labelEs || criterion.labelEn;
    case 'tr':
      return criterion.labelTr || criterion.labelEn;
    case 'ru':
      return criterion.labelRu || criterion.labelEn;
    case 'pt':
      return criterion.labelPt || criterion.labelEn;
    case 'de':
      return criterion.labelDe || criterion.labelEn;
    case 'ar':
      return criterion.labelAr || criterion.labelEn;
    case 'id':
      return criterion.labelId || criterion.labelEn;
    case 'it':
      return criterion.labelIt || criterion.labelEn;
    case 'fr':
      return criterion.labelFr || criterion.labelEn;
    case 'el':
      return criterion.labelEl || criterion.labelEn;
    default:
      return criterion.labelEn;
  }
}
