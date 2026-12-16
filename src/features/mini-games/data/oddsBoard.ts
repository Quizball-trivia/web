/** Odds Board data: each answer is priced like a betting market. Odds reflect
 *  crowd perception, NOT correctness. Questions sourced from the real
 *  published question pool (staging DB export), in English, Georgian and Italian. */

import type { MiniLocale } from '../lib/i18n';

interface LocalizedText {
  en: string;
  ka: string;
  it: string;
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
    q: { en: 'Which club won the Copa Libertadores in 2023?', ka: 'რომელმა კლუბმა მოიგო კოპა ლიბერტადორესი 2023 წელს?', it: "Quale squadra ha vinto la Coppa Libertadores nel 2023?" },
    options: [
      { text: { en: 'Boca Juniors', ka: 'ბოკა ხუნიორსი', it: "Boca Juniors" }, odds: 2.8 },
      { text: { en: 'Flamengo', ka: 'ფლამენგო', it: "Flamengo" }, odds: 4.0 },
      { text: { en: 'Palmeiras', ka: 'პალმეირასი', it: "Palmeiras" }, odds: 9.0 },
      { text: { en: 'Fluminense', ka: 'ფლუმინენსე', it: "Fluminense" }, odds: 1.4 },
    ],
    answer: 3,
  },
  {
    id: 'ob2',
    q: { en: 'Which of these countries has NEVER qualified for a Men\'s FIFA World Cup?', ka: 'ჩამოთვლილი ქვეყნებიდან რომელი არასოდეს გასულა მამაკაცთა ფიფას მსოფლიო ჩემპიონატზე?', it: "Quale di queste nazionali non si è MAI qualificata per i Mondiali maschili?" },
    options: [
      { text: { en: 'Iceland', ka: 'ისლანდია', it: "Islanda" }, odds: 3.2 },
      { text: { en: 'Jamaica', ka: 'იამაიკა', it: "Giamaica" }, odds: 5.0 },
      { text: { en: 'Venezuela', ka: 'ვენესუელა', it: "Venezuela" }, odds: 1.3 },
      { text: { en: 'Togo', ka: 'ტოგო', it: "Togo" }, odds: 8.0 },
    ],
    answer: 2,
  },
  {
    id: 'ob3',
    q: { en: 'Who won the European Golden Shoe for the 2013-14 season alongside Cristiano Ronaldo?', ka: 'ვინ მოიგო ევროპის ოქროს ბუცი 2013-14 წლების სეზონში კრიშტიანუ რონალდუსთან ერთად?', it: "Chi ha vinto la Scarpa d’oro europea nella stagione 2013-14 a pari merito con Cristiano Ronaldo?" },
    options: [
      { text: { en: 'Lionel Messi', ka: 'ლიონელ მესი', it: "Lionel Messi" }, odds: 2.5 },
      { text: { en: 'Luis Suárez', ka: 'ლუის სუარესი', it: "Luis Suárez" }, odds: 1.5 },
      { text: { en: 'Zlatan Ibrahimović', ka: 'ზლატან იბრაჰიმოვიჩი', it: "Zlatan Ibrahimović" }, odds: 4.5 },
      { text: { en: 'Robert Lewandowski', ka: 'რობერტ ლევანდოვსკი', it: "Robert Lewandowski" }, odds: 10.0 },
    ],
    answer: 1,
  },
  {
    id: 'ob4',
    q: { en: 'In the 1982 World Cup second round, the Soviet Union defeated Belgium by what exact score?', ka: '1982 წლის მსოფლიო ჩემპიონატის მეორე რაუნდში, რა ზუსტი ანგარიშით დაამარცხა საბჭოთა კავშირმა ბელგია?', it: "Con quale risultato esatto l’Unione Sovietica ha battuto il Belgio nella seconda fase dei Mondiali del 1982?" },
    options: [
      { text: { en: '1-0', ka: '1-0', it: "1-0" }, odds: 1.35 },
      { text: { en: '2-1', ka: '2-1', it: "2-1" }, odds: 3.0 },
      { text: { en: '2-0', ka: '2-0', it: "2-0" }, odds: 4.2 },
      { text: { en: '3-1', ka: '3-1', it: "3-1" }, odds: 7.5 },
    ],
    answer: 0,
  },
  {
    id: 'ob5',
    q: { en: 'Which team did Manchester City defeat to win their first UEFA Champions League title in 2023?', ka: 'რომელი გუნდი დაამარცხა მანჩესტერ სიტიმ 2023 წელს უეფას ჩემპიონთა ლიგის პირველი ტიტულის მოსაგებად?', it: "Quale squadra ha battuto il Manchester City in finale per vincere la sua prima UEFA Champions League nel 2023?" },
    options: [
      { text: { en: 'Real Madrid', ka: 'რეალ მადრიდი', it: "Real Madrid" }, odds: 1.4 },
      { text: { en: 'Chelsea', ka: 'ჩელსი', it: "Chelsea" }, odds: 2.8 },
      { text: { en: 'Inter Milan', ka: 'ინტერი', it: "Inter" }, odds: 6.0 },
      { text: { en: 'Bayern Munich', ka: 'ბაიერნი', it: "Bayern Monaco" }, odds: 4.5 },
    ],
    answer: 2,
  },
  {
    id: 'ob6',
    q: { en: 'Which country has won the most African Cup of Nations (AFCON) titles?', ka: 'რომელ ქვეყანას აქვს მოგებული აფრიკის ერთა თასის (AFCON) ყველაზე მეტი ტიტული?', it: "Quale nazionale ha vinto più volte la Coppa d’Africa (AFCON)?" },
    options: [
      { text: { en: 'Cameroon', ka: 'კამერუნი', it: "Camerun" }, odds: 1.5 },
      { text: { en: 'Ghana', ka: 'განა', it: "Ghana" }, odds: 3.0 },
      { text: { en: 'Nigeria', ka: 'ნიგერია', it: "Nigeria" }, odds: 4.0 },
      { text: { en: 'Egypt', ka: 'ეგვიპტე', it: "Egitto" }, odds: 5.5 },
    ],
    answer: 3,
  },
];

export function getOddsQuestions(locale: MiniLocale): OddsQuestion[] {
  const key = locale === 'ka' || locale === 'it' ? locale : 'en';
  return BANK.map((row) => ({
    ...row,
    q: row.q[key],
    options: row.options.map((o) => ({ text: o.text[key], odds: o.odds })),
  }));
}

// Back-compat for the /dev pages and not-yet-localized callers.
export const ODDS_QUESTIONS: OddsQuestion[] = getOddsQuestions('en');
