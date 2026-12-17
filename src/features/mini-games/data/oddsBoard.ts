/** Odds Board data: each answer is priced like a betting market. Odds reflect
 *  crowd perception, NOT correctness. Questions sourced from the real
 *  published question pool (staging DB export), in English, Georgian, Italian, Indonesian and Arabic. */

import type { MiniLocale } from '../lib/i18n';

interface LocalizedText {
  en: string;
  ka: string;
  it: string;
  ar: string;
  id: string;
}

export interface OddsOption {
  text: string;
  odds: number;
}
export interface OddsQuestion {
  id: string;
  q: string;
  options: OddsOption[];
  answer: number;
}

interface LocalizedOddsQuestion extends Omit<OddsQuestion, 'q' | 'options'> {
  q: LocalizedText;
  options: Array<{ text: LocalizedText; odds: number }>;
}

const BANK: LocalizedOddsQuestion[] = [
  {
    id: 'ob1',
    q: { en: 'Which club won the Copa Libertadores in 2023?', ka: 'რომელმა კლუბმა მოიგო კოპა ლიბერტადორესი 2023 წელს?', it: "Quale squadra ha vinto la Coppa Libertadores nel 2023?", id: "Klub mana yang menjuarai Copa Libertadores pada 2023?", ar: "أي نادٍ فاز بكأس ليبرتادوريس في 2023؟" },
    options: [
      { text: { en: 'Boca Juniors', ka: 'ბოკა ხუნიორსი', it: "Boca Juniors", id: "Boca Juniors", ar: "بوكا جونيورز" }, odds: 2.8 },
      { text: { en: 'Flamengo', ka: 'ფლამენგო', it: "Flamengo", id: "Flamengo", ar: "فلامنغو" }, odds: 4.0 },
      { text: { en: 'Palmeiras', ka: 'პალმეირასი', it: "Palmeiras", id: "Palmeiras", ar: "بالميراس" }, odds: 9.0 },
      { text: { en: 'Fluminense', ka: 'ფლუმინენსე', it: "Fluminense", id: "Fluminense", ar: "فلومينينسي" }, odds: 1.4 },
    ],
    answer: 3,
  },
  {
    id: 'ob2',
    q: { en: 'Which of these countries has NEVER qualified for a Men\'s FIFA World Cup?', ka: 'ჩამოთვლილი ქვეყნებიდან რომელი არასოდეს გასულა მამაკაცთა ფიფას მსოფლიო ჩემპიონატზე?', it: "Quale di queste nazionali non si è MAI qualificata per i Mondiali maschili?", id: "Negara mana yang belum pernah lolos ke Piala Dunia FIFA putra?", ar: "أي من هذه الدول لم يسبق لها التأهل إلى كأس العالم للرجال؟" },
    options: [
      { text: { en: 'Iceland', ka: 'ისლანდია', it: "Islanda", id: "Islandia", ar: "آيسلندا" }, odds: 3.2 },
      { text: { en: 'Jamaica', ka: 'იამაიკა', it: "Giamaica", id: "Jamaika", ar: "جامايكا" }, odds: 5.0 },
      { text: { en: 'Venezuela', ka: 'ვენესუელა', it: "Venezuela", id: "Venezuela", ar: "فنزويلا" }, odds: 1.3 },
      { text: { en: 'Togo', ka: 'ტოგო', it: "Togo", id: "Togo", ar: "توغو" }, odds: 8.0 },
    ],
    answer: 2,
  },
  {
    id: 'ob3',
    q: { en: 'Who won the European Golden Shoe for the 2013-14 season alongside Cristiano Ronaldo?', ka: 'ვინ მოიგო ევროპის ოქროს ბუცი 2013-14 წლების სეზონში კრიშტიანუ რონალდუსთან ერთად?', it: "Chi ha vinto la Scarpa d’oro europea nella stagione 2013-14 a pari merito con Cristiano Ronaldo?", id: "Siapa yang berbagi Sepatu Emas Eropa dengan Cristiano Ronaldo pada musim 2013-14?", ar: "من فاز بالحذاء الذهبي الأوروبي لموسم 2013-14 إلى جانب كريستيانو رونالدو؟" },
    options: [
      { text: { en: 'Lionel Messi', ka: 'ლიონელ მესი', it: "Lionel Messi", id: "Lionel Messi", ar: "ليونيل ميسي" }, odds: 2.5 },
      { text: { en: 'Luis Suárez', ka: 'ლუის სუარესი', it: "Luis Suárez", id: "Luis Suárez", ar: "لويس سواريز" }, odds: 1.5 },
      { text: { en: 'Zlatan Ibrahimović', ka: 'ზლატან იბრაჰიმოვიჩი', it: "Zlatan Ibrahimović", id: "Zlatan Ibrahimović", ar: "زلاتان إبراهيموفيتش" }, odds: 4.5 },
      { text: { en: 'Robert Lewandowski', ka: 'რობერტ ლევანდოვსკი', it: "Robert Lewandowski", id: "Robert Lewandowski", ar: "روبرت ليفاندوفسكي" }, odds: 10.0 },
    ],
    answer: 1,
  },
  {
    id: 'ob4',
    q: { en: 'In the 1982 World Cup second round, the Soviet Union defeated Belgium by what exact score?', ka: '1982 წლის მსოფლიო ჩემპიონატის მეორე რაუნდში, რა ზუსტი ანგარიშით დაამარცხა საბჭოთა კავშირმა ბელგია?', it: "Con quale risultato esatto l’Unione Sovietica ha battuto il Belgio nella seconda fase dei Mondiali del 1982?", id: "Pada babak kedua Piala Dunia 1982, berapa skor tepat kemenangan Uni Soviet atas Belgia?", ar: "بأي نتيجة دقيقة فاز الاتحاد السوفيتي على بلجيكا في الدور الثاني من كأس العالم 1982؟" },
    options: [
      { text: { en: '1-0', ka: '1-0', it: "1-0", id: "1-0", ar: "1-0" }, odds: 1.35 },
      { text: { en: '2-1', ka: '2-1', it: "2-1", id: "2-1", ar: "2-1" }, odds: 3.0 },
      { text: { en: '2-0', ka: '2-0', it: "2-0", id: "2-0", ar: "2-0" }, odds: 4.2 },
      { text: { en: '3-1', ka: '3-1', it: "3-1", id: "3-1", ar: "3-1" }, odds: 7.5 },
    ],
    answer: 0,
  },
  {
    id: 'ob5',
    q: { en: 'Which team did Manchester City defeat to win their first UEFA Champions League title in 2023?', ka: 'რომელი გუნდი დაამარცხა მანჩესტერ სიტიმ 2023 წელს უეფას ჩემპიონთა ლიგის პირველი ტიტულის მოსაგებად?', it: "Quale squadra ha battuto il Manchester City in finale per vincere la sua prima UEFA Champions League nel 2023?", id: "Tim mana yang dikalahkan Manchester City saat meraih gelar Liga Champions pertamanya pada 2023?", ar: "أي فريق هزمه مانشستر سيتي ليفوز بأول لقب له في دوري أبطال أوروبا عام 2023؟" },
    options: [
      { text: { en: 'Real Madrid', ka: 'რეალ მადრიდი', it: "Real Madrid", id: "Real Madrid", ar: "ريال مدريد" }, odds: 1.4 },
      { text: { en: 'Chelsea', ka: 'ჩელსი', it: "Chelsea", id: "Chelsea", ar: "تشيلسي" }, odds: 2.8 },
      { text: { en: 'Inter Milan', ka: 'ინტერი', it: "Inter", id: "Inter Milan", ar: "إنتر ميلان" }, odds: 6.0 },
      { text: { en: 'Bayern Munich', ka: 'ბაიერნი', it: "Bayern Monaco", id: "Bayern Munich", ar: "بايرن ميونخ" }, odds: 4.5 },
    ],
    answer: 2,
  },
  {
    id: 'ob6',
    q: { en: 'Which country has won the most African Cup of Nations (AFCON) titles?', ka: 'რომელ ქვეყანას აქვს მოგებული აფრიკის ერთა თასის (AFCON) ყველაზე მეტი ტიტული?', it: "Quale nazionale ha vinto più volte la Coppa d’Africa (AFCON)?", id: "Negara mana yang paling sering menjuarai Piala Afrika (AFCON)?", ar: "أي بلد فاز بأكبر عدد من ألقاب كأس الأمم الإفريقية؟" },
    options: [
      { text: { en: 'Cameroon', ka: 'კამერუნი', it: "Camerun", id: "Kamerun", ar: "الكاميرون" }, odds: 1.5 },
      { text: { en: 'Ghana', ka: 'განა', it: "Ghana", id: "Ghana", ar: "غانا" }, odds: 3.0 },
      { text: { en: 'Nigeria', ka: 'ნიგერია', it: "Nigeria", id: "Nigeria", ar: "نيجيريا" }, odds: 4.0 },
      { text: { en: 'Egypt', ka: 'ეგვიპტე', it: "Egitto", id: "Mesir", ar: "مصر" }, odds: 5.5 },
    ],
    answer: 3,
  },
];

export function getOddsQuestions(locale: MiniLocale): OddsQuestion[] {
  const key = locale === 'ka' || locale === 'it' || locale === 'id' || locale === 'ar' ? locale : 'en';
  return BANK.map((row) => ({
    ...row,
    q: row.q[key],
    options: row.options.map((o) => ({ text: o.text[key], odds: o.odds })),
  }));
}

// Back-compat for the /dev pages and not-yet-localized callers.
export const ODDS_QUESTIONS: OddsQuestion[] = getOddsQuestions('en');
