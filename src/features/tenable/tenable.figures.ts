import { asWordLocale, russianPlural } from "@/features/wordgames/copy";

/** Same units and words as the backend (tenable.figures.ts): "141 goals" / "141 goles" / "141 gol" / "141 გოლი". */
export type FigureUnit = "goals" | "apps" | "caps" | "titles" | "eur_m" | "assists" | "wins" | "points" | "seasons" | "year" | "none";
const WORDS: Record<Exclude<FigureUnit, "eur_m" | "year" | "none">, Record<"en" | "es" | "pt" | "de" | "fr" | "el" | "it" | "id" | "ar" | "tr" | "ka", [string, string]>> = {
  goals: { en: ["goal", "goals"], es: ["gol", "goles"], pt: ["gol", "gols"], de: ["Tor", "Tore"], id: ["gol", "gol"], ar: ["هدف", "أهداف"], it: ["gol", "gol"], fr: ["but", "buts"], el: ["γκολ", "γκολ"], tr: ["gol", "gol"], ka: ["გოლი", "გოლი"] },
  apps: { en: ["app", "apps"], es: ["partido", "partidos"], pt: ["partida", "partidas"], de: ["Spiel", "Spiele"], id: ["penampilan", "penampilan"], ar: ["مشاركة دولية", "مشاركات دولية"], it: ["presenza", "presenze"], fr: ["match", "matchs"], el: ["συμμετοχή", "συμμετοχές"], tr: ["maç", "maç"], ka: ["მატჩი", "მატჩი"] },
  caps: { en: ["cap", "caps"], es: ["partido", "partidos"], pt: ["partida", "partidas"], de: ["Länderspiel", "Länderspiele"], id: ["penampilan timnas", "penampilan timnas"], ar: ["مباراة دولية", "مباريات دولية"], it: ["presenza in nazionale", "presenze in nazionale"], fr: ["sélection", "sélections"], el: ["συμμετοχή", "συμμετοχές"], tr: ["maç", "maç"], ka: ["მატჩი", "მატჩი"] },
  titles: { en: ["title", "titles"], es: ["título", "títulos"], pt: ["título", "títulos"], de: ["Titel", "Titel"], id: ["gelar", "gelar"], ar: ["لقب", "ألقاب"], it: ["titolo", "titoli"], fr: ["titre", "titres"], el: ["τίτλος", "τίτλοι"], tr: ["kupa", "kupa"], ka: ["ტიტული", "ტიტული"] },
  assists: { en: ["assist", "assists"], es: ["asistencia", "asistencias"], pt: ["assistência", "assistências"], de: ["Vorlage", "Vorlagen"], id: ["asis", "asis"], ar: ["تمريرة حاسمة", "تمريرات حاسمة"], it: ["assist", "assist"], fr: ["passe décisive", "passes décisives"], el: ["ασίστ", "ασίστ"], tr: ["asist", "asist"], ka: ["საგოლე პასი", "საგოლე პასი"] },
  wins: { en: ["win", "wins"], es: ["victoria", "victorias"], pt: ["vitória", "vitórias"], de: ["Sieg", "Siege"], id: ["menang", "menang"], ar: ["فوز", "انتصارات"], it: ["vittoria", "vittorie"], fr: ["victoire", "victoires"], el: ["νίκη", "νίκες"], tr: ["galibiyet", "galibiyet"], ka: ["მოგება", "მოგება"] },
  points: { en: ["pt", "pts"], es: ["punto", "puntos"], pt: ["ponto", "pontos"], de: ["Punkt", "Punkte"], id: ["poin", "poin"], ar: ["نقطة", "نقطة"], it: ["pt", "Pt"], fr: ["pt", "pts"], el: ["βαθμός", "βαθμοί"], tr: ["puan", "puan"], ka: ["ქულა", "ქულა"] },
  seasons: { en: ["season", "seasons"], es: ["temporada", "temporadas"], pt: ["temporada", "temporadas"], de: ["Saison", "Saisons"], id: ["musim", "musim"], ar: ["موسم", "مواسم"], it: ["stagione", "stagioni"], fr: ["saison", "saisons"], el: ["σεζόν", "σεζόν"], tr: ["sezon", "sezon"], ka: ["სეზონი", "სეზონი"] },
};
/** 1 гол, 2 гола, 5 голов; a fraction takes the genitive singular (12,5 гола). */
const RU: Record<keyof typeof WORDS, [string, string, string]> = {
  goals: ["гол", "гола", "голов"], apps: ["матч", "матча", "матчей"], caps: ["матч", "матча", "матчей"], titles: ["титул", "титула", "титулов"],
  assists: ["ассист", "ассиста", "ассистов"], wins: ["победа", "победы", "побед"], points: ["очко", "очка", "очков"], seasons: ["сезон", "сезона", "сезонов"],
};

export function formatFigure(figure: { value: number; unit: FigureUnit } | null, rawLocale: string): string | null {
  if (!figure) return null;
  const locale = rawLocale === "pt" ? "pt" : rawLocale === "de" ? "de" : rawLocale === "it" ? "it" : rawLocale === "ar" ? "ar" : rawLocale === "id" ? "id" : rawLocale === "fr" ? "fr" : rawLocale === "el" ? "el" : asWordLocale(rawLocale);
  const { value, unit } = figure;
  if (unit === "none") return null;
  if (unit === "year") return String(Math.round(value));
  const n = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : locale === "de" ? "de-DE" : locale === "it" ? "it-IT" : locale === "ar" ? "ar-SA-u-nu-latn" : locale === "id" ? "id-ID" : locale === "fr" ? "fr-FR" : locale === "el" ? "el-GR" : locale === "en" ? "en-GB" : locale, { maximumFractionDigits: 1 }).format(value);
  if (unit === "eur_m") return locale === "es" ? `${n} M€` : locale === "pt" ? `€${n} mi` : locale === "de" ? `${n} Mio. €` : locale === "it" ? `${n} mln €` : locale === "ar" ? `${n} مليون €` : locale === "id" ? `${n} juta €` : locale === "fr" ? `${n} M€` : locale === "el" ? `${n} εκατ. €` : locale === "tr" ? `${n} milyon €` : locale === "ka" ? `€${n} მლნ` : locale === "ru" ? `${n} млн €` : `€${n}m`;
  if (locale === "ru") {
    const [one, few, many] = RU[unit];
    return `${n} ${Number.isInteger(value) ? russianPlural(value, one, few, many) : few}`;
  }
  const [one, many] = WORDS[unit][locale];
  return `${n} ${value === 1 || (locale === "fr" && value === 0) ? one : many}`;
}
