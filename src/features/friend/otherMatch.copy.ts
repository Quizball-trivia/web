import type { Locale } from '@/lib/i18n/messages';

/** A friend's invite opened, or a room asked for, while a match of another game is still running. */
export const OTHER_MATCH_COPY: Record<Locale, { title: string; body: string }> = {
  en: { title: "You're still in another match", body: "Finish it or leave it, then try again." },
  ka: { title: "ჯერ კიდევ სხვა მატჩში ხარ", body: "დაასრულე ან დატოვე ის და შემდეგ თავიდან სცადე." },
  es: { title: "Sigues en otra partida", body: "Termínala o abandónala y vuelve a intentarlo." },
  tr: { title: "Hâlâ başka bir maçtasın", body: "Maçı bitir ya da çık, sonra tekrar dene." },
  ru: { title: "Ты ещё в другом матче", body: "Заверши его или выйди, а потом попробуй ещё раз." },
  pt: { title: "Você ainda está em outra partida", body: "Termine ou saia dela e tente de novo." },
  de: { title: "Du bist noch in einem anderen Match", body: "Beende oder verlasse es und versuche es dann erneut." },
  fr: { title: "Tu es encore dans un autre match", body: "Termine-le ou quitte-le, puis réessaie." },
  el: { title: "Είσαι ακόμα σε άλλον αγώνα", body: "Τελείωσέ τον ή βγες από αυτόν και μετά δοκίμασε ξανά." },
  ar: { title: "ما زلت في مباراة أخرى", body: "أنهِها أو غادرها، ثم حاول من جديد." },
  it: { title: "Sei ancora in un'altra partita", body: "Finiscila o abbandonala, poi riprova." },
  id: { title: "Kamu masih di pertandingan lain", body: "Selesaikan atau tinggalkan dulu, lalu coba lagi." },
};
