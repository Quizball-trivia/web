import type { Locale } from '@/lib/i18n/locale';
import type { Footballer, Formation, PositionGroup, SeasonSnapshot } from '@/features/auction/types';
import { FOOTBALLERS, SNAPSHOT_STAT_STEPS, getFootballerPlaceholderImage } from '@/features/auction/data';
import { footballGridStorageImageUrl } from '@/lib/football-grid/assets';

/**
 * Canonical lots for the training auction. Everything the tutorial asserts
 * (budgets, profits, chemistry, placings) derives from these numbers, so they
 * are authored, never generated: the SCOUT season (first snapshot) sets the
 * starting price and the LAST snapshot is the hidden value paid out at the hammer.
 */
export const TRAINING_FORMATION: Formation = {
  name: '1-1-1',
  required: { GK: 1, DEF: 0, MID: 1, FWD: 1 },
  rows: [
    { pos: 'FWD', count: 1 },
    { pos: 'MID', count: 1 },
    { pos: 'GK', count: 1 },
  ],
};

// These lots describe real players, so they stay out of French and Greek: fr and el read English.
type LocalizedHints = Record<Exclude<Locale, 'fr' | 'el'>, [string, string]> & { fr?: [string, string]; el?: [string, string] };
type LocalizedName = Record<Exclude<Locale, 'fr' | 'el'>, string> & { fr?: string; el?: string };

interface LotFixture {
  id: string;
  /** Reuses the live roster's artwork where it exists. */
  artworkId: string;
  /** Real portrait, relative to the public `imgs` bucket (same ids on every environment) — like the Grid training. */
  portrait: string;
  name: LocalizedName;
  positionGroup: PositionGroup;
  nationality: string;
  club: string;
  league: string;
  snapshots: SeasonSnapshot[];
  hints: LocalizedHints;
}

