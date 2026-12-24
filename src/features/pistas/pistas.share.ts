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
  es: { brandA: "¿Quién", brandB: "soy?", points: "/100", challenge: "¿Me superas?", title: (n, s) => `¿Quién soy? #${n}: ${s}/100`, description: "10 futbolistas ocultos, 10 pistas cada uno. Adivina con menos pistas y suma más puntos.", open: "Jugar a ¿Quién soy?" },
  en: { brandA: "Who", brandB: "Am I?", points: "/100", challenge: "Can you beat me?", title: (n, s) => `Who Am I? #${n}: ${s}/100`, description: "10 hidden footballers, 10 clues each. Guess with fewer clues to score more.", open: "Play Who Am I?" },
  ka: { brandA: "ვინ", brandB: "ვარ მე?", points: "/100", challenge: "მაჯობებ?", title: (n, s) => `ვინ ვარ მე? #${n}: ${s}/100`, description: "10 დამალული ფეხბურთელი, თითოეულს 10 მინიშნება.", open: "ითამაშე" },
  tr: { brandA: "Ben", brandB: "Kimim?", points: "/100", challenge: "Beni geçebilir misin?", title: (n, s) => `Ben Kimim? #${n}: ${s}/100`, description: "10 gizli futbolcu, her birine 10 ipucu. Daha az ipucuyla bil, daha çok puan al.", open: "Oyna" },
  ru: { brandA: "Кто", brandB: "я?", points: "/100", challenge: "Сможешь меня обыграть?", title: (n, s) => `Кто я? #${n}: ${s}/100`, description: "10 загаданных футболистов, по 10 подсказок на каждого. Угадывай с меньшим числом подсказок и набирай больше очков.", open: "Играть в «Кто я?»" },
  pt: { brandA: "Quem", brandB: "sou eu?", points: "/100", challenge: "Você consegue me vencer?", title: (n, s) => `Quem sou eu? #${n}: ${s}/100`, description: "10 jogadores de futebol ocultos, 10 dicas para cada um. Adivinhe com menos dicas para marcar mais pontos.", open: "Jogar Quem sou eu?" },
  de: { brandA: "Wer", brandB: "bin ich?", points: "/100", challenge: "Schlägst du mich?", title: (n, s) => `Wer bin ich? #${n}: ${s}/100`, description: "10 versteckte Fußballer mit je 10 Hinweisen. Errate sie mit weniger Hinweisen und hol mehr Punkte.", open: "„Wer bin ich?“ spielen" },
  id: { brandA: "Siapa", brandB: "Aku?", points: "/100", challenge: "Bisa kalahkan saya?", title: (n, s) => `Siapa Aku? #${n}: ${s}/100`, description: "10 pemain bola tersembunyi, masing-masing dengan 10 petunjuk. Tebak dengan petunjuk sesedikit mungkin untuk mendapat skor lebih tinggi.", open: "Mainkan Siapa Aku?" },
  ar: { brandA: "من", brandB: "أنا؟", points: "/100", challenge: "هل تستطيع التفوق عليّ؟", title: (n, s) => `من أنا؟ #${n}: ${s}/100`, description: "10 لاعبي كرة قدم مخفيين، لكل منهم 10 تلميحات. خمن باستخدام تلميحات أقل لتحصل على نقاط أكثر.", open: "العب «من أنا؟»" },
  it: { brandA: "Chi", brandB: "sono?", points: "/100", challenge: "Riesci a battermi?", title: (n, s) => `Chi sono? #${n}: ${s}/100`, description: "10 calciatori nascosti, 10 indizi ciascuno. Indovina con meno indizi per fare più punti.", open: "Gioca a Chi sono?" },
  fr: { brandA: "Qui", brandB: "suis-je ?", points: "/100", challenge: "Tu peux me battre ?", title: (n, s) => `Qui suis-je ? #${n} : ${s}/100`, description: "10 footballeurs à deviner, 10 indices chacun. Devine avec moins d’indices pour marquer plus de points.", open: "Jouer à Qui suis-je ?" },
  el: { brandA: "Ποιος", brandB: "είμαι;", points: "/100", challenge: "Μπορείς να με νικήσεις;", title: (n, s) => `Ποιος είμαι; #${n}: ${s}/100`, description: "10 κρυφοί ποδοσφαιριστές, 10 στοιχεία για τον καθένα. Βρες τους με λιγότερα στοιχεία και κέρδισε περισσότερους βαθμούς.", open: "Παίξε «Ποιος είμαι;»" },
};
