"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { RotateCcw, ArrowLeft } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { colors } from "@/lib/colors";
import { SignInLink } from "@/features/marketing/public/PublicLinks";

const poppins = { fontFamily: "'Poppins', sans-serif" };

interface DemoResultScreenProps {
  title: string;
  score: number;
  isMoney?: boolean;
  onReplay: () => void;
  onExit: () => void;
  /** Public game pages: a guest round, not an investor demo — neutral labels, no "demos". */
  embedded?: boolean;
  /** Sample rounds: the primary action is the real game (sign-in for guests, straight in for members). */
  cta?: { modeId: string; returnTo: string; onBeforeLeave?: () => void; label?: string };
  /** Coin samples: an explicit outcome line under the number (e.g. "You banked 240" / "The house kept your stake"). */
  subtitle?: string;
  /** Coin samples: a secondary action such as "Reset practice coins". */
  secondary?: { label: string; onClick: () => void };
  /** Shown under the primary action (Stat Sniper sample: play it with friends). */
  extra?: React.ReactNode;
}

const COPY = {
  en: { done: "Demo complete", round: "Round complete", saved: "money saved", score: "score", again: "Play again", demos: "Back to demos", exit: "Exit" },
  ka: { done: "დემო დასრულდა", round: "რაუნდი დასრულდა", saved: "შენახული თანხა", score: "ქულა", again: "თავიდან თამაში", demos: "დემოებზე დაბრუნება", exit: "გასვლა" },
  es: { done: "Demo completada", round: "Ronda completada", saved: "dinero conservado", score: "puntos", again: "Jugar de nuevo", demos: "Volver a las demos", exit: "Salir" },
  pt: { done: "Demo concluída", round: "Rodada concluída", saved: "dinheiro salvo", score: "pontuação", again: "Jogue de novo", demos: "Voltar às demos", exit: "Sair" },
  de: { done: "Demo abgeschlossen", round: "Runde abgeschlossen", saved: "Münzen gesichert", score: "Punkte", again: "Nochmal spielen", demos: "Zurück zu den Demos", exit: "Verlassen" },
  id: { done: "Demo selesai", round: "Babak selesai", saved: "uang tersisa", score: "skor", again: "Main lagi", demos: "Kembali ke demo", exit: "Keluar" },
  ar: { done: "اكتمل العرض التجريبي", round: "اكتملت الجولة", saved: "أموال تم توفيرها", score: "النتيجة", again: "العب مجددًا", demos: "العودة إلى العروض التجريبية", exit: "خروج" },
  it: { done: "Demo completata", round: "Turno completato", saved: "monete risparmiate", score: "punteggio", again: "Gioca ancora", demos: "Torna alle demo", exit: "Esci" },
  fr: { done: "Démo terminée", round: "Manche terminée", saved: "pièces sécurisées", score: "score", again: "Rejouer", demos: "Retour aux démos", exit: "Quitter" },
  el: { done: "Η δοκιμή ολοκληρώθηκε", round: "Ο γύρος ολοκληρώθηκε", saved: "νομίσματα που κράτησες", score: "σκορ", again: "Παίξε ξανά", demos: "Πίσω στα demos", exit: "Έξοδος" },
  tr: { done: "Demo tamamlandı", round: "Tur tamamlandı", saved: "kalan para", score: "puan", again: "Tekrar oyna", demos: "Demolara dön", exit: "Çık" },
} as const;
const PLAY_REAL = { en: "Play today's real challenge", ka: "ითამაშე დღევანდელი ნამდვილი გამოწვევა", es: "Juega el reto real de hoy", pt: "Jogue o desafio real de hoje", de: "Spiel die echte Tages-Challenge", id: "Mainkan tantangan sungguhan hari ini", ar: "العب تحدي اليوم الحقيقي", it: "Gioca alla sfida di oggi", fr: "Jouer au vrai défi du jour", el: "Παίξε τη σημερινή πρόκληση", tr: "Bugünün gerçek görevini oyna" } as const;

export function DemoResultScreen({ title, score, isMoney, onReplay, onExit, embedded = false, cta, subtitle, secondary, extra }: DemoResultScreenProps) {
  const { locale } = useLocale();
  const c = COPY[locale as keyof typeof COPY] ?? COPY.en;
  const playReal = PLAY_REAL[locale as keyof typeof PLAY_REAL] ?? PLAY_REAL.en;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-[24px] bg-brand-blue p-8 text-center shadow-2xl shadow-black/40"
      >
        {/* Brand-style cup (generated in the card-icon art style), not an emoji. */}
        <Image src="/assets/brand/result-trophy.webp" alt="" width={485} height={512} className="mx-auto h-24 w-auto object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.35)]" />
        <h2 className="mt-4 text-lg font-semibold text-white" style={poppins}>
          {title}
        </h2>
        <p className="mt-1 text-[13px] text-white/75" style={poppins}>
          {embedded ? c.round : c.done}
        </p>
        <div className="mt-5 text-4xl font-bold text-white" style={poppins}>
          {isMoney ? `$${score.toLocaleString(locale === "de" ? "de-DE" : locale === "it" ? "it-IT" : locale === "ar" ? "ar-SA-u-nu-latn" : locale === "id" ? "id-ID" : locale === "fr" ? "fr-FR" : locale === "el" ? "el-GR" : locale === "pt" ? "pt-BR" : undefined)}` : score}
        </div>
        <p className="mt-1 text-[12px] uppercase tracking-wide text-white/70" style={poppins}>
          {subtitle ?? (isMoney ? c.saved : c.score)}
        </p>
        <div className="mt-7 flex flex-col gap-3">
          {cta && (
            <span className="contents" onClickCapture={() => cta.onBeforeLeave?.()}>
            <SignInLink
              placement="sample_result"
              modeId={cta.modeId}
              returnTo={cta.returnTo}
              memberHref={cta.returnTo}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[28px] bg-brand-yellow text-sm font-semibold uppercase tracking-wide text-black transition-colors hover:bg-brand-yellow-deep"
            >
              {cta.label ?? playReal}
            </SignInLink>
            </span>
          )}
          {extra}
          <button
            type="button"
            onClick={onReplay}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[28px] text-sm font-semibold uppercase tracking-wide text-white transition-transform active:translate-y-[2px]"
            style={{ ...poppins, backgroundColor: cta ? "rgba(255,255,255,0.14)" : colors.green.base }}
          >
            <RotateCcw className="h-4 w-4" />
            {c.again}
          </button>
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[28px] bg-white/14 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white/20"
              style={poppins}
            >
              {secondary.label}
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[28px] bg-white/14 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white/20"
            style={poppins}
          >
            <ArrowLeft className="h-4 w-4" />
            {embedded ? c.exit : c.demos}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
