"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { trackEvent } from "@/lib/posthog";
import type { SeoPageLocale } from "@/lib/seo/game-page-routes";

type BuscaminasBannerLocale = SeoPageLocale | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar";

const TO_TRIVIA: Record<BuscaminasBannerLocale, { title: string; text: string }> = {
  es: { title: "¿Buscabas Minas de trivia?", text: "El juego de casillas con defensas ocultos, preguntas y monedas sigue aquí." },
  en: { title: "Looking for Trivia Mines?", text: "The tile game with hidden defenders, questions and coins is here." },
  ka: { title: "ეძებ ტრივია-მაღაროებს?", text: "უჯრების თამაში დამალული მცველებით, კითხვებით და ქოინებით აქაა." },
  tr: { title: "Bilgi Mayınları'nı mı arıyorsun?", text: "Gizli defanslı, sorulu ve jetonlu kare oyunu burada." },
  ru: { title: "Ищешь «Минное поле с викториной»?", text: "Игра с клетками, скрытыми защитниками, вопросами и монетами уже здесь." },
  pt: { title: "Procurando Minas de Trivia?", text: "O jogo de casas com defensores escondidos, perguntas e moedas está aqui." },
  de: { title: "Suchst du Quiz-Minenfeld?", text: "Das Kachelspiel mit versteckten Verteidigern, Fragen und Münzen findest du hier." },
  id: { title: "Cari Kuis Ranjau?", text: "Game ubin dengan bek tersembunyi, kuis sepak bola, dan koin sudah hadir." },
  ar: { title: "تبحث عن كاسحة الألغام التفاعلية؟", text: "لعبة المربعات مع مدافعين مخفيين وأسئلة وعملات أصبحت هنا." },
  it: { title: "Cerchi Campo minato a quiz?", text: "Il gioco con tessere, difensori nascosti, domande e monete è qui." },
  fr: { title: "Tu cherchais Terrain miné ?", text: "Le jeu de cases avec des défenseurs cachés, des questions et des pièces est ici." },
  el: { title: "Ψάχνεις το Ναρκοπέδιο ερωτήσεων;", text: "Το παιχνίδι με τετράγωνα, κρυμμένους αμυντικούς, ερωτήσεις και νομίσματα είναι εδώ." },
};

const COPY: Record<BuscaminasBannerLocale, { title: string; text: string }> = {
  es: { title: "¿Buscabas el buscaminas futbolero de jugadores?", text: "16 futbolistas, 12 cumplen la consigna y 4 son minas. 5 rondas rápidas, tablero nuevo cada día." },
  en: { title: "Looking for the player version?", text: "Football Minesweeper: 16 players, 12 fit the clue and 4 are mines. 5 quick rounds, a new board every day." },
  ka: { title: "ეძებ მოთამაშეების ვერსიას?", text: "საფეხბურთო მაღაროები: 16 მოთამაშე, 12 შეესაბამება, 4 მაღაროა. 5 სწრაფი რაუნდი, ყოველდღე ახალი დაფა." },
  tr: { title: "Oyunculu versiyonu mu arıyorsun?", text: "Futbol Mayın Tarlası: 16 oyuncu, 12'si ipucuna uyar, 4'ü mayın. 5 hızlı tur, her gün yeni tahta." },
  ru: { title: "Ищешь версию с игроками?", text: "Футбольный сапёр: 16 игроков, 12 подходят под подсказку, 4 — мины. 5 быстрых раундов, каждый день новое поле." },
  pt: { title: "Procurando a versão com jogadores?", text: "Campo Minado do Futebol: 16 jogadores, 12 combinam com a dica e 4 são minas. 5 rodadas rápidas, um tabuleiro novo por dia." },
  de: { title: "Suchst du die Version mit Spielern?", text: "Fußball-Minesweeper: 16 Spieler, 12 passen zum Hinweis und 4 sind Minen. 5 schnelle Runden, jeden Tag ein neues Spielfeld." },
  id: { title: "Cari versi tebak pemain?", text: "Minesweeper Sepak Bola: 16 pemain, 12 cocok dengan petunjuk dan 4 adalah ranjau. 5 babak cepat, papan baru setiap hari." },
  ar: { title: "تبحث عن نسخة اللاعبين؟", text: "كاسحة ألغام كرة القدم: 16 لاعبًا، 12 ينطبق عليهم التلميح و4 ألغام. 5 جولات سريعة، ولوحة جديدة كل يوم." },
  it: { title: "Cerchi la versione con i calciatori?", text: "Campo minato di calcio: 16 calciatori, 12 corrispondono all'indizio e 4 sono mine. 5 turni rapidi, una nuova griglia ogni giorno." },
  fr: { title: "Tu cherchais la version avec des joueurs ?", text: "Démineur foot : 16 joueurs, 12 correspondent à l’indice et 4 sont des mines. 5 manches rapides, un nouveau plateau chaque jour." },
  el: { title: "Ψάχνεις την έκδοση με τους παίκτες;", text: "Ποδοσφαιρικός ναρκαλιευτής: 16 παίκτες, 12 ταιριάζουν με το στοιχείο και 4 είναι νάρκες. 5 γρήγοροι γύροι, νέο ταμπλό κάθε μέρα." },
};

/** Sends Trivia Mines visitors who searched for the player-card game to Buscaminas futbolero. */
export function BuscaminasBanner({ locale, href, target = "buscaminas" }: { locale: BuscaminasBannerLocale; href: string; target?: "buscaminas" | "triviaMines" }) {
  const copy = target === "triviaMines" ? TO_TRIVIA[locale] : COPY[locale];
  return (
    <Link
      href={href}
      onClick={() => trackEvent("buscaminas_banner_click", { source_mode_id: target === "triviaMines" ? "buscaminas" : "triviaMines", target_mode_id: target, locale })}
      className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-brand-yellow bg-brand-yellow/10 px-4 py-3 transition-colors hover:bg-brand-yellow/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-base font-black leading-snug text-brand-yellow">{copy.title}</span>
        <span className="mt-0.5 block text-sm text-white/80">{copy.text}</span>
      </span>
      <ChevronRight className="size-6 shrink-0 text-brand-yellow" />
    </Link>
  );
}
