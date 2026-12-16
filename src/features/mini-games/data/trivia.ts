/** Shared football trivia pool for the mini-games (Trivia Spin, Penalty
 *  Shootout, Daily Jackpot). Multiple choice with a single correct index.
 *  Sourced from the real published question pool (staging DB export),
 *  in English, Georgian and Italian — resolve with getTrivia(locale). */

import type { MiniLocale } from '../lib/i18n';

interface LocalizedText {
  en: string;
  ka: string;
  it: string;
}

export interface TriviaQuestion {
  id: string;
  q: string;
  options: string[];
  answer: number;
  difficulty: 'easy' | 'medium' | 'hard';
  image?: { url: string; width: number; height: number };
}

interface LocalizedTrivia extends Omit<TriviaQuestion, 'q' | 'options'> {
  q: LocalizedText;
  options: LocalizedText[];
}

const BANK: LocalizedTrivia[] = [
  {
    id: 'q1',
    q: { en: 'Which club has won the most Serie A titles in Italy?', ka: 'რომელ კლუბს აქვს მოგებული ყველაზე მეტი სერია A-ს ტიტული იტალიაში?', it: "Quale squadra ha vinto più scudetti in Serie A?" },
    options: [
      { en: 'AC Milan', ka: 'მილანი', it: "Milan" },
      { en: 'Inter Milan', ka: 'ინტერ მილანი', it: "Inter" },
      { en: 'Juventus', ka: 'იუვენტუსი', it: "Juventus" },
      { en: 'AS Roma', ka: 'რომა', it: "Roma" },
    ],
    answer: 2,
    difficulty: 'medium',
  },
  {
    id: 'q2',
    q: { en: 'Who is the all-time top scorer for the England men\'s national team?', ka: 'ვინ არის ინგლისის ვაჟთა ეროვნული ნაკრების ყველა დროის საუკეთესო ბომბარდირი?', it: "Chi è il miglior marcatore di sempre della nazionale maschile inglese?" },
    options: [
      { en: 'Wayne Rooney', ka: 'უეინ რუნი', it: "Wayne Rooney" },
      { en: 'Bobby Charlton', ka: 'ბობი ჩარლტონი', it: "Bobby Charlton" },
      { en: 'Gary Lineker', ka: 'გარი ლინეკერი', it: "Gary Lineker" },
      { en: 'Harry Kane', ka: 'ჰარი კეინი', it: "Harry Kane" },
    ],
    answer: 3,
    difficulty: 'medium',
  },
  {
    id: 'q3',
    q: { en: 'Which player holds the record for the most red cards in La Liga history?', ka: 'რომელ მოთამაშეს ეკუთვნის ლა ლიგის ისტორიაში ყველაზე მეტი წითელი ბარათის რეკორდი?', it: "Quale giocatore ha ricevuto più cartellini rossi nella storia della Liga?" },
    options: [
      { en: 'Pepe', ka: 'პეპე', it: "Pepe" },
      { en: 'Sergio Ramos', ka: 'სერხიო რამოსი', it: "Sergio Ramos" },
      { en: 'Diego Simeone', ka: 'დიეგო სიმეონე', it: "Diego Simeone" },
      { en: 'Fernando Hierro', ka: 'ფერნანდო იერო', it: "Fernando Hierro" },
    ],
    answer: 1,
    difficulty: 'medium',
  },
  {
    id: 'q4',
    q: { en: 'Which African player won the Ballon d\'Or in 1995?', ka: 'რომელმა აფრიკელმა მოთამაშემ მოიგო ოქროს ბურთი 1995 წელს?', it: "Quale calciatore africano ha vinto il Pallone d’oro nel 1995?" },
    options: [
      { en: 'Didier Drogba', ka: 'დიდიე დროგბა', it: "Didier Drogba" },
      { en: 'Samuel Eto\'o', ka: 'სამუელ ეტო\'ო', it: "Samuel Eto'o" },
      { en: 'George Weah', ka: 'ჯორჯ ვეა', it: "George Weah" },
      { en: 'Roger Milla', ka: 'როჟე მილა', it: "Roger Milla" },
    ],
    answer: 2,
    difficulty: 'medium',
  },
  {
    id: 'q5',
    q: { en: 'Which player won the Golden Boot at the 2014 Men\'s FIFA World Cup?', ka: 'რომელმა მოთამაშემ მოიგო ოქროს ბუცი 2014 წლის მამაკაცთა ფიფას მსოფლიო ჩემპიონატზე?', it: "Chi ha vinto la Scarpa d’oro ai Mondiali maschili del 2014?" },
    options: [
      { en: 'Thomas Müller', ka: 'თომას მიულერი', it: "Thomas Müller" },
      { en: 'Lionel Messi', ka: 'ლიონელ მესი', it: "Lionel Messi" },
      { en: 'James Rodríguez', ka: 'ხამეს როდრიგესი', it: "James Rodríguez" },
      { en: 'Robin van Persie', ka: 'რობინ ვან პერსი', it: "Robin van Persie" },
    ],
    answer: 2,
    difficulty: 'medium',
  },
  {
    id: 'q6',
    q: { en: 'Which manager has won the most UEFA Champions League titles?', ka: 'რომელ მწვრთნელს აქვს მოგებული უეფას ჩემპიონთა ლიგის ყველაზე მეტი ტიტული?', it: "Quale allenatore ha vinto più volte la UEFA Champions League?" },
    options: [
      { en: 'Pep Guardiola', ka: 'პეპ გვარდიოლა', it: "Pep Guardiola" },
      { en: 'Sir Alex Ferguson', ka: 'სერ ალექს ფერგიუსონი', it: "Sir Alex Ferguson" },
      { en: 'Carlo Ancelotti', ka: 'კარლო ანჩელოტი', it: "Carlo Ancelotti" },
      { en: 'Zinedine Zidane', ka: 'ზინედინ ზიდანი', it: "Zinedine Zidane" },
    ],
    answer: 2,
    difficulty: 'medium',
  },
  {
    id: 'q7',
    q: { en: 'Who scored the winning goal in extra time during the 2010 World Cup final?', ka: 'ვინ გაიტანა გამარჯვების გოლი დამატებით დროში 2010 წლის მსოფლიო ჩემპიონატის ფინალში?', it: "Chi ha segnato il gol decisivo ai supplementari nella finale dei Mondiali del 2010?" },
    options: [
      { en: 'David Villa', ka: 'დავიდ ვილია', it: "David Villa" },
      { en: 'Fernando Torres', ka: 'ფერნანდო ტორესი', it: "Fernando Torres" },
      { en: 'Xavi', ka: 'ჩავი', it: "Xavi" },
      { en: 'Andrés Iniesta', ka: 'ანდრეს ინიესტა', it: "Andrés Iniesta" },
    ],
    answer: 3,
    difficulty: 'medium',
  },
  {
    id: 'q8',
    q: { en: 'Which team won the 2004 UEFA European Championship in a massive upset?', ka: 'რომელმა გუნდმა მოიგო 2004 წლის უეფას ევროპის ჩემპიონატი მოულოდნელი გამარჯვებით?', it: "Quale nazionale ha vinto a sorpresa gli Europei del 2004?" },
    options: [
      { en: 'Portugal', ka: 'პორტუგალია', it: "Portogallo" },
      { en: 'Denmark', ka: 'დანია', it: "Danimarca" },
      { en: 'Greece', ka: 'საბერძნეთი', it: "Grecia" },
      { en: 'Czech Republic', ka: 'ჩეხეთის რესპუბლიკა', it: "Repubblica Ceca" },
    ],
    answer: 2,
    difficulty: 'medium',
  },
  {
    id: 'q9',
    q: { en: 'Which English team was the first to win the European Cup in 1968?', ka: 'რომელი ინგლისური გუნდი იყო პირველი, რომელმაც 1968 წელს ევროპის თასი მოიგო?', it: "Quale squadra inglese ha vinto per prima la Coppa dei Campioni nel 1968?" },
    options: [
      { en: 'Liverpool', ka: 'ლივერპული', it: "Liverpool" },
      { en: 'Manchester United', ka: 'მანჩესტერ იუნაიტედი', it: "Manchester United" },
      { en: 'Nottingham Forest', ka: 'ნოტინგემ ფორესტი', it: "Nottingham Forest" },
      { en: 'Aston Villa', ka: 'ასტონ ვილა', it: "Aston Villa" },
    ],
    answer: 1,
    difficulty: 'medium',
  },
  {
    id: 'q10',
    q: { en: 'Which club won the 2003-04 UEFA Champions League under Jose Mourinho?', ka: 'რომელმა კლუბმა მოიგო 2003-04 წლების უეფას ჩემპიონთა ლიგა ჟოზე მოურინიოს ხელმძღვანელობით?', it: "Quale squadra ha vinto la UEFA Champions League 2003-04 con José Mourinho in panchina?" },
    options: [
      { en: 'Chelsea', ka: 'ჩელსი', it: "Chelsea" },
      { en: 'Inter Milan', ka: 'ინტერი', it: "Inter" },
      { en: 'FC Porto', ka: 'პორტუ', it: "Porto" },
      { en: 'AS Monaco', ka: 'მონაკო', it: "Monaco" },
    ],
    answer: 2,
    difficulty: 'medium',
  },
  {
    id: 'q11',
    q: { en: 'What was the original name of Manchester United when the club was founded in 1878?', ka: 'რა იყო მანჩესტერ იუნაიტედის თავდაპირველი სახელი, როდესაც კლუბი 1878 წელს დაარსდა?', it: "Come si chiamava il Manchester United quando fu fondato nel 1878?" },
    options: [
      { en: 'Manchester Central FC', ka: 'მანჩესტერ ცენტრალ ფკ', it: "Manchester Central FC" },
      { en: 'Newton Heath LYR Football Club', ka: 'ნიუტონ ჰით LYR საფეხბურთო კლუბი', it: "Newton Heath LYR Football Club" },
      { en: 'Stretford End FC', ka: 'სტრეტფორდ ენდ ფკ', it: "Stretford End FC" },
      { en: 'Salford City Rovers', ka: 'სალფორდ სიტი როვერსი', it: "Salford City Rovers" },
    ],
    answer: 1,
    difficulty: 'hard',
  },
  {
    id: 'q12',
    q: { en: 'Which club did Thierry Henry play for immediately before joining Arsenal in 1999?', ka: 'რომელ კლუბში თამაშობდა ტიერი ანრი 1999 წელს არსენალში გადასვლამდე?', it: "In quale squadra giocava Thierry Henry subito prima di passare all’Arsenal nel 1999?" },
    options: [
      { en: 'AS Monaco', ka: 'ას მონაკო', it: "Monaco" },
      { en: 'Barcelona', ka: 'ბარსელონა', it: "Barcellona" },
      { en: 'Juventus', ka: 'იუვენტუსი', it: "Juventus" },
      { en: 'Paris Saint-Germain', ka: 'პარი სენ-ჟერმენი', it: "Paris Saint-Germain" },
    ],
    answer: 2,
    difficulty: 'hard',
  },
  {
    id: 'q13',
    q: { en: 'Who was the first football player to cost over €100 million in a transfer?', ka: 'ვინ იყო პირველი ფეხბურთელი, რომლის ტრანსფერიც 100 მილიონ ევროზე მეტი დაჯდა?', it: "Chi è stato il primo calciatore a costare più di 100 milioni di euro?" },
    options: [
      { en: 'Cristiano Ronaldo', ka: 'კრიშტიანუ რონალდუ', it: "Cristiano Ronaldo" },
      { en: 'Paul Pogba', ka: 'პოლ პოგბა', it: "Paul Pogba" },
      { en: 'Gareth Bale', ka: 'გარეთ ბეილი', it: "Gareth Bale" },
      { en: 'Neymar', ka: 'ნეიმარი', it: "Neymar" },
    ],
    answer: 2,
    difficulty: 'hard',
  },
  {
    id: 'q14',
    q: { en: 'Which player has made the most appearances in Premier League history?', ka: 'რომელ მოთამაშეს აქვს ჩატარებული ყველაზე მეტი მატჩი პრემიერ ლიგის ისტორიაში?', it: "Chi ha collezionato più presenze nella storia della Premier League?" },
    options: [
      { en: 'Ryan Giggs', ka: 'რაიან გიგზი', it: "Ryan Giggs" },
      { en: 'Frank Lampard', ka: 'ფრენკ ლემპარდი', it: "Frank Lampard" },
      { en: 'James Milner', ka: 'ჯეიმს მილნერი', it: "James Milner" },
      { en: 'Gareth Barry', ka: 'გარეთ ბარი', it: "Gareth Barry" },
    ],
    answer: 3,
    difficulty: 'hard',
  },
  {
    id: 'q15',
    q: { en: 'Who is the highest-scoring defender in the history of professional football?', ka: 'ვინ არის ყველაზე მეტი გოლის ავტორი მცველი პროფესიონალური ფეხბურთის ისტორიაში?', it: "Qual è il difensore che ha segnato più gol nella storia del calcio professionistico?" },
    options: [
      { en: 'Roberto Carlos', ka: 'რობერტო კარლოსი', it: "Roberto Carlos" },
      { en: 'Sergio Ramos', ka: 'სერხიო რამოსი', it: "Sergio Ramos" },
      { en: 'Ronald Koeman', ka: 'რონალდ კუმანი', it: "Ronald Koeman" },
      { en: 'Franz Beckenbauer', ka: 'ფრანც ბეკენბაუერი', it: "Franz Beckenbauer" },
    ],
    answer: 2,
    difficulty: 'hard',
  },
  {
    id: 'q16',
    q: { en: 'Which player holds the record for the most goals in a single Men\'s World Cup tournament (13 goals)?', ka: 'რომელ მოთამაშეს ეკუთვნის რეკორდი ერთ მსოფლიო ჩემპიონატზე გატანილი ყველაზე მეტი გოლით (13 გოლი)?', it: "Chi detiene il record di gol in una singola edizione dei Mondiali maschili (13 reti)?" },
    options: [
      { en: 'Just Fontaine', ka: 'ჟიუსტ ფონტენი', it: "Just Fontaine" },
      { en: 'Gerd Müller', ka: 'გერდ მიულერი', it: "Gerd Müller" },
      { en: 'Miroslav Klose', ka: 'მიროსლავ კლოზე', it: "Miroslav Klose" },
      { en: 'Pelé', ka: 'პელე', it: "Pelé" },
    ],
    answer: 0,
    difficulty: 'hard',
  },
  {
    id: 'q17',
    q: { en: 'Which African nation won the gold medal in men\'s football at the 1996 Olympic Games?', ka: 'რომელმა აფრიკულმა ქვეყანამ მოიპოვა ოქროს მედალი ვაჟთა ფეხბურთში 1996 წლის ოლიმპიურ თამაშებზე?', it: "Quale nazionale africana ha vinto l’oro nel calcio maschile alle Olimpiadi del 1996?" },
    options: [
      { en: 'Cameroon', ka: 'კამერუნი', it: "Camerun" },
      { en: 'Senegal', ka: 'სენეგალი', it: "Senegal" },
      { en: 'Ghana', ka: 'განა', it: "Ghana" },
      { en: 'Nigeria', ka: 'ნიგერია', it: "Nigeria" },
    ],
    answer: 3,
    difficulty: 'hard',
  },
  {
    id: 'q18',
    q: { en: 'Who is the all-time leading goalscorer in the French Ligue 1?', ka: 'ვინ არის საფრანგეთის ლიგა 1-ის ყველა დროის საუკეთესო ბომბარდირი?', it: "Chi è il miglior marcatore di sempre della Ligue 1 francese?" },
    options: [
      { en: 'Kylian Mbappé', ka: 'კილიან მბაპე', it: "Kylian Mbappé" },
      { en: 'Jean-Pierre Papin', ka: 'ჟან-პიერ პაპენი', it: "Jean-Pierre Papin" },
      { en: 'Delio Onnis', ka: 'დელიო ონისი', it: "Delio Onnis" },
      { en: 'Thierry Henry', ka: 'ტიერი ანრი', it: "Thierry Henry" },
    ],
    answer: 2,
    difficulty: 'hard',
  },
];

// The bank is authored in English, Georgian and Italian. Other locales read English.
function resolve(row: LocalizedTrivia, locale: MiniLocale): TriviaQuestion {
  const key = locale === 'ka' || locale === 'it' ? locale : 'en';
  return {
    ...row,
    q: row.q[key],
    options: row.options.map((o) => o[key]),
  };
}

export function getTrivia(locale: MiniLocale): TriviaQuestion[] {
  return BANK.map((row) => resolve(row, locale));
}

export function getHardQuestions(locale: MiniLocale): TriviaQuestion[] {
  return getTrivia(locale).filter((q) => q.difficulty === 'hard');
}

// Back-compat for the /dev pages and not-yet-localized callers.
export const TRIVIA: TriviaQuestion[] = getTrivia('en');
export const HARD_QUESTIONS: TriviaQuestion[] = getHardQuestions('en');
