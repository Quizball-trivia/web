import type { Locale } from '@/lib/i18n/locale';
import type { FootballGridCriterionView } from '@/lib/realtime/socket.types';
import wildcards from '@/data/football-grid/launch-assets/wildcards.seed.json';
import { criterionLabel } from './criterionLabel';

export function wildcardKey(criterion: FootballGridCriterionView): string | null {
  if (criterion.family !== 'wildcard') return null;
  return wildcards.find((item) => criterion.labelEn === item.labelEn ||
    [criterion.key, criterion.id, criterion.assetKey].some((key) =>
      key === item.id || key === `wildcard:${item.id}` || key?.endsWith(`/${item.id}.svg`)))?.id ?? null;
}

type Copy = Record<Locale, string>;
const copy = (locale: Locale, values: Copy) => values[locale];

/** Abbreviate the given name only; preserve compound surnames and the full clue on tap. */
function shortPersonName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  const surname = parts.slice(1).join(' ');
  // Long surnames get the available two lines; a stranded first initial adds
  // no useful information. The full name remains the accessible/tap label.
  return Array.from(surname).length >= 10 ? surname : `${Array.from(parts[0])[0]}. ${surname}`;
}

const GERMAN_LEAGUE_TITLES: Record<string, string> = { 'bundesliga-title': 'Bundesliga', 'la-liga-title': 'La Liga', 'ligue-1-title': 'Ligue 1', 'serie-a-title': 'Serie A' };
const FRENCH_LEAGUE_TITLES: Record<string, string> = { 'bundesliga-title': 'Bundesliga', 'la-liga-title': 'La Liga', 'ligue-1-title': 'Ligue 1', 'serie-a-title': 'Serie A' };
const GREEK_LEAGUE_TITLES: Record<string, string> = { 'bundesliga-title': 'Bundesliga', 'la-liga-title': 'La Liga', 'ligue-1-title': 'Ligue 1', 'serie-a-title': 'Serie A' };

