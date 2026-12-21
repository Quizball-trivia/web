"use client";

import Link from "next/link";
import { useLocale } from "@/contexts/LocaleContext";
import type { Locale } from "@/lib/i18n/locale";

interface GateCopy { loading: string; title: string; text: string; retry: string; back: string }
const COPY: Record<Locale, GateCopy> = {
  en: { loading: "Loading the questions…", title: "The questions didn't load", text: "Check your connection and try again.", retry: "Try again", back: "Back to Play" },
  es: { loading: "Cargando las preguntas…", title: "No se cargaron las preguntas", text: "Revisa tu conexión e inténtalo de nuevo.", retry: "Reintentar", back: "Volver a Jugar" },
  ka: { loading: "კითხვები იტვირთება…", title: "კითხვები ვერ ჩაიტვირთა", text: "შეამოწმე ინტერნეტი და კიდევ სცადე.", retry: "კიდევ სცადე", back: "თამაშებზე დაბრუნება" },
  tr: { loading: "Sorular yükleniyor…", title: "Sorular yüklenemedi", text: "Bağlantını kontrol edip tekrar dene.", retry: "Tekrar dene", back: "Oyunlara dön" },
  ru: { loading: "Загружаем вопросы…", title: "Вопросы не загрузились", text: "Проверь соединение и попробуй ещё раз.", retry: "Повторить", back: "Назад к играм" },
  pt: { loading: "Carregando as perguntas…", title: "As perguntas não carregaram", text: "Verifique sua conexão e tente novamente.", retry: "Tentar novamente", back: "Voltar aos jogos" },
  de: { loading: "Fragen werden geladen…", title: "Die Fragen wurden nicht geladen", text: "Prüfe deine Verbindung und versuch es noch einmal.", retry: "Erneut versuchen", back: "Zurück zu den Spielen" },
  fr: { loading: "Chargement des questions…", title: "Les questions n’ont pas chargé", text: "Vérifie ta connexion et réessaie.", retry: "Réessayer", back: "Retour aux jeux" },
  el: { loading: "Φόρτωση ερωτήσεων…", title: "Οι ερωτήσεις δεν φορτώθηκαν", text: "Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.", retry: "Δοκίμασε ξανά", back: "Πίσω στα παιχνίδια" },
  ar: { loading: "جارٍ تحميل الأسئلة…", title: "لم يتم تحميل الأسئلة", text: "تحقق من اتصالك بالإنترنت وحاول مجددا.", retry: "حاول مجددًا", back: "العودة إلى اللعب" },
  it: { loading: "Caricamento delle domande…", title: "Le domande non si sono caricate", text: "Controlla la connessione e riprova.", retry: "Riprova", back: "Torna ai giochi" },
  id: { loading: "Memuat pertanyaan…", title: "Pertanyaan gagal dimuat", text: "Periksa koneksimu lalu coba lagi.", retry: "Coba lagi", back: "Kembali ke Main" },
};

/** What a match shows before it has its questions: loading, or what went wrong with a way to try again. */
export function QuestionsGate({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { locale } = useLocale();
  const c = COPY[locale as Locale] ?? COPY.en;
  if (!failed) return (
    <div role="status" className="m-auto flex flex-col items-center gap-3 px-4 py-20 text-sm font-semibold text-white/70" data-questions-loading>
      <span aria-hidden className="size-7 animate-spin rounded-full border-2 border-white/20 border-t-brand-yellow motion-reduce:animate-none" />
      {c.loading}
    </div>
  );
  return (
    <div role="alert" className="m-auto w-full max-w-sm px-4 py-20 text-center font-poppins" data-questions-error>
      <p className="text-lg font-black text-white">{c.title}</p>
      <p className="mt-1.5 text-sm text-white/65">{c.text}</p>
      <button type="button" onClick={onRetry} className="mt-5 w-full rounded-xl bg-brand-green px-4 py-3 text-sm font-black uppercase text-black">{c.retry}</button>
      <Link href="/play" className="mt-3 inline-block px-4 py-2 text-sm font-bold text-white/70 hover:text-white">{c.back}</Link>
    </div>
  );
}
