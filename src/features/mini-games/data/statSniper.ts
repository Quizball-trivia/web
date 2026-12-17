/**
 * Stat Sniper mock data — "closest guess" numeric football stats. Values are
 * real-world figures (rounded, prototype bank). The slider spans min..max;
 * scoring is proximity within a quarter of the span.
 */

import type { MiniLocale } from '../lib/i18n';

// This bank holds real figures, so it stays out of French and Greek: fr and el read English.
type LocalizedText = Record<Exclude<MiniLocale, 'fr' | 'el'>, string> & { fr?: string; el?: string };

export interface SniperRound {
  id: string;
  prompt: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
}

interface LocalizedRound extends Omit<SniperRound, 'prompt' | 'unit'> {
  prompt: LocalizedText;
  unit: LocalizedText;
}

const BANK: LocalizedRound[] = [
  {
    id: 'ss1',
    prompt: { en: "Jude Bellingham's transfer fee to Real Madrid?", ka: 'ჯუდ ბელინგემის ტრანსფერის ღირებულება რეალ მადრიდში?', es: "¿Cuánto pagó el Real Madrid por Jude Bellingham?", tr: "Jude Bellingham'ın Real Madrid'e transfer bedeli?", ru: "Сколько «Реал Мадрид» заплатил за Джуда Беллингема?", pt: 'Quanto o Real Madrid pagou pela contratação de Jude Bellingham?', de: 'Wie hoch war Jude Bellinghams Ablöse zu Real Madrid?', it: "Quanto ha pagato il Real Madrid per Jude Bellingham?", id: "Berapa biaya transfer Jude Bellingham ke Real Madrid?", ar: "قيمة انتقال جود بيلينغهام إلى ريال مدريد (بالمليون يورو)؟" },
    unit: { en: '€M', ka: 'მლნ €', es: 'M€', tr: 'M€', ru: 'млн €', pt: '€ mi', de: 'Mio. €', it: "mln €", id: "€M", ar: "مليون €" },
    value: 103, min: 0, max: 200, step: 1,
  },
  {
    id: 'ss2',
    prompt: { en: "Neymar's world-record move to PSG?", ka: 'ნეიმარის მსოფლიო რეკორდული ტრანსფერი PSG-ში?', es: "¿Cuánto costó el traspaso récord de Neymar al PSG?", tr: "Neymar'ın PSG'ye dünya rekoru transferi?", ru: "Сколько стоил рекордный переход Неймара в ПСЖ?", pt: 'Quanto custou a transferência recorde de Neymar para o PSG?', de: 'Wie teuer war Neymars Rekordwechsel zu PSG?', it: "Quanto è costato il trasferimento record di Neymar al PSG?", id: "Berapa biaya transfer Neymar ke PSG yang memecahkan rekor dunia?", ar: "قيمة صفقة انتقال نيمار إلى باريس سان جيرمان التي حطمت الرقم القياسي العالمي؟" },
    unit: { en: '€M', ka: 'მლნ €', es: 'M€', tr: 'M€', ru: 'млн €', pt: '€ mi', de: 'Mio. €', it: "mln €", id: "€M", ar: "مليون €" },
    value: 222, min: 0, max: 300, step: 1,
  },
  {
    id: 'ss3',
    prompt: { en: 'Attendance at the 1950 World Cup final at the Maracanã?', ka: '1950 წლის მსოფლიო თასის ფინალის დამსწრეები მარაკანაზე?', es: "¿Cuántos espectadores hubo en la final del Mundial de 1950 en Maracaná?", tr: "1950 Dünya Kupası finalinde Maracanã'daki seyirci sayısı?", ru: 'Сколько зрителей было на финале чемпионата мира 1950 года на «Маракане»?', pt: 'Quantos torcedores foram à final da Copa do Mundo de 1950 no Maracanã?', de: 'Wie viele Zuschauer waren beim WM-Finale 1950 im Maracanã?', it: "Quanti spettatori c’erano al Maracanã per la finale dei Mondiali del 1950?", id: "Jumlah penonton final Piala Dunia 1950 di Maracanã?", ar: "عدد الحضور في نهائي كأس العالم 1950 على ملعب ماراكانا؟" },
    unit: { en: 'fans', ka: 'გულშემატკივარი', es: 'espectadores', tr: 'seyirci', ru: 'зрителей', pt: 'torcedores', de: 'Zuschauer', it: "spettatori", id: "penggemar", ar: "مشجعًا" },
    value: 199854, min: 0, max: 250000, step: 1000,
  },
  {
    id: 'ss4',
    prompt: { en: "Man City's record Premier League points in a season?", ka: 'მან სიტის რეკორდული ქულები პრემიერ ლიგის ერთ სეზონში?', es: "¿Cuál es el récord de puntos del Man City en una temporada de Premier League?", tr: "Man City'nin bir Premier Lig sezonundaki rekor puanı?", ru: "Рекордное количество очков «Манчестер Сити» за сезон в Премьер-лиге?", pt: 'Qual é o recorde de pontos do Man City em uma temporada da Premier League?', de: 'Wie viele Punkte holte Man City als Saisonrekord in der Premier League?', it: "Qual è il record di punti del Manchester City in una stagione di Premier League?", id: "Rekor poin Man City dalam satu musim Liga Inggris?", ar: "الرقم القياسي لمانشستر سيتي من النقاط في موسم واحد من الدوري الإنجليزي الممتاز؟" },
    unit: { en: 'points', ka: 'ქულა', es: 'puntos', tr: 'puan', ru: 'очков', pt: 'pontos', de: 'Punkte', it: "punti", id: "poin", ar: "نقاط" },
    value: 100, min: 50, max: 120, step: 1,
  },
  {
    id: 'ss5',
    prompt: { en: 'Most goals scored in a calendar year (Messi, 2012)?', ka: 'ყველაზე მეტი გოლი ერთ კალენდარულ წელს (მესი, 2012)?', es: "¿Cuántos goles marcó Messi en el año natural 2012, el récord?", tr: "Bir takvim yılında atılan en çok gol (Messi, 2012)?", ru: 'Рекорд по голам за календарный год (Месси, 2012)?', pt: 'Qual foi o recorde de gols em um ano civil (Messi, 2012)?', de: 'Wie viele Tore erzielte Messi 2012 in einem Kalenderjahr?', it: "Quanti gol ha segnato Messi nel 2012, stabilendo il record in un anno solare?", id: "Gol terbanyak dalam satu tahun kalender (Messi, 2012)?", ar: "أكبر عدد من الأهداف المسجلة في سنة ميلادية (ميسي، 2012)؟" },
    unit: { en: 'goals', ka: 'გოლი', es: 'goles', tr: 'gol', ru: 'голов', pt: 'gols', de: 'Tore', it: "gol", id: "gol", ar: "أهداف" },
    value: 91, min: 0, max: 120, step: 1,
  },
  {
    id: 'ss6',
    prompt: { en: 'Fastest men’s World Cup goal — seconds after kickoff?', ka: 'ყველაზე სწრაფი გოლი მსოფლიო თასზე — წამები კიკოფიდან?', es: "¿El gol más rápido de un Mundial masculino: segundos tras el saque?", tr: "En hızlı erkekler Dünya Kupası golü — başlama vuruşundan kaç saniye sonra?", ru: 'Самый быстрый гол на мужском чемпионате мира — через сколько секунд после стартового свистка?', pt: 'Gol mais rápido em uma Copa do Mundo masculina — quantos segundos depois do apito inicial?', de: 'Schnellstes Männer-WM-Tor – wie viele Sekunden nach Anpfiff?', it: "Dopo quanti secondi dal calcio d’inizio è stato segnato il gol più veloce dei Mondiali maschili?", id: "Gol tercepat di Piala Dunia putra — berapa detik setelah sepak mula?", ar: "أسرع هدف في كأس العالم للرجال — بعد كم ثانية من صافرة البداية؟" },
    unit: { en: 'seconds', ka: 'წამი', es: 'segundos', tr: 'saniye', ru: 'секунд', pt: 'segundos', de: 'Sekunden', it: "secondi", id: "detik", ar: "ثانية" },
    value: 11, min: 0, max: 60, step: 1,
  },
  {
    id: 'ss7',
    prompt: { en: "Real Madrid's total Champions League / European Cup titles?", ka: 'რეალ მადრიდის ჩემპიონთა ლიგის / ევროპის თასის ტიტულები ჯამში?', es: "¿Cuántas Champions / Copas de Europa tiene el Real Madrid?", tr: "Real Madrid'in toplam Şampiyonlar Ligi / Avrupa Kupası sayısı?", ru: "Сколько всего титулов Лиги чемпионов / Кубка европейских чемпионов у «Реал Мадрид»?", pt: 'Quantos títulos da Champions League / Copa dos Campeões da Europa o Real Madrid tem no total?', de: 'Wie viele Titel hat Real Madrid insgesamt in Champions League / Europapokal der Landesmeister?', it: "Quante Coppe dei Campioni e Champions League ha vinto in totale il Real Madrid?", id: "Total gelar Real Madrid di Liga Champions / Piala Eropa?", ar: "إجمالي ألقاب ريال مدريد في دوري أبطال أوروبا / كأس أوروبا؟" },
    unit: { en: 'titles', ka: 'ტიტული', es: 'títulos', tr: 'kupa', ru: 'титулов', pt: 'títulos', de: 'Titel', it: "titoli", id: "gelar", ar: "ألقاب" },
    value: 15, min: 0, max: 20, step: 1,
  },
  {
    id: 'ss8',
    prompt: { en: "Cristiano Ronaldo's men's international goals record?", ka: 'კრიშტიანუ რონალდუს გოლების რეკორდი ნაკრებში?', es: "¿Cuál es el récord de goles internacionales de Cristiano Ronaldo?", tr: "Cristiano Ronaldo'nun erkek millî takım gol rekoru?", ru: "Рекорд Криштиану Роналду по голам за мужскую сборную?", pt: 'Qual é o recorde de gols de Cristiano Ronaldo pela seleção masculina?', de: 'Wie viele Länderspieltore hat Cristiano Ronaldo bei den Männern?', it: "A quanti gol in nazionale corrisponde il record di Cristiano Ronaldo nel calcio maschile?", id: "Rekor gol Cristiano Ronaldo untuk timnas putra?", ar: "الرقم القياسي لكريستيانو رونالدو في عدد الأهداف الدولية مع منتخب بلاده؟" },
    unit: { en: 'goals', ka: 'გოლი', es: 'goles', tr: 'gol', ru: 'голов', pt: 'gols', de: 'Tore', it: "gol", id: "gol", ar: "أهداف" },
    value: 138, min: 0, max: 250, step: 1,
  },
  {
    id: 'ss9',
    prompt: { en: 'Career hat-tricks scored by Lionel Messi (club + country)?', ka: 'ლიონელ მესის ჰეთ-თრიქები კარიერაში (კლუბი + ნაკრები)?', es: "¿Cuántos hat-tricks ha marcado Messi en su carrera (club + selección)?", tr: "Lionel Messi'nin kariyer hat-trick sayısı (kulüp + millî takım)?", ru: 'Сколько хет-триков забил Лионель Месси за карьеру (за клубы и сборную)?', pt: 'Quantos hat-tricks Lionel Messi marcou na carreira (clubes + seleção)?', de: 'Wie viele Hattricks erzielte Lionel Messi in seiner Karriere (Verein + Nationalmannschaft)?', it: "Quante triplette ha segnato Lionel Messi in carriera tra club e nazionale?", id: "Jumlah hat-trick Lionel Messi sepanjang karier (klub + timnas)?", ar: "عدد الثلاثيات التي سجلها ليونيل ميسي في مسيرته (مع الأندية والمنتخب)؟" },
    unit: { en: 'hat-tricks', ka: 'ჰეთ-თრიქი', es: 'hat-tricks', tr: 'hat-trick', ru: 'хет-триков', pt: 'hat-tricks', de: 'Hattricks', it: "triplette", id: "hat-trick", ar: "ثلاثيات" },
    value: 57, min: 0, max: 100, step: 1,
  },
  {
    id: 'ss10',
    prompt: { en: 'In which year did Lev Yashin win his Ballon d’Or?', ka: 'რომელ წელს მოიგო ლევ იაშინმა ოქროს ბურთი?', es: "¿En qué año ganó Lev Yashin el Balón de Oro?", tr: "Lev Yashin Ballon d'Or'u hangi yıl kazandı?", ru: 'В каком году Лев Яшин получил «Золотой мяч»?', pt: 'Em que ano Lev Yashin ganhou a Bola de Ouro?', de: 'In welchem Jahr gewann Lev Yashin seinen Ballon d’Or?', it: "In che anno Lev Yashin ha vinto il Pallone d’oro?", id: "Pada tahun berapa Lev Yashin meraih Ballon d’Or?", ar: "في أي عام فاز ليف ياشين بالكرة الذهبية؟" },
    unit: { en: 'year', ka: 'წელი', es: 'año', tr: 'yıl', ru: 'год', pt: 'ano', de: 'Jahr', it: "anno", id: "tahun", ar: "عام" },
    value: 1963, min: 1950, max: 2000, step: 1,
  },
];

export function getSniperRounds(locale: MiniLocale | 'pt' | 'de'): SniperRound[] {
  return BANK.map((r) => ({ ...r, prompt: r.prompt[locale] ?? r.prompt.en, unit: r.unit[locale] ?? r.unit.en }));
}

/** Proximity score: 100 at spot-on, fading to 0 at a quarter of the span away.
 *  Exact hits earn a +25 bullseye bonus. */
export function sniperScore(guess: number, round: SniperRound): number {
  if (guess === round.value) return 125;
  const span = round.max - round.min;
  const closeness = Math.abs(guess - round.value) / span;
  return Math.max(0, Math.round(100 * (1 - closeness * 4)));
}