const LOTS: LotFixture[] = [
  {
    id: 'training-fwd-messi',
    artworkId: 'fwd-messi',
    portrait: 'players/55989ce0-0b52-4553-a11d-42c03f5b9da1.webp',
    name: { en: 'Lionel Messi', id: "Lionel Messi", ar: "ليونيل ميسي", it: 'Lionel Messi', ka: 'ლიონელ მესი', es: 'Lionel Messi', tr: 'Lionel Messi', ru: 'Лионель Месси', pt: 'Lionel Messi', de: 'Lionel Messi' },
    positionGroup: 'FWD',
    nationality: 'Argentina',
    club: 'FC Barcelona',
    league: 'La Liga',
    snapshots: [
      { season: '2006/07', league: 'La Liga', age: 19, apps: 26, goals: 14, assists: 3, valueEur: 26_000_000 },
      { season: '2009/10', league: 'La Liga', age: 22, apps: 35, goals: 34, assists: 11, valueEur: 80_000_000 },
      { season: '2012/13', league: 'La Liga', age: 25, apps: 32, goals: 46, assists: 12, valueEur: 120_000_000 },
    ],
    hints: {
      en: ['Wore the number 10 at Camp Nou for over a decade', 'Has won the Ballon d’Or eight times'],
      id: ["Mengenakan nomor 10 di Camp Nou selama lebih dari satu dekade", "Telah memenangkan Ballon d’Or delapan kali"],
      ar: ["ارتدى القميص رقم 10 في كامب نو لأكثر من عقد", "فاز بالكرة الذهبية 8 مرات"],
      it: ['Ha indossato la maglia numero 10 al Camp Nou per oltre un decennio', 'Ha vinto otto volte il Pallone d’oro'],
      ka: ['ათ წელზე მეტხანს ატარებდა მე-10 ნომერს კამპ ნოუზე', 'რვაჯერ აქვს მოგებული ოქროს ბურთი'],
      es: ['Llevó el 10 en el Camp Nou durante más de una década', 'Ha ganado el Balón de Oro ocho veces'],
      tr: ['Camp Nou’da on yıldan uzun süre 10 numarayı giydi', 'Sekiz kez Ballon d’Or kazandı'],
      ru: ['Больше десяти лет играл под номером 10 на «Камп Ноу»', 'Восемь раз выигрывал «Золотой мяч»'],
      pt: ['Usou a camisa 10 no Camp Nou por mais de uma década', 'Já ganhou a Bola de Ouro oito vezes'],
      de: ['Trug über ein Jahrzehnt lang die Nummer 10 im Camp Nou', 'Gewann achtmal den Ballon d’Or'],
    },
  },
  {
    id: 'training-mid-zidane',
    artworkId: 'mid-zidane',
    portrait: 'player-images/e4da368d-83e5-42c1-b1b2-4309d0299309.webp',
    name: { en: 'Zinedine Zidane', id: "Zinedine Zidane", ar: "زين الدين زيدان", it: 'Zinedine Zidane', ka: 'ზინედინ ზიდანი', es: 'Zinedine Zidane', tr: 'Zinedine Zidane', ru: 'Зинедин Зидан', pt: 'Zinedine Zidane', de: 'Zinedine Zidane' },
    positionGroup: 'MID',
    nationality: 'France',
    club: 'Real Madrid CF',
    league: 'La Liga',
    // Declining: the scout season is the peak, so paying above it is a loss.
    snapshots: [
      { season: '2001/02', league: 'La Liga', age: 29, apps: 31, goals: 7, assists: 6, valueEur: 75_000_000 },
      { season: '2003/04', league: 'La Liga', age: 31, apps: 33, goals: 6, assists: 8, valueEur: 55_000_000 },
      { season: '2005/06', league: 'La Liga', age: 33, apps: 29, goals: 9, assists: 8, valueEur: 25_000_000 },
    ],
    hints: {
      en: ['Headed two goals in a World Cup final', 'His last ever match ended with a red card in Berlin'],
      id: ["Mencetak dua gol lewat sundulan di final Piala Dunia", "Laga terakhirnya berakhir dengan kartu merah di Berlin"],
      ar: ["سجّل هدفين بالرأس في نهائي كأس العالم", "انتهت مباراته الأخيرة على الإطلاق ببطاقة حمراء في برلين"],
      it: ['Ha segnato due gol di testa in una finale dei Mondiali', 'La sua ultima partita si è conclusa con un cartellino rosso a Berlino'],
      ka: ['მსოფლიოს ფინალში ორი გოლი თავით გაიტანა', 'მისი უკანასკნელი მატჩი ბერლინში წითელი ბარათით დასრულდა'],
      es: ['Marcó dos goles de cabeza en una final del Mundial', 'Su último partido terminó con roja en Berlín'],
      tr: ['Bir Dünya Kupası finalinde kafayla iki gol attı', 'Son maçı Berlin’de kırmızı kartla bitti'],
      ru: ['Забил два гола головой в финале чемпионата мира', 'Его последний матч завершился удалением в Берлине'],
      pt: ['Marcou dois gols de cabeça em uma final da Copa do Mundo', 'Sua última partida terminou com um cartão vermelho em Berlim'],
      de: ['Erzielte zwei Kopfballtore in einem WM-Finale', 'Sein letztes Spiel endete in Berlin mit einer roten Karte'],
    },
  },
  {
    id: 'training-mid-iniesta',
    artworkId: 'mid-iniesta',
    portrait: 'players/a2d0edec-b0f0-4753-82fc-2063465443be.webp',
    name: { en: 'Andrés Iniesta', id: "Andrés Iniesta", ar: "أندريس إنييستا", it: 'Andrés Iniesta', ka: 'ანდრეს ინიესტა', es: 'Andrés Iniesta', tr: 'Andrés Iniesta', ru: 'Андрес Иньеста', pt: 'Andrés Iniesta', de: 'Andrés Iniesta' },
    positionGroup: 'MID',
    nationality: 'Spain',
    club: 'FC Barcelona',
    league: 'La Liga',
    snapshots: [
      { season: '2004/05', league: 'La Liga', age: 20, apps: 37, goals: 2, assists: 3, valueEur: 12_000_000 },
      { season: '2008/09', league: 'La Liga', age: 24, apps: 26, goals: 4, assists: 8, valueEur: 40_000_000 },
      { season: '2011/12', league: 'La Liga', age: 27, apps: 29, goals: 8, assists: 10, valueEur: 60_000_000 },
    ],
    hints: {
      en: ['Scored the winning goal of a World Cup final', 'Camp Nou called him “Don Andrés”'],
      id: ["Mencetak gol penentu kemenangan di final Piala Dunia", "Suporter Camp Nou menjulukinya “Don Andrés”"],
      ar: ["سجّل هدف الفوز في نهائي كأس العالم", "كان كامب نو يناديه «دون أندريس»"],
      it: ['Ha segnato il gol decisivo in una finale dei Mondiali', 'Al Camp Nou lo chiamavano “Don Andrés”'],
      ka: ['მსოფლიოს ფინალში გამარჯვების გოლი გაიტანა', 'კამპ ნოუზე „დონ ანდრესს“ ეძახდნენ'],
      es: ['Marcó el gol de la victoria en una final del Mundial', 'En el Camp Nou lo llamaban “Don Andrés”'],
      tr: ['Bir Dünya Kupası finalinde galibiyet golünü attı', 'Camp Nou ona “Don Andrés” derdi'],
      ru: ['Забил победный гол в финале чемпионата мира', 'На «Камп Ноу» его называли «Дон Андрес»'],
      pt: ['Marcou o gol da vitória em uma final da Copa do Mundo', 'No Camp Nou, ele era chamado de “Don Andrés”'],
      de: ['Erzielte das Siegtor in einem WM-Finale', 'Im Camp Nou nannten sie ihn „Don Andrés“'],
    },
  },
  {
    id: 'training-gk-casillas',
    artworkId: 'gk-casillas',
    portrait: 'players/46f4f931-c4da-4904-a559-eddd40d3aa87.webp',
    name: { en: 'Iker Casillas', id: "Iker Casillas", ar: "إيكر كاسياس", it: 'Iker Casillas', ka: 'იკერ კასილიასი', es: 'Iker Casillas', tr: 'Iker Casillas', ru: 'Икер Касильяс', pt: 'Iker Casillas', de: 'Iker Casillas' },
    positionGroup: 'GK',
    nationality: 'Spain',
    club: 'Real Madrid CF',
    league: 'La Liga',
    snapshots: [
      { season: '1999/00', league: 'La Liga', age: 18, apps: 27, goals: 0, assists: 0, cleanSheets: 9, conceded: 35, valueEur: 8_000_000 },
      { season: '2004/05', league: 'La Liga', age: 23, apps: 38, goals: 0, assists: 0, cleanSheets: 15, conceded: 28, valueEur: 30_000_000 },
      { season: '2008/09', league: 'La Liga', age: 27, apps: 38, goals: 0, assists: 0, cleanSheets: 17, conceded: 22, valueEur: 45_000_000 },
    ],
    hints: {
      en: ['Real Madrid’s first-choice keeper at 18', 'Captained Spain to a World Cup'],
      id: ["Menjadi penjaga gawang utama Real Madrid pada usia 18 tahun", "Menjadi kapten Spanyol saat menjuarai Piala Dunia"],
      ar: ["كان الحارس الأساسي لريال مدريد في سن 18", "قاد إسبانيا للفوز بكأس العالم"],
      it: ['A 18 anni era già il portiere titolare del Real Madrid', 'Da capitano ha guidato la Spagna alla vittoria dei Mondiali'],
      ka: ['18 წლისა რეალ მადრიდის ძირითადი მეკარე გახდა', 'ესპანეთის კაპიტნად მსოფლიო ჩემპიონატი მოიგო'],
      es: ['Portero titular del Real Madrid con 18 años', 'Capitaneó a España hasta ganar un Mundial'],
      tr: ['18 yaşında Real Madrid’in ilk kalecisiydi', 'İspanya’yı kaptan olarak Dünya Kupası’na taşıdı'],
      ru: ['В 18 лет был основным вратарём «Реал Мадрид»', 'Вывел сборную Испании к победе на чемпионате мира'],
      pt: ['Era o goleiro titular do Real Madrid aos 18 anos', 'Foi capitão da seleção espanhola na conquista da Copa do Mundo'],
      de: ['Mit 18 Stammtorwart von Real Madrid', 'Führte Spanien als Kapitän zum WM-Titel'],
    },
  },
];

export function trainingLotFootballer(index: number, locale: Locale): Footballer {
  const lot = LOTS[index];
  const artwork = FOOTBALLERS.find((f) => f.id === lot.artworkId)?.imageUrl;
  const hints = lot.hints[locale] ?? lot.hints.en;
  return {
    id: lot.id,
    name: lot.name[locale] ?? lot.name.en,
    positionGroup: lot.positionGroup,
    value: lot.snapshots[lot.snapshots.length - 1].valueEur,
    startingPrice: lot.snapshots[0].valueEur,
    startingPriceOrigin: { source: 'scout_season', season: lot.snapshots[0].season },
    clues: [...SNAPSHOT_STAT_STEPS, ...hints],
    snapshots: lot.snapshots,
    nationality: lot.nationality,
    club: lot.club,
    league: lot.league,
    imageUrl: footballGridStorageImageUrl(lot.portrait) ?? artwork ?? getFootballerPlaceholderImage(lot.artworkId),
  };
}

export const TRAINING_LOT_COUNT = LOTS.length;
