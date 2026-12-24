import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locale";
import { DAILY_COLLECTION_SLUG, PUBLIC_GAMES_FOLDER } from "./game-page-paths";

export { PUBLIC_GAMES_FOLDER, DAILY_COLLECTION_SLUG } from "./game-page-paths";

/**
 * Addresses of the public game pages, without their texts: safe for client code and the middleware. The texts live in
 * game-pages.ts and game-page-details.ts (over 1 MB in twelve languages), which only server pages may import.
 */
export type GamePageSection = "daily" | "games";

/** What a link to a game page needs. */
export interface GamePageLink {
  /** Canonical (English) slug; also the manifest key. */
  slug: string;
  section: GamePageSection;
  /** Where "Play" sends the visitor (the auth-gated app route). */
  playPath: string;
  /** DemoModeArt slug for the hero illustration. */
  artSlug: string;
  /** Translated URL slugs; locales not listed use the canonical slug. */
  slugs?: Partial<Record<Locale, string>>;
}

/** Locales with a public game page body; the rest (tr today) get the hub only and English pages from the cards. */
export const SEO_PAGE_LOCALES = ["en", "ka", "es", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"] as const satisfies readonly Locale[];
export type SeoPageLocale = (typeof SEO_PAGE_LOCALES)[number];
export const isSeoPageLocale = (locale: Locale): locale is SeoPageLocale => (SEO_PAGE_LOCALES as readonly Locale[]).includes(locale);

/** Public games live under a localized folder: /en/football-games/…, /es/juegos-de-futbol/…, /tr/futbol-oyunlari/…. */

/**
 * Slugs follow docs/SEO-GAME-NAMING-AUDIT-2026-09-30.md: ES renames only where the old slug matched no
 * search intent, TR localizes only the searched names; KA follows EN. tiki-taka-toe stays (ranking URL).
 * RU (docs/SEO-GAME-NAMING-RU-2026-10-15.md): every page gets a Latin-transliterated Russian slug.
 * PT (docs/SEO-GAME-NAMING-PT-2026-10-21.md): Brazilian Portuguese search names, accents stripped.
 * FR (docs/SEO-GAME-NAMING-FR-2026-11-06.md): French search names, accents stripped, apostrophes as hyphens.
 */
export const LOCALIZED_SLUGS: Record<string, Partial<Record<Locale, string>>> = {
  "football-tic-tac-toe": { ar: "إكس-أو-كرة-القدم", id: "tic-tac-toe-sepak-bola", it: "tris-di-calcio", es: "tiki-taka-toe", tr: "futbol-xox", ru: "futbolnye-krestiki-noliki", pt: "jogo-da-velha-de-futebol", de: "fussball-tic-tac-toe" , fr: "morpion-foot", el: "podosfairiki-triliza" },
  auction: { ar: "مزاد-اللاعبين", id: "lelang-pemain-bola", it: "asta-calciatori", es: "subasta", ru: "futbolnyy-auktsion", pt: "leilao-de-jogadores", de: "fussball-auktion" , fr: "encheres-foot", el: "dimoprasia-podosfairiston" },
  friendly: { ar: "اختبار-مع-الأصدقاء", id: "kuis-bola-bersama-teman", it: "quiz-calcio-con-amici", es: "partido-amistoso", ru: "viktorina-s-drugom", pt: "quiz-de-futebol-com-amigos", de: "fussball-quiz-mit-freunden" , fr: "quiz-foot-entre-amis", el: "podosfairiko-kouiz-me-filous" },
  "true-or-false-football": { ar: "صح-أم-خطأ", id: "benar-atau-salah-sepak-bola", it: "vero-o-falso-calcio", es: "verdadero-o-falso", ru: "pravda-ili-lozh", pt: "verdadeiro-ou-falso-futebol", de: "wahr-oder-falsch-fussball" , fr: "vrai-ou-faux-foot", el: "sosto-i-lathos-podosfairo" },
  "higher-or-lower": { ar: "أعلى-أم-أقل", id: "lebih-tinggi-atau-lebih-rendah", it: "higher-or-lower-calcio", es: "higher-or-lower-futbolero", ru: "higher-or-lower", pt: "higher-or-lower", de: "higher-or-lower" , fr: "higher-or-lower", el: "higher-or-lower" },
  "card-detective": { ar: "خمن-بطاقة-اللاعب", id: "tebak-kartu-pemain", it: "indovina-la-carta", es: "cartas-de-jugadores", ru: "ugaday-po-kartochke", pt: "adivinhe-o-jogador-pela-carta", de: "spielerkarte-erraten" , fr: "devine-la-carte-foot", el: "vres-ton-paikti-apo-tin-karta" },
  "guess-the-goal": { ar: "خمن-الهدف", id: "tebak-gol", it: "indovina-il-gol", es: "adivina-el-gol", ru: "ugaday-gol", pt: "adivinhe-o-gol", de: "tor-erraten" , fr: "devine-le-but", el: "vres-to-gkol" },
  "career-path": { ar: "خمن-مسيرة-اللاعب", id: "tebak-pemain-dari-karier", it: "indovina-il-calciatore-dalla-carriera", es: "trayectoria-del-jugador", ru: "ugaday-futbolista-po-karere", pt: "adivinhe-o-jogador-pela-carreira", de: "karrierestationen-erraten" , fr: "devine-le-joueur-avec-les-clubs", el: "vres-ton-paikti-apo-tin-kariera" },
  "football-timeline": { ar: "تاريخ-كرة-القدم", id: "linimasa-sepak-bola", it: "cronologia-calcio", es: "linea-de-tiempo", ru: "chto-bylo-ranshe", pt: "o-que-aconteceu-primeiro", de: "fussball-zeitstrahl" , fr: "frise-chronologique-foot", el: "podosfairiki-xronogrammi" },
  "football-logic": { ar: "ألغاز-كرة-القدم", id: "teka-teki-sepak-bola", it: "rebus-calcio", es: "logica-futbolera", ru: "futbolnye-zagadki", pt: "charadas-de-futebol", de: "fussballer-bilderraetsel" , fr: "rebus-foot", el: "podosfairikoi-grifoi" },
  "missing-xi": { ar: "التشكيلة-الناقصة", id: "missing-11-tebak-susunan-pemain", it: "missing-11-indovina-la-formazione", es: "adivina-el-11", ru: "ugaday-sostav", pt: "adivinhe-a-escalacao", de: "aufstellung-erraten" , fr: "devine-le-11", el: "poios-leipei-apo-tin-endekada" },
  "pass-chain": { ar: "سلسلة-التمريرات", id: "rantai-operan", it: "catena-di-passaggi", es: "conectando-jugadores", ru: "soedini-futbolistov", pt: "conectando-jogadores", de: "fussballer-verbinden" , fr: "relie-les-joueurs", el: "syndese-tous-podosfairistes" },
  // en/tr renamed 2026-10-05 to what people search ("closest wins", "en yakın tahmin oyunu"); ka keeps the brand slug.
  "stat-sniper": { ar: "الأقرب-يفوز", id: "tebakan-terdekat", it: "chi-si-avvicina-di-piu", es: "aproximado-futbolero", en: "closest-wins", tr: "en-yakin-tahmin-oyunu", ru: "ugaday-statistiku", pt: "quem-chega-mais-perto", de: "schaetzfragen-fussball" , fr: "au-plus-proche-foot", el: "poios-plisiazei-perissotero" },
  ranked: { ar: "تحدي-واحد-ضد-واحد", id: "kuis-bola-1v1", it: "quiz-calcio-1v1", es: "quien-sabe-mas-de-futbol", ru: "viktorina-s-sopernikom", pt: "quem-sabe-mais-de-futebol", de: "fussball-quiz-duell" , fr: "quiz-foot-1v1", el: "podosfairiko-kouiz-1v1" },
  "free-kicks": { ar: "الركلات-الحرة", id: "tendangan-bebas", it: "calci-di-punizione", es: "tiros-libres", ru: "shtrafnye-udary", pt: "cobranca-de-falta", de: "freistoss-spiel" , fr: "jeu-de-coup-franc", el: "ekteleseis-faoul" },
  "road-to-goal": { ar: "الطريق-إلى-المرمى", id: "menuju-gawang", it: "verso-il-gol", es: "camino-al-gol", ru: "doroga-k-golu", pt: "rumo-ao-gol", de: "weg-zum-tor" , fr: "direction-le-but", el: "dromos-gia-to-gkol" },
  "trivia-mines": { ar: "ألغام-الأسئلة", id: "kuis-ranjau", it: "quiz-trappola", es: "minas-con-preguntas", ru: "minnoe-pole", pt: "minas-de-perguntas", de: "quiz-minenfeld" , fr: "quiz-terrain-mine", el: "narkopedio-erotiseon" },
  "football-minesweeper": { ar: "كاسحة-الألغام", id: "minesweeper-sepak-bola", it: "campo-minato-calcio", es: "buscaminas-futbolero", tr: "futbol-mayin-tarlasi", ru: "futbolnyy-saper", pt: "campo-minado-de-futebol", de: "fussball-minesweeper" , fr: "demineur-foot", el: "podosfairikos-narkalieftis" },
  // Named for what people search (2026-12-24): "who am i football quiz", "quien soy futbol". KA follows EN; tr, ru, it, el, id
  // and ar keep the slugs they had.
  "football-clues": { en: "who-am-i-football-quiz", ka: "who-am-i-football-quiz", ar: "خمن-اللاعب", id: "tebak-pemain-bola", it: "indovina-il-calciatore", es: "quien-soy-futbol", tr: "futbolcu-tahmin-etme-oyunu", ru: "ugaday-futbolista-po-podskazkam", pt: "quem-sou-eu-futebol", de: "wer-bin-ich-fussball", fr: "qui-suis-je-foot", el: "vres-ton-podosfairisti-me-stoixeia" },
  "last-answer-standing": { ar: "آخر-لاعب", id: "pemain-terakhir", it: "ultimo-in-gioco", es: "ultimo-en-pie-futbolero", tr: "futbolcu-sayma-oyunu", ru: "kto-bolshe-nazovet", pt: "quem-lembra-mais", de: "nenne-alle" , fr: "cite-les-tous", el: "vres-tous-olous" },
  "guess-the-goal-minute": { ar: "خمن-دقيقة-الهدف", id: "tebak-menit-gol", it: "indovina-il-minuto-del-gol", es: "adivina-el-minuto-exacto-del-gol", tr: "gol-dakikasi-tahmin-oyunu", ru: "na-kakoy-minute-gol", pt: "em-que-minuto-foi-o-gol", de: "in-welcher-minute-fiel-das-tor" , fr: "a-quelle-minute", el: "se-poio-lepto-mpike-to-gkol" },
  "squad-spin": { ar: "عجلة-التشكيلة", id: "putar-skuad", it: "ruota-del-calcio", es: "ruleta-futbolera", tr: "futbol-carki", ru: "futbolnaya-ruletka", pt: "roleta-de-futebol", de: "fussball-gluecksrad" , fr: "roue-du-foot", el: "podosfairikos-troxos" },
  // Names follow what people search (2026-10-08): "played for both clubs", "jugador en común", "ortak futbolcu oyunu",
  // "football name chain", "son harfle futbolcu". KA follows EN.
  "played-for-both-clubs": { ar: "لعب-للناديين", id: "pemain-dua-klub", it: "doppio-ex", es: "jugador-en-comun", tr: "ortak-futbolcu-oyunu", ru: "igravshie-za-oba-kluba", pt: "jogador-em-comum", de: "spieler-fuer-beide-vereine" , fr: "joueur-en-commun", el: "epaiksan-kai-stis-dyo-omades" },
  "football-name-chain": { ar: "سلسلة-أسماء-اللاعبين", id: "sambung-nama-pemain", it: "catena-di-calciatori", es: "cadena-de-futbolistas", tr: "son-harfle-futbolcu", ru: "futbolisty-na-poslednyuyu-bukvu", pt: "jogo-da-ultima-letra", de: "fussballer-wortkette" , fr: "jeu-de-la-derniere-lettre", el: "alysida-podosfairiston" },
  "money-drop": { ar: "تحدي-المليون", id: "money-drop-sepak-bola", it: "money-drop-calcio", ru: "monety-na-otvety", pt: "moedas-nas-respostas", de: "muenzen-verteilen" , fr: "repartis-tes-pieces", el: "moirase-ta-nomismata" },
  countdown: { ar: "العد-التنازلي", id: "hitung-mundur", it: "conto-alla-rovescia", ru: "nazovi-futbolistov", pt: "fale-jogadores-de-futebol", de: "fussballer-aufzaehlen" , fr: "cite-le-plus-de-joueurs", el: "onomase-podosfairistes" },
  imposter: { ar: "الدخيل", id: "penyusup-sepak-bola", it: "impostore-calcio", ru: "naydi-lishnego", pt: "encontre-o-intruso", de: "wer-passt-nicht-in-die-reihe" , fr: "trouve-l-intrus-foot", el: "poios-den-tairiazei" },
  // Google Suggest 2026-10-15: "adivina el top 10 de fútbol" (ar/es/mx), "futbol top 10" (tr); en/ka "football tenable"; ru "угадай топ-10".
  "football-tenable": { ar: "خمن-أفضل-10", id: "tebak-top-10-sepak-bola", it: "football-tenable", es: "adivina-el-top-10", tr: "futbol-top-10", ru: "ugaday-top-10", pt: "acerte-o-top-10", de: "top-10-erraten" , fr: "quiz-top-10-foot", el: "vres-to-top-10" },
  "football-horserace": { ar: "سباق-المنتخبات", id: "balapan-timnas", it: "corsa-delle-nazionali", es: "carrera-de-caballos-futbolera", tr: "futbol-at-yarisi", ru: "futbolnye-skachki", pt: "corrida-das-selecoes", de: "nationen-rennen" , fr: "course-des-nations", el: "koursa-ethnikon" },
  "football-codenames": { ar: "الأسماء-الحركية", id: "codenames-sepak-bola", it: "codenames-calcio", es: "codenames-futbolero", tr: "futbol-codenames", ru: "kodovye-imena-futbol", pt: "codenames-futebol", de: "fussball-codenames" , fr: "codenames-foot", el: "codenames-podosfairou" },
  "football-odd-one-out": { ar: "اختر-المختلف", id: "cari-yang-berbeda", it: "trova-l-intruso-calcio", es: "dato-falso-futbolero", tr: "hangisi-yanlis", ru: "lozhnyj-fakt", pt: "qual-e-a-mentira", de: "welche-aussage-ist-falsch" , fr: "trouve-le-faux", el: "poio-einai-to-psema" },
  "football-connections": { ar: "روابط-كرة-القدم", id: "koneksi-sepak-bola", it: "connections-calcio", es: "conexiones-futboleras", tr: "futbol-connections", ru: "futbolnye-svyazi", pt: "conexoes-do-futebol", de: "fussball-connections" , fr: "connections-foot", el: "connections-podosfairou" },
  // Owner brief 2026-10-28: every name keeps the word for darts. KA follows EN.
  "football-darts-501": { ar: "سهام-كرة-القدم-501", id: "dart-sepak-bola-501", it: "freccette-calcio-501", es: "dardos-futboleros-501", tr: "futbol-dart-oyunu", ru: "futbolnyy-darts-501", pt: "dardos-com-jogadores-de-futebol", de: "fussball-darts-501" , fr: "flechettes-foot-501", el: "podosfairika-velakia-501" },
  // Working names: the owner has not chosen the final ones. KA follows EN.
  "football-draft-game": { ar: "درافت-كرة-القدم", id: "draft-sepak-bola", it: "draft-calcio", es: "draft-de-futbol", tr: "futbol-draft-oyunu", ru: "futbolnyy-draft", pt: "draft-de-futebol", de: "fussball-draft-spiel", fr: "draft-de-foot", el: "podosfairiko-draft" },
  // Season 3 (pages only with the flag on). Working slugs from the in-game names; the owner has not chosen SEO names yet.
  "quiz-match": { ar: "مبارزة-الأسئلة", id: "duel-kuis", it: "quiz-match", tr: "quiz-maci", ru: "kviz-match" },
  "football-treble": { ar: "الثلاثية", id: "treble", it: "triplete", es: "triplete-futbolero", tr: "futbol-treble", ru: "futbolnyy-trebl", pt: "triplice-do-futebol", de: "fussball-triple", fr: "triple-du-foot", el: "podosfairiko-trempl" },
  "football-chess": { ar: "شطرنج-كرة-القدم", id: "catur-sepak-bola", it: "scacchi-calcio", es: "ajedrez-futbolero", tr: "futbol-satranci", ru: "futbolnye-shakhmaty", pt: "xadrez-do-futebol", de: "fussball-schach", fr: "echecs-du-foot", el: "podosfairiko-skaki" },
};

/** Earlier slugs; the middleware 308s them so indexed pages keep their ranking. */
const PREVIOUS_SLUGS: Record<string, Partial<Record<Locale, string>>> = {
  "higher-or-lower": { es: "mas-o-menos" },
  // The in-game title ("¿En qué minuto?") as a second address: it 308s to the one page that ranks.
  "guess-the-goal-minute": { es: "en-que-minuto-futbolero" },
  "missing-xi": { es: "once-perdido" },
  "pass-chain": { es: "cadena-de-pases" },
  "stat-sniper": { es: "francotirador-de-datos", en: "stat-sniper", tr: "stat-sniper" },
  ranked: { es: "clasificatoria" },
  "squad-spin": { es: "ruleta-de-plantilla" },
  "football-clues": { en: "football-clues", ka: "football-clues", es: "pistas-futboleras", pt: "adivinhe-o-jogador-pelas-dicas", de: "fussballer-erraten-mit-hinweisen", fr: "devine-le-joueur-avec-des-indices" },
};

/** TR pages used the EN folder and slugs until 2026-09-30. */
const PREVIOUS_FOLDER: Partial<Record<Locale, { folder: string; dailyCollection: string }>> = {
  tr: { folder: "football-games", dailyCollection: "daily-challenges" },
};

export function gamePageSlug(entry: GamePageLink, locale: Locale): string {
  return entry.slugs?.[locale] ?? entry.slug;
}

/** /{locale}/{localized folder}/{localized slug} */
export function gamePagePath(entry: GamePageLink, locale: Locale): string {
  return `/${locale}/${PUBLIC_GAMES_FOLDER[locale]}/${gamePageSlug(entry, locale)}`;
}

export function dailyCollectionPath(locale: Locale): string {
  return `/${locale}/${PUBLIC_GAMES_FOLDER[locale]}/${DAILY_COLLECTION_SLUG[locale]}`;
}

/** Retired public URL → current URL, for every published page whose folder or slug changed. */
export function previousGamePagePaths(pages: readonly GamePageLink[]): Record<string, string> {
  const redirects: Record<string, string> = {};
  for (const locale of SEO_PAGE_LOCALES) {
    const moved = PREVIOUS_FOLDER[locale];
    const folder = moved?.folder ?? PUBLIC_GAMES_FOLDER[locale];
    for (const entry of pages) {
      const previous = PREVIOUS_SLUGS[entry.slug]?.[locale];
      const slug = previous ?? (moved ? entry.slug : undefined);
      if (!slug) continue;
      // A locale whose folder moved: the old folder redirects, and a slug renamed after the move also redirects from
      // the current folder (e.g. /tr/futbol-oyunlari/stat-sniper → its new Turkish slug).
      const froms = [`/${locale}/${folder}/${slug}`];
      if (moved && previous) froms.push(`/${locale}/${PUBLIC_GAMES_FOLDER[locale]}/${previous}`);
      // Bare default-locale URLs (/football-games/<slug>) existed for the old slug too.
      if (locale === DEFAULT_LOCALE && previous) froms.push(`/${PUBLIC_GAMES_FOLDER[locale]}/${previous}`);
      for (const from of froms) if (from !== gamePagePath(entry, locale)) redirects[from] = gamePagePath(entry, locale);
    }
    if (moved) {
      redirects[`/${locale}/${moved.folder}`] = `/${locale}`;
      redirects[`/${locale}/${moved.folder}/${moved.dailyCollection}`] = dailyCollectionPath(locale);
    }
  }
  return redirects;
}
