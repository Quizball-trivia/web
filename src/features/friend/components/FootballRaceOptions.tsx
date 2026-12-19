"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";

/**
 * The tournaments a Football Horserace room can be pinned to, and the most players each one seats fairly (mirrors the
 * current data release; the server checks again at the start and refuses a group it cannot deal).
 */
const TOURNAMENTS: ReadonlyArray<{ id: string; seats: number; label: Record<"en" | "es" | "ka" | "tr" | "ru" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar", string> }> = [
  { id: "WC", seats: 4, label: { en: "World Cup", es: "Mundial", ka: "მსოფლიო ჩემპიონატი", tr: "Dünya Kupası", ru: "Чемпионат мира", pt: "Copa do Mundo", de: "Weltmeisterschaft", id: "Piala Dunia", ar: "كأس العالم", it: "Coppa del Mondo", fr: "Coupe du monde", el: "Μουντιάλ" } },
  { id: "EURO", seats: 4, label: { en: "Euros", es: "Eurocopa", ka: "ევროპის ჩემპიონატი", tr: "Avrupa Şampiyonası", ru: "Чемпионат Европы", pt: "Eurocopa", de: "Europameisterschaft", id: "Piala Eropa", ar: "بطولة أمم أوروبا", it: "Europei", fr: "Euro", el: "Euro" } },
  { id: "COPA", seats: 3, label: { en: "Copa América", es: "Copa América", ka: "კოპა ამერიკა", tr: "Copa América", ru: "Кубок Америки", pt: "Copa América", de: "Copa América", id: "Copa América", ar: "كوبا أمريكا", it: "Copa América", fr: "Copa América", el: "Copa América" } },
  { id: "AFCON", seats: 3, label: { en: "Africa Cup of Nations", es: "Copa Africana", ka: "აფრიკის ერთა თასი", tr: "Afrika Uluslar Kupası", ru: "Кубок африканских наций", pt: "Copa Africana de Nações", de: "Afrika-Cup", id: "Piala Afrika", ar: "كأس الأمم الأفريقية", it: "Coppa d’Africa", fr: "Coupe d’Afrique des nations", el: "Κύπελλο Εθνών Αφρικής" } },
  { id: "ASIA", seats: 3, label: { en: "Asian Cup", es: "Copa Asiática", ka: "აზიის თასი", tr: "Asya Kupası", ru: "Кубок Азии", pt: "Copa da Ásia", de: "Asienmeisterschaft", id: "Piala Asia", ar: "كأس آسيا", it: "Coppa d’Asia", fr: "Coupe d’Asie", el: "Κύπελλο Ασίας" } },
  { id: "GOLD", seats: 2, label: { en: "Gold Cup", es: "Copa Oro", ka: "ოქროს თასი", tr: "Altın Kupa", ru: "Золотой кубок КОНКАКАФ", pt: "Copa Ouro da CONCACAF", de: "Gold Cup", id: "Piala Emas", ar: "الكأس الذهبية", it: "Gold Cup", fr: "Gold Cup", el: "Gold Cup" } },
  { id: "WCQ", seats: 4, label: { en: "World Cup qualifiers", es: "Eliminatorias", ka: "მსოფლიო ჩემპიონატის შესარჩევი", tr: "Dünya Kupası elemeleri", ru: "Отборочные к чемпионату мира", pt: "Eliminatórias da Copa do Mundo", de: "WM-Qualifikation", id: "Kualifikasi Piala Dunia", ar: "تصفيات كأس العالم", it: "Qualificazioni ai Mondiali", fr: "Qualifications pour la Coupe du monde", el: "Προκριματικά Μουντιάλ" } },
  { id: "EUROQ", seats: 3, label: { en: "Euro qualifiers", es: "Clasificación Eurocopa", ka: "ევროს შესარჩევი", tr: "Avrupa Şampiyonası elemeleri", ru: "Отборочные к чемпионату Европы", pt: "Eliminatórias da Eurocopa", de: "EM-Qualifikation", id: "Kualifikasi Piala Eropa", ar: "تصفيات أمم أوروبا", it: "Qualificazioni agli Europei", fr: "Qualifications pour l’Euro", el: "Προκριματικά Euro" } },
  { id: "NL", seats: 3, label: { en: "Nations League", es: "Liga de Naciones", ka: "ერთა ლიგა", tr: "Uluslar Ligi", ru: "Лига наций", pt: "Liga das Nações", de: "Nations League", id: "Liga Negara-Negara", ar: "دوري الأمم الأوروبية", it: "Nations League", fr: "Ligue des nations", el: "Nations League" } },
  { id: "ALL", seats: 4, label: { en: "All internationals", es: "Todos los partidos", ka: "ყველა მატჩი", tr: "Tüm maçlar", ru: "Все международные матчи", pt: "Todas as partidas internacionais", de: "Alle Länderspiele", id: "Semua laga internasional", ar: "جميع المباريات الدولية", it: "Tutte le nazionali", fr: "Tous les matchs internationaux", el: "Όλοι οι διεθνείς αγώνες" } },
];

export function readFootballRaceTournament(raw: Record<string, unknown> | null | undefined): string {
  return TOURNAMENTS.find((t) => t.id === raw?.tournament)?.id ?? "random";
}

const chip = (selected: boolean, enabled: boolean) => cn(
  "min-h-9 rounded-full px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed",
  selected ? "bg-brand-blue text-white" : "bg-white/[0.07] text-white/75",
  enabled && !selected && "hover:bg-white/[0.12]",
  !enabled && !selected && "opacity-45",
);

/** The host picks the tournament (or random, the big ones most often); a tournament too small for the room is off. */
export function FootballRaceOptions({ options, memberCount, canEdit, onChange }: {
  options: Record<string, unknown> | null;
  memberCount: number;
  canEdit: boolean;
  onChange: (options: Record<string, unknown>) => void;
}) {
  const { t, locale } = useLocale();
  const lang = locale === "es" || locale === "ka" || locale === "tr" || locale === "ru" || locale === "pt" || locale === "de" || locale === "fr" || locale === "el" || locale === "it" || locale === "id" || locale === "ar" ? locale : "en";
  const current = readFootballRaceTournament(options);
  const choices = [{ id: "random", seats: 4, label: t("friend.roomTournamentRandom") }, ...TOURNAMENTS.map((x) => ({ id: x.id, seats: x.seats, label: x.label[lang] }))];
  return (
    <div className="mt-1 flex w-full flex-col gap-2 text-left">
      <fieldset disabled={!canEdit} className="min-w-0">
        <legend className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-white/55">{t("friend.roomOptionTournament")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {choices.map((choice) => {
            const selected = current === choice.id;
            const fits = memberCount <= choice.seats;
            return (
              <button key={choice.id} type="button" aria-pressed={selected} data-race-tournament={choice.id} disabled={!fits && !selected}
                title={fits ? undefined : t("friend.roomTournamentTooSmall")}
                onClick={() => canEdit && !selected && onChange({ tournament: choice.id })} className={chip(selected, canEdit && fits)}>
                {choice.label}
              </button>
            );
          })}
        </div>
      </fieldset>
      {TOURNAMENTS.some((x) => x.id === current && memberCount > x.seats) && (
        <p role="status" className="text-[11px] font-semibold text-brand-yellow">{t("friend.roomTournamentTooSmall")}</p>
      )}
      {!canEdit && <p className="text-[11px] text-white/50">{t("friend.roomOptionsHostOnly")}</p>}
    </div>
  );
}
