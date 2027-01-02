import { cn } from "@/lib/utils";
import { asWordLocale } from "../copy";

/** Today's puzzle is not stored (yet): say so, and date the older one on screen, instead of passing it off as today's. */
const copy = {
  en: { title: "Today's puzzle isn't ready yet", older: (d: string) => `You're looking at an older one, from ${d}. It doesn't count for a ranking.`, board: (d: string) => `Ranking of ${d}` },
  es: { title: "El juego de hoy todavía no está listo", older: (d: string) => `Este es uno anterior, del ${d}. No suma al ranking.`, board: (d: string) => `Ranking del ${d}` },
  ka: { title: "დღევანდელი თამაში ჯერ მზად არ არის", older: (d: string) => `ეს ძველი თამაშია, თარიღი: ${d}. რეიტინგში არ ითვლება.`, board: (d: string) => `რეიტინგი: ${d}` },
  tr: { title: "Bugünün oyunu henüz hazır değil", older: (d: string) => `Bu daha eski bir oyun: ${d}. Sıralamaya sayılmaz.`, board: (d: string) => `Sıralama: ${d}` },
  ru: { title: "Сегодняшняя игра ещё не готова", older: (d: string) => `Это игра за прошлый день: ${d}. В рейтинг она не идёт.`, board: (d: string) => `Рейтинг за ${d}` },
  pt: { title: "O jogo de hoje ainda não está pronto", older: (d: string) => `Este é um jogo anterior, de ${d}. Não conta para o ranking.`, board: (d: string) => `Ranking de ${d}` },
  de: { title: "Das heutige Spiel ist noch nicht fertig", older: (d: string) => `Das hier ist ein älteres vom ${d}. Es zählt nicht für die Rangliste.`, board: (d: string) => `Rangliste vom ${d}` },
  fr: { title: "Le jeu du jour n’est pas encore prêt", older: (d: string) => `Voici un jeu plus ancien, du ${d}. Il ne compte pas pour le classement.`, board: (d: string) => `Classement du ${d}` },
  el: { title: "Το σημερινό παιχνίδι δεν είναι ακόμα έτοιμο", older: (d: string) => `Αυτό είναι παλαιότερο, με ημερομηνία ${d}. Δεν μετράει στην κατάταξη.`, board: (d: string) => `Κατάταξη: ${d}` },
  ar: { title: "لغز اليوم غير جاهز بعد", older: (d: string) => `أنت تشاهد لغزا أقدم من ${d}. ولا يُحتسب في التصنيف.`, board: (d: string) => `تصنيف ${d}` },
  it: { title: "Il gioco di oggi non è ancora pronto", older: (d: string) => `Questo è un gioco precedente, del ${d}. Non vale per la classifica.`, board: (d: string) => `Classifica del ${d}` },
  id: { title: "Teka-teki hari ini belum siap", older: (d: string) => `Kamu sedang melihat yang lebih lama, dari ${d}. Ini tidak dihitung untuk peringkat.`, board: (d: string) => `Peringkat ${d}` },
} as const;

/** "12 December 2026" in the player's language (a calendar day: never shifted by the device's time zone). */
export const longDay = (day: string, locale: string): string =>
  new Intl.DateTimeFormat(locale === "es" ? "es-AR" : locale === "en" ? "en-GB" : locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));

/** Today has no stored puzzle: only once the index of stored days was read for this very day. */
export const isTodayMissing = (versions: Record<string, number> | null | undefined, indexDay: string | null, today: string, contentStart: string): boolean =>
  versions != null && indexDay === today && today >= contentStart && !(today in versions);

const gone = {
  en: "The game you were sent isn't available.",
  es: "El juego que te enviaron no está disponible.",
  ka: "თამაში, რომელიც გამოგიგზავნეს, მიუწვდომელია.",
  tr: "Sana gönderilen oyun mevcut değil.",
  ru: "Игра, которую тебе прислали, недоступна.",
  pt: "O jogo que te enviaram não está disponível.",
  de: "Das Spiel, das du bekommen hast, ist nicht verfügbar.",
  fr: "Le jeu qu’on t’a envoyé n’est pas disponible.",
  el: "Το παιχνίδι που σου έστειλαν δεν είναι διαθέσιμο.",
  ar: "اللعبة التي أُرسلت إليك غير متاحة.",
  it: "Il gioco che ti hanno inviato non è disponibile.",
  id: "Permainan yang dikirim kepadamu tidak tersedia.",
} as const;

/** The day a friend's link names cannot be played: what the button opens is the player's own. */
export function LinkGoneNote({ locale }: { locale: string }) {
  return <p role="status" data-link-gone className="rounded-2xl border border-dashed border-line bg-line/30 px-4 py-3 text-left text-sm font-bold text-white">{gone[asWordLocale(locale)]}</p>;
}

/** A ranking's heading: "Today's ranking" only when the board shown is today's; an older one carries its date. */
export const boardHeading = (title: string, shownDay: string | null | undefined, today: string, locale: string): string =>
  shownDay && shownDay < today ? copy[asWordLocale(locale)].board(longDay(shownDay, locale)) : title;

export function TodayMissingNote({ locale, day, className }: { locale: string; day: string | null; className?: string }) {
  const c = copy[asWordLocale(locale)];
  return (
    <div role="status" data-today-missing className={cn("rounded-2xl border border-dashed border-line bg-line/30 px-4 py-3 text-left", className)}>
      <p className="text-sm font-bold text-white">{c.title}</p>
      {day && <p className="mt-0.5 text-xs text-white/70">{c.older(longDay(day, locale))}</p>}
    </div>
  );
}
