"use client";

import { WlChampionMedal, type WlMedalPlace } from "@/components/shared/WlChampionMedal";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/messages";

const THEMES: Record<WlMedalPlace, { border: string; glow: string; title: string }> = {
  1: {
    border: "border-brand-gold/60",
    glow: "shadow-[0_0_24px_rgba(255,215,0,0.18)]",
    title: "text-brand-gold",
  },
  2: {
    border: "border-white/30",
    glow: "shadow-[0_0_24px_rgba(255,255,255,0.10)]",
    title: "text-white/85",
  },
  3: {
    border: "border-brand-orange/50",
    glow: "shadow-[0_0_24px_rgba(255,150,0,0.14)]",
    title: "text-brand-orange",
  },
};

const TITLE_KEYS: Record<WlMedalPlace, MessageKey> = {
  1: "wlAward.title1",
  2: "wlAward.title2",
  3: "wlAward.title3",
};

interface WlChampionAchievementCardProps {
  place: WlMedalPlace;
  /** e.g. "9 აგვისტო 2026" — which weekend this podium was earned. */
  weekLabel?: string;
  className?: string;
  /** Season 3 profile (owner 12-04): no filled background or glow, a thin outline in the medal's colour. */
  flat?: boolean;
}

/** Profile achievement row for Weekend League podium finishers — the exact
 *  visual language of the World Cup card, one row per earned weekend. */
export function WlChampionAchievementCard({ place, weekLabel, className, flat = false }: WlChampionAchievementCardProps) {
  const { t } = useLocale();
  const theme = THEMES[place];
  return (
    <div
      className={cn(
        "relative flex items-center gap-3 overflow-hidden rounded-[14px] border-2 bg-surface-card px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3",
        theme.border,
        !flat && theme.glow,
        flat && "border bg-transparent shadow-none",
        className,
      )}
    >
      {!flat && <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ background: "radial-gradient(circle at 12% 50%, currentColor 0%, transparent 55%)" }}
      />}
      <WlChampionMedal place={place} className="w-11 shrink-0 sm:w-16" />
      <div className="min-w-0 flex-1">
        <div className={cn("font-poppins text-[12.5px] font-bold uppercase leading-tight sm:text-base", theme.title)}>
          {t(TITLE_KEYS[place])}
        </div>
        {weekLabel && (
          <div className="mt-0.5 font-poppins text-[10.5px] font-semibold text-white/55 sm:text-[12px]">
            {weekLabel}
          </div>
        )}
      </div>
    </div>
  );
}

export function isWlAwardSlug(eventSlug: string): boolean {
  // Exact family match — a prefix test would swallow typos and any future
  // unrelated "weekend-league*" event (review catch). The date must be a
  // REAL calendar date (2026-02-31 must not route here).
  const m = eventSlug.match(/^weekend-league-(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1])
    && d.getUTCMonth() === Number(m[2]) - 1
    && d.getUTCDate() === Number(m[3]);
}

const KA_MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი",
  "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const ES_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const PT_MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DE_MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember"];
const ID_MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const IT_MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const FR_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const EL_MONTHS = ["ιανουαρίου", "φεβρουαρίου", "μαρτίου", "απριλίου", "μαΐου", "ιουνίου",
  "ιουλίου", "αυγούστου", "σεπτεμβρίου", "οκτωβρίου", "νοεμβρίου", "δεκεμβρίου"];
const TR_MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
// Genitive: "8 августа 2026".
const RU_MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

/** Date-only label: "8 აგვისტო 2026" / "8 August 2026" — callers add their
 *  own framing ("Weekend League · ", the ceremony sentence). */
export function wlAwardWeekLabel(eventSlug: string, locale: Locale = "ka"): string | undefined {
  if (!isWlAwardSlug(eventSlug)) return undefined;
  const m = eventSlug.match(/(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return undefined;
  const months = locale === "ka" ? KA_MONTHS : locale === "es" ? ES_MONTHS : locale === "pt" ? PT_MONTHS : locale === "de" ? DE_MONTHS : locale === "it" ? IT_MONTHS : locale === "ar" ? AR_MONTHS : locale === "id" ? ID_MONTHS : locale === "fr" ? FR_MONTHS : locale === "el" ? EL_MONTHS : locale === "tr" ? TR_MONTHS : locale === "ru" ? RU_MONTHS : EN_MONTHS;
  const month = months[Number(m[2]) - 1] ?? m[2];
  return `${Number(m[3])} ${month} ${m[1]}`;
}
