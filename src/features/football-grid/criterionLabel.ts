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

/** Shorten the relationship wording without dropping the club-only distinction. */
export function compactCriterionLabel(criterion: LabelledCriterion, locale: Locale): string {
  return criterionLabel(criterion, locale)
    .replace(/^Rekan setim (.+) di klub$/, 'Rekan seklub · $1')
    .replace(/^Compagno di club di (.+)$/, 'Compagno di club · $1')
    .replace(/^Club teammate of (.+)$/, 'Club teammate · $1')
    .replace(/^Compañero de club de (.+)$/, 'Compañero de club · $1')
    .replace(/^Companheiro de clube de (.+)$/, 'Companheiro de clube · $1')
    .replace(/^Vereinskollege von (.+)$/, 'Vereinskollege · $1')
    .replace(/^A joué en club avec (.+)$/, 'Coéquipier en club · $1')
    .replace(/^Έπαιξε στον ίδιο σύλλογο με (.+)$/, 'Συμπαίκτης στον σύλλογο · $1')
    .replace(/^(.+) ile aynı kulüpte oynadı$/, '$1 · aynı kulüp');
}
