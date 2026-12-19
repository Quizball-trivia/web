import { COMPLETE_BONUS, CATEGORIES_PER_DAY, latestDay, puzzleNumber, releaseDay, type Tier } from "./ultimo.logic";

export type ShareLocale = "es" | "en" | "ka" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
const LETTER: Record<Tier, string> = { complete: "c", good: "g", some: "s", none: "n" };
const TIER: Record<string, Tier> = { c: "complete", g: "good", s: "some", n: "none" };
/** `ue-` keeps these apart from Buscaminas and Pistas codes on the shared /r/ route. */
const CODE = /^ue-(\d{1,5})-(\d{1,3})-([cgsn]{5})-(es|en|ka|tr|ru|pt|de|fr|el|it|id|ar)$/;

export interface UltimoShareResult {
  number: number;
  score: number;
  tiers: Tier[];
  locale: ShareLocale;
}

export function encodeUltimoShare(number: number, score: number, tiers: readonly Tier[], locale: string): string {
  const shareLocale: ShareLocale = locale === "es" || locale === "ka" || locale === "tr" || locale === "ru" || locale === "pt" || locale === "de" || locale === "fr" || locale === "el" || locale === "it" || locale === "id" || locale === "ar" ? locale : "en";
  return `ue-${number}-${score}-${tiers.map((t) => LETTER[t]).join("")}-${shareLocale}`;
}

/**
 * The code only drives a preview card, but it must still describe a result that could exist: a released board, and
 * a score the tiles allow (a whole list pays at least 8 + the bonus; "none" pays nothing; at most 60 + bonus each).
 */
export function decodeUltimoShare(code: string | null | undefined, today: string = releaseDay()): UltimoShareResult | null {
  if (!code || code.length > 40) return null;
  const match = CODE.exec(code);
  if (!match) return null;
  const number = Number(match[1]);
  const score = Number(match[2]);
  const tiers = [...match[3]].map((l) => TIER[l]);
  const latest = latestDay(today);
  if (!latest || number < 1 || number > puzzleNumber(latest) || tiers.length !== CATEGORIES_PER_DAY) return null;
  const min = tiers.reduce((sum, t) => sum + (t === "complete" ? 8 + COMPLETE_BONUS : t === "none" ? 0 : 1), 0);
  const max = tiers.reduce((sum, t) => sum + (t === "complete" ? 60 + COMPLETE_BONUS : t === "none" ? 0 : 59), 0);
  if (score < min || score > max) return null;
  return { number, score, tiers, locale: match[4] as ShareLocale };
}

export const ULTIMO_SHARE_COPY: Record<ShareLocale, { brandA: string; brandB: string; points: string; challenge: string; title: (n: number, s: number) => string; description: string; open: string }> = {
  es: { brandA: "Último en pie", brandB: "futbolero", points: "pts", challenge: "¿Aguantas más que yo?", title: (n, s) => `Último en pie futbolero #${n}: ${s} pts`, description: "5 categorías por día. Nombra todas las respuestas que puedas antes de que se acabe el reloj.", open: "Jugar Último en pie" },
  en: { brandA: "Last Answer", brandB: "Standing", points: "pts", challenge: "Can you last longer?", title: (n, s) => `Last Answer Standing #${n}: ${s} pts`, description: "5 football categories a day. Name as many answers as you can before the clock runs out.", open: "Play Last Answer Standing" },
  ka: { brandA: "ბოლომდე", brandB: "დარჩენილი", points: "ქულა", challenge: "უფრო დიდხანს გაძლებ?", title: (n, s) => `ბოლომდე დარჩენილი #${n}: ${s} ქულა`, description: "დღეში 5 საფეხბურთო კატეგორია. დაასახელე რაც შეიძლება მეტი პასუხი, სანამ დრო ამოიწურება.", open: "ითამაშე" },
  tr: { brandA: "Futbolcu", brandB: "Sayma", points: "puan", challenge: "Benden uzun dayanabilir misin?", title: (n, s) => `Futbolcu Sayma Oyunu #${n}: ${s} puan`, description: "Günde 5 futbol kategorisi. Süre bitmeden olabildiğince çok cevap say.", open: "Oyna" },
  ru: { brandA: "Последний ответ", brandB: "на ногах", points: "очк.", challenge: "Сможешь продержаться дольше?", title: (n, s) => `Последний ответ на ногах #${n}: ${s} очк.`, description: "Каждый день — 5 футбольных категорий. Назови как можно больше ответов, пока не вышло время.", open: "Играть в «Последний ответ на ногах»" },
  pt: { brandA: "Última resposta", brandB: "em pé", points: "pts", challenge: "Você consegue aguentar mais?", title: (n, s) => `Última resposta em pé #${n}: ${s} pts`, description: "5 categorias de futebol por dia. Diga o máximo de respostas que puder antes que o tempo acabe.", open: "Jogue Última resposta em pé" },
  de: { brandA: "Nenne", brandB: "alle!", points: "Pkt.", challenge: "Hältst du länger durch als ich?", title: (n, s) => `Nenne alle! #${n}: ${s} Pkt.`, description: "Jeden Tag 5 Fußballkategorien. Nenne so viele Antworten wie möglich, bevor die Zeit abläuft.", open: "Jetzt spielen" },
  id: { brandA: "Jawaban Terakhir", brandB: "Bertahan Terakhir", points: "poin", challenge: "Bisa bertahan lebih lama?", title: (n, s) => `Pemain Terakhir #${n}: ${s} poin`, description: "5 kategori sepak bola setiap hari. Sebutkan jawaban sebanyak mungkin sebelum waktu habis.", open: "Mainkan Pemain Terakhir" },
  ar: { brandA: "آخر إجابة", brandB: "صامد حتى النهاية", points: "نقطة", challenge: "هل يمكنك الصمود مدة أطول؟", title: (n, s) => `آخر لاعب صامد #${n}: ${s} نقطة`, description: "5 فئات كرة قدم يوميًا. اذكر أكبر عدد ممكن من الإجابات قبل نفاد الوقت.", open: "العب آخر لاعب صامد" },
  it: { brandA: "Ultimo", brandB: "in gioco", points: "Pt", challenge: "Riesci a resistere più a lungo?", title: (n, s) => `Ultimo in gioco #${n}: ${s} pt`, description: "5 categorie di calcio al giorno. Nomina più calciatori che puoi prima che finisca il tempo.", open: "Gioca a Ultimo in gioco" },
  fr: { brandA: "Cite-les", brandB: "tous !", points: "pts", challenge: "Tu peux tenir plus longtemps ?", title: (n, s) => `Cite-les tous ! #${n} : ${s} pts`, description: "5 catégories de football par jour. Cite autant de réponses que possible avant la fin du chrono.", open: "Jouer à Cite-les tous !" },
  el: { brandA: "Βρες τους", brandB: "όλους!", points: "βαθ.", challenge: "Μπορείς να αντέξεις περισσότερο;", title: (n, s) => `Βρες τους όλους! #${n}: ${s} βαθ.`, description: "5 κατηγορίες ποδοσφαίρου την ημέρα. Ονόμασε όσες περισσότερες απαντήσεις μπορείς πριν τελειώσει ο χρόνος.", open: "Παίξε Βρες τους όλους!" },
};
