import { DAILY_MAX_SCORE, DAILY_ROUNDS, MAX_SCORE, ROUNDS_PER_DAY, type RoundOutcome, type RoundResult } from "./buscaminas.logic";

export type ShareLocale = "es" | "en" | "ka" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";
const LETTER: Record<RoundOutcome, string> = { perfect: "p", banked: "b", mine: "m" };
const OUTCOME: Record<string, RoundOutcome> = { p: "perfect", b: "banked", m: "mine" };
/** A daily run shares its 5 squares; links shared before the daily run existed carry all 20. */
const CODE = /^(\d{1,5})-(\d{1,3})-([pbm]{5}|[pbm]{20})-(es|en|ka|tr|ru|pt|de|fr|el|it|id|ar)$/;
const MAX_FOR: Record<number, number> = { [DAILY_ROUNDS]: DAILY_MAX_SCORE, [ROUNDS_PER_DAY]: MAX_SCORE };

export interface ShareResult {
  number: number;
  score: number;
  outcomes: RoundOutcome[];
  locale: ShareLocale;
}

/** Compact, unsigned result code for share links (the daily run's rounds); purely cosmetic (it drives a preview image, nothing else). */
export function encodeShare(number: number, results: readonly RoundResult[], locale: string): string {
  const score = results.reduce((sum, r) => sum + r.points, 0);
  const shareLocale: ShareLocale = locale === "es" || locale === "ka" || locale === "tr" || locale === "ru" || locale === "pt" || locale === "de" || locale === "fr" || locale === "el" || locale === "it" || locale === "id" || locale === "ar" ? locale : "en";
  return `${number}-${score}-${results.map((r) => LETTER[r.outcome]).join("")}-${shareLocale}`;
}

export function decodeShare(code: string | null | undefined): ShareResult | null {
  if (!code || code.length > 40) return null;
  const match = CODE.exec(code);
  if (!match) return null;
  const number = Number(match[1]);
  const score = Number(match[2]);
  const max = MAX_FOR[match[3].length];
  if (number < 1 || max === undefined || score > max) return null;
  return { number, score, outcomes: [...match[3]].map((c) => OUTCOME[c]), locale: match[4] as ShareLocale };
}

export const SHARE_COPY: Record<ShareLocale, { brandA: string; brandB: string; points: string; challenge: string; title: (n: number, s: number) => string; description: string; open: string }> = {
  es: { brandA: "Buscaminas", brandB: "futbolero", points: "pts", challenge: "¿Me superás?", title: (n, s) => `Buscaminas futbolero #${n}: ${s} pts`, description: "16 jugadores, 12 cumplen la consigna y 4 son minas. ¿Cuántos puntos hacés vos?", open: "Jugar el Buscaminas futbolero" },
  en: { brandA: "Football", brandB: "Minesweeper", points: "pts", challenge: "Can you beat me?", title: (n, s) => `Football Minesweeper #${n}: ${s} pts`, description: "16 players, 12 fit the clue and 4 are mines. How many points can you get?", open: "Play Football Minesweeper" },
  ka: { brandA: "საფეხბურთო", brandB: "მაღაროები", points: "ქულა", challenge: "მაჯობებ?", title: (n, s) => `საფეხბურთო მაღაროები #${n}: ${s} ქულა`, description: "16 მოთამაშე, 12 შეესაბამება, 4 მაღაროა. რამდენ ქულას აიღებ?", open: "ითამაშე" },
  tr: { brandA: "Futbol", brandB: "Mayın Tarlası", points: "puan", challenge: "Beni geçebilir misin?", title: (n, s) => `Futbol Mayın Tarlası #${n}: ${s} puan`, description: "16 oyuncu, 12'si uyar, 4'ü mayın. Kaç puan alırsın?", open: "Oyna" },
  ru: { brandA: "Футбол", brandB: "Сапёр", points: "очк.", challenge: "Сможешь меня обыграть?", title: (n, s) => `Футбольный сапёр #${n}: ${s} очк.`, description: "16 игроков: 12 подходят под условие, а 4 — мины. Сколько очков наберёшь?", open: "Играть в футбольного сапёра" },
  pt: { brandA: "Futebol", brandB: "Campo Minado", points: "pts", challenge: "Você consegue me vencer?", title: (n, s) => `Campo Minado de Futebol #${n}: ${s} pts`, description: "16 jogadores, 12 atendem à dica e 4 são minas. Quantos pontos você consegue fazer?", open: "Jogue Campo Minado de Futebol" },
  de: { brandA: "Fußball", brandB: "Minesweeper", points: "Pkt.", challenge: "Schlägst du mich?", title: (n, s) => `Fußball-Minesweeper #${n}: ${s} Pkt.`, description: "16 Spieler, 12 passen zum Hinweis und 4 sind Minen. Wie viele Punkte schaffst du?", open: "Fußball-Minesweeper spielen" },
  id: { brandA: "Sepak Bola", brandB: "Minesweeper", points: "poin", challenge: "Bisa kalahkan saya?", title: (n, s) => `Minesweeper Sepak Bola #${n}: ${s} poin`, description: "16 pemain, 12 cocok dengan petunjuk dan 4 adalah ranjau. Berapa poin yang bisa kamu raih?", open: "Mainkan Minesweeper Sepak Bola" },
  ar: { brandA: "كرة القدم", brandB: "كاسحة الألغام", points: "نقطة", challenge: "هل تستطيع التفوق عليّ؟", title: (n, s) => `كاسحة ألغام كرة القدم #${n}: ${s} نقطة`, description: "16 لاعبًا، 12 منهم تنطبق عليهم المعلومة و4 ألغام. كم نقطة تستطيع أن تحصد؟", open: "العب كاسحة ألغام كرة القدم" },
  it: { brandA: "Campo", brandB: "minato", points: "Pt", challenge: "Riesci a battermi?", title: (n, s) => `Campo minato #${n}: ${s} ${s === 1 ? "punto" : "punti"}`, description: "16 calciatori, 12 corrispondono all’indizio e 4 sono mine. Quanti punti riesci a fare?", open: "Gioca a Campo minato" },
  fr: { brandA: "Démineur", brandB: "foot", points: "pts", challenge: "Tu peux me battre ?", title: (n, s) => `Démineur foot #${n} : ${s} pts`, description: "16 joueurs, 12 correspondent à l’indice et 4 sont des mines. Combien de points peux-tu marquer ?", open: "Jouer à Démineur foot" },
  el: { brandA: "Ποδοσφαιρικός", brandB: "ναρκαλιευτής", points: "πόντ.", challenge: "Μπορείς να με νικήσεις;", title: (n, s) => `Ποδοσφαιρικός ναρκαλιευτής #${n}: ${s} πόντ.`, description: "16 παίκτες, 12 ταιριάζουν στο στοιχείο και 4 είναι νάρκες. Πόσους πόντους μπορείς να κερδίσεις;", open: "Παίξε «Ποδοσφαιρικός ναρκαλιευτής»" },
};