export function criterionPresentation(criterion: FootballGridCriterionView, locale: Locale): { title: string; eyebrow?: string } {
  const label = criterionLabel(criterion, locale);
  if (criterion.family === 'country' && criterion.labelEn === 'United States') {
    return { title: copy(locale, { en: 'USA', ka: 'ა.შ.შ', es: 'EE. UU.', tr: 'ABD', ru: 'США', pt: 'EUA', de: 'USA', id: "Amerika Serikat", ar: "الولايات المتحدة الأمريكية", it: "USA", fr: 'États-Unis', el: 'ΗΠΑ' }) };
  }
  if (criterion.family === 'club' && /Borussia M[oö]nchengladbach/i.test(criterion.labelEn)) {
    return { title: copy(locale, { en: 'M’gladbach', ka: 'გლადბახი', es: 'M’gladbach', tr: 'M’gladbach', ru: 'Мёнхенгладбах', pt: 'M’gladbach', de: 'M’gladbach', id: "M’gladbach", ar: "بوروسيا مونشنغلادباخ", it: "M’gladbach", fr: 'M’gladbach', el: 'Γκλάντμπαχ' }) };
  }
  if (criterion.family === 'manager') return {
    title: shortPersonName(label),
    eyebrow: copy(locale, { en: 'Managed by', ka: 'მწვრთნელი', es: 'Entrenador', tr: 'Teknik direktör', ru: 'Тренировал', pt: 'Treinado por', de: 'Trainiert von', id: "Dilatih oleh", ar: "تحت قيادة", it: "Allenato da", fr: 'Entraîné par', el: 'Προπονητής' }),
  };
  if (criterion.family === 'trophy_award') {
    const titles: Record<string, Copy> = {
      'fa-cup': { en: 'FA Cup', ka: 'FA თასი', es: 'FA Cup', tr: 'FA Cup', ru: 'Кубок Англии', pt: 'Copa da Inglaterra', de: 'FA Cup', id: "Piala FA", ar: "كأس الاتحاد الإنجليزي", it: "FA Cup", fr: 'FA Cup', el: 'FA Cup' },
      'copa-del-rey': { en: 'Copa del Rey', ka: 'სამეფო თასი', es: 'Copa del Rey', tr: 'Kral Kupası', ru: 'Кубок Испании', pt: 'Copa do Rei', de: 'Copa del Rey', id: "Copa del Rey", ar: "كأس ملك إسبانيا", it: "Copa del Rey", fr: 'Coupe du Roi', el: 'Copa del Rey' },
      'coppa-italia': { en: 'Coppa Italia', ka: 'იტალიის თასი', es: 'Copa Italia', tr: 'İtalya Kupası', ru: 'Кубок Италии', pt: 'Copa da Itália', de: 'Coppa Italia', id: "Coppa Italia", ar: "كأس إيطاليا", it: "Coppa Italia", fr: 'Coupe d’Italie', el: 'Coppa Italia' },
      'dfb-pokal': { en: 'DFB-Pokal', ka: 'DFB თასი', es: 'DFB-Pokal', tr: 'DFB-Pokal', ru: 'Кубок Германии', pt: 'Copa da Alemanha', de: 'DFB-Pokal', id: "DFB-Pokal", ar: "كأس ألمانيا", it: "DFB-Pokal", fr: 'Coupe d’Allemagne', el: 'DFB-Pokal' },
      'knvb-cup': { en: 'KNVB Cup', ka: 'KNVB თასი', es: 'Copa KNVB', tr: 'KNVB Kupası', ru: 'Кубок Нидерландов', pt: 'Copa da Holanda', de: 'KNVB-Pokal', id: "Piala KNVB", ar: "كأس هولندا", it: "KNVB Cup", fr: 'Coupe des Pays-Bas', el: 'KNVB Cup' },
      'uefa-champions-league': { en: 'Champions League', ka: 'ჩემპიონთა ლიგა', es: 'Champions League', tr: 'Şampiyonlar Ligi', ru: 'Лига чемпионов', pt: 'Champions League', de: 'Champions League', id: "Liga Champions", ar: "دوري أبطال أوروبا", it: "Champions League", fr: 'Ligue des champions', el: 'Champions League' },
      'uefa-europa-league': { en: 'Europa League', ka: 'ევროპა ლიგა', es: 'Europa League', tr: 'Avrupa Ligi', ru: 'Лига Европы', pt: 'Liga Europa', de: 'Europa League', id: "Liga Europa", ar: "الدوري الأوروبي", it: "Europa League", fr: 'Ligue Europa', el: 'Europa League' },
      'premier-league-title': { en: 'Premier League', ka: 'პრემიერ ლიგა', es: 'Premier League', tr: 'Premier Lig', ru: 'Премьер-лига', pt: 'Premier League', de: 'Premier League', id: "Liga Inggris", ar: "الدوري الإنجليزي الممتاز", it: "Premier League", fr: 'Premier League', el: 'Premier League' },
    };
    const titleKey = Object.keys(titles).find((key) => criterion.key === `trophy:${key}` || criterion.assetKey === key);
    // German labels are compounds ("La-Liga-Sieger"); the header shows the competition as written.
    const germanLeague = locale === 'de' ? GERMAN_LEAGUE_TITLES[criterion.key.replace(/^trophy:/, '')] : undefined;
    const frenchLeague = locale === 'fr' ? FRENCH_LEAGUE_TITLES[criterion.key.replace(/^trophy:/, '')] : undefined;
    const greekLeague = locale === 'el' ? GREEK_LEAGUE_TITLES[criterion.key.replace(/^trophy:/, '')] : undefined;
    return {
      title: titleKey ? titles[titleKey][locale] : germanLeague ?? frenchLeague ?? greekLeague ?? label.replace(/ winner$| გამარჯვებული$| Şampiyonu$|-Sieger$/i, '').replace(/^(?:Campeón|Campeão|Sieger)\s+(?:(?:de la|del|da|do|de|der|des)\s+)?/i, '').replace(/^Juara /, '').replace(/^Vincitore (?:della |del |di |dell['’])/, '').replace(/^Vainqueur (?:de la |de l['’]|du |de )/, ''),
      eyebrow: copy(locale, { en: 'Winner', ka: 'მფლობელი', es: 'Ganador', tr: 'Kazanan', ru: 'Победитель', pt: 'Vencedor', de: 'Sieger', id: "Juara", ar: "الفائز", it: "Vincitore", fr: 'Vainqueur', el: 'Νικητής' }),
    };
  }
  if (criterion.family === 'teammate') {
    const patterns = [
      /^Rekan setim (.+) di klub$/,
      /^Pernah bermain bersama (.+)$/,
      /^Compagno di club di (.+)$/,
      /^Ha giocato con (.+)$/,
      /^Club teammate of (.+)$/,
      /^ერთ კლუბში ითამაშა (.+?)(?:-სთან|სთან)$/,
      /^(.+?)(?:ს)? თანაგუნდელი კლუბში$/,
      /^Compañero de club de (.+)$/,
      /^Jugó con (.+)$/,
      /^Companheiro de clube de (.+)$/,
      /^Jogou com (.+)$/,
      /^Vereinskollege von (.+)$/,
      /^A joué en club avec (.+)$/,
      /^A joué avec (.+)$/,
      /^(.+) ile aynı kulüpte oynadı$/,
      /^(.+) ile oynadı$/,
      /^Έπαιξε στον ίδιο σύλλογο με (.+)$/,
    ];
    const name = patterns.map((pattern) => label.match(pattern)?.[1]).find(Boolean);
    if (name) return {
      title: shortPersonName(name),
      eyebrow: copy(locale, { en: 'Club teammate', ka: 'თანაგუნდელი კლუბში', es: 'Compañero de club', tr: 'Kulüp arkadaşı', ru: 'Одноклубник', pt: 'Companheiro de clube', de: 'Vereinskollege', id: "Rekan setim di klub", ar: "زميل في النادي", it: "Compagno di squadra", fr: 'Coéquipier en club', el: 'Συμπαίκτης σε σύλλογο' }),
    };
  }
  const key = wildcardKey(criterion);
  const decade = key?.match(/^born-(\d{3})0s$/)?.[1];
  if (decade) return {
    title: `${decade}0–${decade.slice(-1)}9`,
    eyebrow: copy(locale, { en: 'Born', ka: 'დაბადება', es: 'Nacimiento', tr: 'Doğum', ru: 'Родился', pt: 'Nascido', de: 'Geboren', id: "Lahir", ar: "الميلاد", it: "Nato", fr: 'Né en', el: 'Γεννήθηκε' }),
  };
  if (key === 'titles-multiple-countries') return {
    title: copy(locale, { en: '2+ countries', ka: '2+ ქვეყანა', es: '2+ países', tr: '2+ ülke', ru: '2+ стран', pt: '2+ países', de: '2+ Länder', id: "2+ negara", ar: "بلدان 2+", it: "2+ paesi", fr: '2+ pays', el: '2+ χώρες' }),
    eyebrow: copy(locale, { en: 'League champion', ka: 'ლიგის ჩემპიონი', es: 'Campeón de liga', tr: 'Lig şampiyonu', ru: 'Чемпион лиги', pt: 'Campeão da liga', de: 'Ligameister', id: "Juara liga", ar: "بطل الدوري", it: "Campione nazionale", fr: 'Champion de ligue', el: 'Πρωταθλητής' }),
  };
  if (key === 'champions-league-2plus') return {
    title: copy(locale, { en: '2+ UCL titles', ka: '2+ UCL ტიტული', es: '2+ títulos UCL', tr: '2+ UCL kupası', ru: '2+ титула Лиги чемпионов', pt: '2+ títulos da Champions', de: '2+ Champions-League-Titel', id: "2+ gelar Liga Champions", ar: "لقبان أو أكثر في دوري أبطال أوروبا", it: "2+ titoli UCL", fr: '2+ titres en Ligue des champions', el: '2+ τίτλοι Champions League' }),
  };
  if (key === 'ballon-dor-winner') return {
    title: copy(locale, { en: 'Ballon d’Or', ka: 'ოქროს ბურთი', es: 'Balón de Oro', tr: 'Ballon d’Or', ru: 'Золотой мяч', pt: 'Bola de Ouro', de: 'Ballon d’Or', id: "Ballon d’Or", ar: "الكرة الذهبية", it: "Pallone d’Oro", fr: 'Ballon d’Or', el: 'Χρυσή Μπάλα' }),
    eyebrow: copy(locale, { en: 'Winner', ka: 'მფლობელი', es: 'Ganador', tr: 'Kazanan', ru: 'Победитель', pt: 'Vencedor', de: 'Sieger', id: "Juara", ar: "الفائز", it: "Vincitore", fr: 'Vainqueur', el: 'Νικητής' }),
  };
  if (key === 'international-caps-100') return {
    title: copy(locale, { en: '100+ caps', ka: '100+ მატჩი', es: '100+ partidos', tr: '100+ maç', ru: '100+ матчей за сборную', pt: '100+ jogos', de: '100+ Länderspiele', id: "100+ penampilan", ar: "100+ مباراة مع المنتخب", it: "100+ presenze", fr: '100+ sélections', el: '100+ συμμετοχές' }),
    eyebrow: copy(locale, { en: 'National team', ka: 'ნაკრებში', es: 'Selección', tr: 'Millî takım', ru: 'Сборная', pt: 'Seleção', de: 'Nationalmannschaft', id: "Tim nasional", ar: "منتخب وطني", it: "Nazionale", fr: 'Sélection', el: 'Εθνική ομάδα' }),
  };
  if (key === 'major-leagues-3') return {
    title: copy(locale, { en: '3+ top leagues', ka: '3+ ტოპ ლიგა', es: '3+ grandes ligas', tr: '3+ büyük lig', ru: '3+ ведущих лиг', pt: '3+ grandes ligas', de: '3+ Topligen', id: "3+ liga top", ar: "3+ دوريات كبرى", it: "3+ grandi campionati", fr: '3+ grands championnats', el: '3+ κορυφαία πρωταθλήματα' }),
  };
  if (key === 'played-for-rivals') return {
    title: copy(locale, { en: 'Both rivals', ka: 'ორივე მეტოქე', es: 'Ambos rivales', tr: 'İki rakip', ru: 'Оба соперника', pt: 'Ambos os rivais', de: 'Beide Rivalen', id: "Kedua rival", ar: "كلا الناديين المتنافسين", it: "Entrambi i rivali", fr: 'Les deux rivaux', el: 'Και στους δύο αντιπάλους' }),
    eyebrow: copy(locale, { en: 'Derby', ka: 'დერბი', es: 'Derbi', tr: 'Derbi', ru: 'Дерби', pt: 'Clássico', de: 'Derby', id: "Derbi", ar: "ديربي", it: "Derby", fr: 'Derby', el: 'Ντέρμπι' }),
  };
  return { title: label };
}
