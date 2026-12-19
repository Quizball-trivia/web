import { CLUES_PER_ROUND, ROUNDS_PER_DAY, latestDay, pointsFor, puzzleNumber, releaseDay, type RoundResult } from "./pistas.logic";

export type ShareLocale = "es" | "en" | "ka" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
/** g/y/o: solved with ≤3 / ≤6 / more clues, r: missed — the same buckets as the emoji grid. */
const letterOf = (r: RoundResult) => (r.outcome === "missed" ? "r" : r.clues <= 3 ? "g" : r.clues <= 6 ? "y" : "o");
/** The points a colour can stand for: solved with clues 1–3 / 4–6 / 7–10 pays 10–8 / 7–5 / 4–1, a miss pays 0. */
const POINTS_OF: Record<string, readonly [min: number, max: number]> = {
  g: [pointsFor(3), pointsFor(1)],
  y: [pointsFor(6), pointsFor(4)],
  o: [pointsFor(CLUES_PER_ROUND), pointsFor(7)],
  r: [0, 0],
};
/** `pf-` keeps these apart from Buscaminas codes on the shared /r/ route. */
const CODE = /^pf-(\d{1,5})-(\d{1,3})-([gyor]{10})-(es|en|ka|tr|ru|pt|de|fr|el|it|id|ar)$/;

export interface PistasShareResult {
  number: number;
  score: number;
  letters: string;
  locale: ShareLocale;
}

export function encodePistasShare(number: number, results: readonly RoundResult[], locale: string): string {
  const score = results.reduce((sum, r) => sum + r.points, 0);
  const shareLocale: ShareLocale = locale === "es" || locale === "ka" || locale === "tr" || locale === "ru" || locale === "pt" || locale === "de" || locale === "fr" || locale === "el" || locale === "it" || locale === "id" || locale === "ar" ? locale : "en";
  return `pf-${number}-${score}-${results.map(letterOf).join("")}-${shareLocale}`;
}

/** The code only drives a preview card, but it must still describe a result that could exist: a released board and a score the grid can add up to. */
export function decodePistasShare(code: string | null | undefined, today: string = releaseDay()): PistasShareResult | null {
  if (!code || code.length > 40) return null;
  const match = CODE.exec(code);
  if (!match) return null;
  const number = Number(match[1]);
  const score = Number(match[2]);
  const letters = match[3];
  const latest = latestDay(today);
  if (!latest || number < 1 || number > puzzleNumber(latest) || letters.length !== ROUNDS_PER_DAY) return null;
  let min = 0;
  let max = 0;
  for (const letter of letters) {
    min += POINTS_OF[letter][0];
    max += POINTS_OF[letter][1];
  }
  if (score < min || score > max) return null;
  return { number, score, letters, locale: match[4] as ShareLocale };
}

export const PISTAS_SHARE_COPY: Record<ShareLocale, { brandA: string; brandB: string; points: string; challenge: string; title: (n: number, s: number) => string; description: string; open: string }> = {
  es: { brandA: "Pistas", brandB: "futboleras", points: "/100", challenge: "¿Me superás?", title: (n, s) => `Pistas futboleras #${n}: ${s}/100`, description: "10 jugadores ocultos, 10 pistas cada uno. Adiviná con menos pistas y sumá más puntos.", open: "Jugar Pistas futboleras" },
  en: { brandA: "Football", brandB: "Clues", points: "/100", challenge: "Can you beat me?", title: (n, s) => `Football Clues #${n}: ${s}/100`, description: "10 hidden players, 10 clues each. Guess with fewer clues to score more.", open: "Play Football Clues" },
  ka: { brandA: "საფეხბურთო", brandB: "მინიშნებები", points: "/100", challenge: "მაჯობებ?", title: (n, s) => `საფეხბურთო მინიშნებები #${n}: ${s}/100`, description: "10 დამალული მოთამაშე, თითოეულს 10 მინიშნება.", open: "ითამაშე" },
  tr: { brandA: "Futbolcu", brandB: "Tahmini", points: "/100", challenge: "Beni geçebilir misin?", title: (n, s) => `Futbolcu Tahmin Etme Oyunu #${n}: ${s}/100`, description: "10 gizli oyuncu, her birine 10 ipucu. Daha az ipucuyla bil, daha çok puan al.", open: "Oyna" },
  ru: { brandA: "Футбольные", brandB: "подсказки", points: "/100", challenge: "Сможешь меня обыграть?", title: (n, s) => `Футбольные подсказки #${n}: ${s}/100`, description: "10 загаданных игроков, по 10 подсказок на каждого. Угадывай с меньшим числом подсказок и набирай больше очков.", open: "Играть в «Футбольные подсказки»" },
  pt: { brandA: "Dicas", brandB: "de futebol", points: "/100", challenge: "Você consegue me vencer?", title: (n, s) => `Dicas de futebol #${n}: ${s}/100`, description: "10 jogadores ocultos, 10 dicas para cada um. Adivinhe com menos dicas para marcar mais pontos.", open: "Jogue Dicas de futebol" },
  de: { brandA: "Fußballer", brandB: "erraten", points: "/100", challenge: "Schlägst du mich?", title: (n, s) => `Fußballer erraten #${n}: ${s}/100`, description: "10 versteckte Spieler mit je 10 Hinweisen. Errate sie mit weniger Hinweisen und hol mehr Punkte.", open: "Fußballer erraten spielen" },
  id: { brandA: "Sepak Bola", brandB: "Petunjuk", points: "/100", challenge: "Bisa kalahkan saya?", title: (n, s) => `Tebak Pemain #${n}: ${s}/100`, description: "10 pemain tersembunyi, masing-masing dengan 10 petunjuk. Tebak dengan petunjuk sesedikit mungkin untuk mendapat skor lebih tinggi.", open: "Mainkan Tebak Pemain" },
  ar: { brandA: "كرة القدم", brandB: "التلميحات", points: "/100", challenge: "هل تستطيع التفوق عليّ؟", title: (n, s) => `خمن اللاعب #${n}: ${s}/100`, description: "10 لاعبين مخفيين، لكل منهم 10 تلميحات. خمن باستخدام تلميحات أقل لتحصل على نقاط أكثر.", open: "العب خمن اللاعب" },
  it: { brandA: "Indovina", brandB: "il calciatore", points: "/100", challenge: "Riesci a battermi?", title: (n, s) => `Indovina il calciatore #${n}: ${s}/100`, description: "10 calciatori nascosti, 10 indizi ciascuno. Indovina con meno indizi per fare più punti.", open: "Gioca a Indovina il calciatore" },
  fr: { brandA: "Devine", brandB: "le joueur", points: "/100", challenge: "Tu peux me battre ?", title: (n, s) => `Devine le joueur #${n} : ${s}/100`, description: "10 joueurs à deviner, 10 indices chacun. Devine avec moins d’indices pour marquer plus de points.", open: "Jouer à Devine le joueur" },
  el: { brandA: "Βρες τον", brandB: "ποδοσφαιριστή", points: "/100", challenge: "Μπορείς να με νικήσεις;", title: (n, s) => `Βρες τον ποδοσφαιριστή #${n}: ${s}/100`, description: "10 κρυφοί ποδοσφαιριστές, 10 στοιχεία για τον καθένα. Βρες τους με λιγότερα στοιχεία και κέρδισε περισσότερους βαθμούς.", open: "Παίξε Βρες τον ποδοσφαιριστή" },
};
