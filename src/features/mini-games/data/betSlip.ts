import type { MiniLocale } from '../lib/i18n';
import type { TriviaQuestion } from './trivia';

/** Bet Slip Booster data: a 3-leg slip; answering the club question boosts that
 *  leg's odds. Questions sourced from the real published question pool,
 *  in English, Georgian, Italian, Indonesian and Arabic — resolve with getSlip(locale). Pick labels are translated
 *  at the component level via the mini-games t(). */

interface LocalizedText {
  en: string;
  ka: string;
  it: string;
  ar: string;
  id: string;
}

export interface Selection {
  club: string; // resolves to a crest
  match: string;
  pick: string;
  baseOdds: number;
  question: TriviaQuestion;
}

interface LocalizedSelection extends Omit<Selection, 'question'> {
  question: Omit<TriviaQuestion, 'q' | 'options'> & { q: LocalizedText; options: LocalizedText[] };
}

export const BOOST_FACTOR = 1.4; // per correct leg (the cap — applied once)

const SLIP_BANK: LocalizedSelection[] = [
  {
    club: 'Real Madrid CF',
    match: 'Real Madrid v Sevilla',
    pick: 'Real Madrid to win',
    baseOdds: 1.5,
    question: {
      id: 'bs1',
      q: { en: 'Real Madrid signed Toni Kroos, Keylor Navas, and which other player in the summer of 2014?', ka: 'მადრიდის რეალმა 2014 წლის ზაფხულში ტონი კროოსთან და კეილორ ნავასთან ერთად კიდევ რომელი მოთამაშე დაიმატა?', it: "Oltre a Toni Kroos e Keylor Navas, chi ha acquistato il Real Madrid nell’estate del 2014?", id: "Real Madrid merekrut Toni Kroos, Keylor Navas, dan pemain siapa lagi pada musim panas 2014?", ar: "من اللاعب الآخر الذي تعاقد معه ريال مدريد في صيف 2014 إلى جانب توني كروس وكيلور نافاس؟" },
      options: [
        { en: 'Isco', ka: 'ისკო', it: "Isco", id: "Isco", ar: "إيسكو" },
        { en: 'James Rodríguez', ka: 'ხამეს როდრიგესი', it: "James Rodríguez", id: "James Rodríguez", ar: "خاميس رودريغيز" },
        { en: 'Asier Illarramendi', ka: 'ასიერ ილიარამენდი', it: "Asier Illarramendi", id: "Asier Illarramendi", ar: "أسير إياراميندي" },
        { en: 'Casemiro', ka: 'კაზემირო', it: "Casemiro", id: "Casemiro", ar: "كاسيميرو" },
      ],
      answer: 1,
      difficulty: 'medium',
    },
  },
  {
    club: 'Manchester City',
    match: 'Man City v Everton',
    pick: 'Man City to win',
    baseOdds: 1.4,
    question: {
      id: 'bs2',
      q: { en: 'Which Manchester City player was the first to score 30+ goals in a single Premier League season?', ka: 'მანჩესტერ სიტის რომელი მოთამაშე იყო პირველი, ვინც პრემიერ ლიგის ერთ სეზონში 30-ზე მეტი გოლი გაიტანა?', it: "Chi è stato il primo giocatore del Manchester City a segnare almeno 30 gol in una stagione di Premier League?", id: "Pemain Manchester City mana yang pertama mencetak 30+ gol dalam satu musim Liga Inggris?", ar: "من لاعب مانشستر سيتي الذي كان أول من سجل 30 هدفًا أو أكثر في موسم واحد من الدوري الإنجليزي الممتاز؟" },
      options: [
        { en: 'Sergio Agüero', ka: 'სერხიო აგუერო', it: "Sergio Agüero", id: "Sergio Agüero", ar: "سيرخيو أغويرو" },
        { en: 'Erling Haaland', ka: 'ერლინგ ჰოლანდი', it: "Erling Haaland", id: "Erling Haaland", ar: "إرلينغ هالاند" },
        { en: 'Raheem Sterling', ka: 'რაჰიმ სტერლინგი', it: "Raheem Sterling", id: "Raheem Sterling", ar: "رحيم ستيرلينغ" },
        { en: 'Carlos Tevez', ka: 'კარლოს ტევესი', it: "Carlos Tevez", id: "Carlos Tevez", ar: "كارلوس تيفيز" },
      ],
      answer: 1,
      difficulty: 'medium',
    },
  },
  {
    club: 'FC Bayern Munich',
    match: 'Bayern v Freiburg',
    pick: 'Bayern to win',
    baseOdds: 1.3,
    question: {
      id: 'bs3',
      q: { en: 'Which player left Bayern Munich for Barcelona in 2022?', ka: 'რომელმა ფეხბურთელმა დატოვა მიუნხენის „ბაიერნი“ „ბარსელონასთვის“ 2022 წელს?', it: "Quale giocatore è passato dal Bayern Monaco al Barcellona nel 2022?", id: "Pemain mana yang pindah dari Bayern Munich ke Barcelona pada 2022?", ar: "من اللاعب الذي انتقل من بايرن ميونخ إلى برشلونة في 2022؟" },
      options: [
        { en: 'Robert Lewandowski', ka: 'რობერტ ლევანდოვსკი', it: "Robert Lewandowski", id: "Robert Lewandowski", ar: "روبرت ليفاندوفسكي" },
        { en: 'David Alaba', ka: 'დავიდ ალაბა', it: "David Alaba", id: "David Alaba", ar: "دافيد ألابا" },
        { en: 'Thiago Alcântara', ka: 'ტიაგო ალკანტარა', it: "Thiago Alcântara", id: "Thiago Alcântara", ar: "تياغو ألكانتارا" },
        { en: 'Philippe Coutinho', ka: 'ფილიპე კოუტინიო', it: "Philippe Coutinho", id: "Philippe Coutinho", ar: "فيليب كوتينيو" },
      ],
      answer: 0,
      difficulty: 'medium',
    },
  },
];

export function getSlip(locale: MiniLocale): Selection[] {
  const key = locale === 'ka' || locale === 'it' || locale === 'id' || locale === 'ar' ? locale : 'en';
  return SLIP_BANK.map((s) => ({
    ...s,
    question: {
      ...s.question,
      q: s.question.q[key],
      options: s.question.options.map((o) => o[key]),
    },
  }));
}

// Back-compat for the /dev pages and not-yet-localized callers.
export const SLIP: Selection[] = getSlip('en');
