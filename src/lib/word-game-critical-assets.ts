import fontAssets from "./word-game-font-assets.json";

// Public word-game pages only: do not add speculative preloads to other screens.
const WORD_GAME_PATHS = new Set([
  "/it/giochi-di-calcio/trova-l-intruso-calcio",
  "/id/game-sepak-bola/cari-yang-berbeda",
  "/ar/ألعاب-كرة-القدم/اختر-المختلف",
  "/it/giochi-di-calcio/doppio-ex",
  "/id/game-sepak-bola/pemain-dua-klub",
  "/ar/ألعاب-كرة-القدم/لعب-للناديين",
  "/it/giochi-di-calcio/corsa-delle-nazionali",
  "/id/game-sepak-bola/balapan-timnas",
  "/ar/ألعاب-كرة-القدم/سباق-المنتخبات",
  "/it/giochi-di-calcio/codenames-calcio",
  "/id/game-sepak-bola/codenames-sepak-bola",
  "/ar/ألعاب-كرة-القدم/الأسماء-الحركية",
  "/it/giochi-di-calcio/catena-di-calciatori",
  "/id/game-sepak-bola/sambung-nama-pemain",
  "/ar/ألعاب-كرة-القدم/سلسلة-أسماء-اللاعبين",
  "/en/football-games/football-name-chain",
  "/en/football-games/played-for-both-clubs",
  "/es/juegos-de-futbol/cadena-de-futbolistas",
  "/es/juegos-de-futbol/jugador-en-comun",
  "/ka/football-games/football-name-chain",
  "/ka/football-games/played-for-both-clubs",
  "/tr/futbol-oyunlari/son-harfle-futbolcu",
  "/tr/futbol-oyunlari/ortak-futbolcu-oyunu",
  "/en/football-games/football-horserace",
  "/es/juegos-de-futbol/carrera-de-caballos-futbolera",
  "/ka/football-games/football-horserace",
  "/tr/futbol-oyunlari/futbol-at-yarisi",
  "/en/football-games/football-codenames",
  "/es/juegos-de-futbol/codenames-futbolero",
  "/ka/football-games/football-codenames",
  "/tr/futbol-oyunlari/futbol-codenames",
  "/en/football-games/football-odd-one-out",
  "/es/juegos-de-futbol/dato-falso-futbolero",
  "/ka/football-games/football-odd-one-out",
  "/tr/futbol-oyunlari/hangisi-yanlis",
  "/en/football-games/football-connections",
  "/es/juegos-de-futbol/conexiones-futboleras",
  "/ka/football-games/football-connections",
  "/tr/futbol-oyunlari/futbol-connections",
  "/ru/futbolnye-igry/futbolnye-svyazi",
  "/pt/jogos-de-futebol/conexoes-do-futebol",
  "/de/fussballspiele/fussball-connections",
  "/fr/jeux-de-foot/connections-foot",
  "/it/giochi-di-calcio/connections-calcio",
  "/id/game-sepak-bola/koneksi-sepak-bola",
  "/ar/ألعاب-كرة-القدم/روابط-كرة-القدم",
  "/el/podosfairika-paixnidia/connections-podosfairou",
  "/el/podosfairika-paixnidia/epaiksan-kai-stis-dyo-omades",
  "/el/podosfairika-paixnidia/koursa-ethnikon",
  "/el/podosfairika-paixnidia/poio-einai-to-psema",
  "/en/football-games/football-darts-501",
  "/es/juegos-de-futbol/dardos-futboleros-501",
  "/ka/football-games/football-darts-501",
  "/tr/futbol-oyunlari/futbol-dart-oyunu",
  "/ru/futbolnye-igry/futbolnyy-darts-501",
  "/pt/jogos-de-futebol/dardos-com-jogadores-de-futebol",
  "/de/fussballspiele/fussball-darts-501",
  "/fr/jeux-de-foot/flechettes-foot-501",
  "/it/giochi-di-calcio/freccette-calcio-501",
  "/id/game-sepak-bola/dart-sepak-bola-501",
  "/ar/ألعاب-كرة-القدم/سهام-كرة-القدم-501",
  "/el/podosfairika-paixnidia/podosfairika-velakia-501",
  "/en/football-games/football-draft-game",
  "/ka/football-games/football-draft-game",
  "/es/juegos-de-futbol/draft-de-futbol",
  "/tr/futbol-oyunlari/futbol-draft-oyunu",
  "/ru/futbolnye-igry/futbolnyy-draft",
  "/pt/jogos-de-futebol/draft-de-futebol",
  "/de/fussballspiele/fussball-draft-spiel",
  "/fr/jeux-de-foot/draft-de-foot",
  "/it/giochi-di-calcio/draft-calcio",
  "/id/game-sepak-bola/draft-sepak-bola",
  "/ar/ألعاب-كرة-القدم/درافت-كرة-القدم",
  "/el/podosfairika-paixnidia/podosfairiko-draft",
]);

export function isWordGameLandingPath(pathname: string): boolean {
  try {
    return WORD_GAME_PATHS.has(decodeURI(pathname).replace(/\/$/, ""));
  } catch {
    return false;
  }
}

export function wordGameFontPreloads(pathname: string): string[] {
  if (!isWordGameLandingPath(pathname)) return [];
  // This page's Georgian copy uses the existing system glyph fallback. Let
  // CSS discover any Latin fragments/digits it actually renders, rather than
  // speculating on all four Latin weights. Keep its word-shell classification.
  if (pathname.replace(/\/$/, "") === "/ka/football-games/played-for-both-clubs") return [];
  // These four weights were requested above the fold in the mobile traces.
  const subsets = pathname.startsWith("/tr/") ? ["latin", "latin-ext"] : ["latin"];
  return subsets.flatMap((subset) => [400, 600, 700, 900].map((weight) =>
    fontAssets[`poppins-${subset}-${weight}` as keyof typeof fontAssets],
  ));
}
