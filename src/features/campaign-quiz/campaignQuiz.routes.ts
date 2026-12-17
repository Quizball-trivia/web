/** A new language is added here; the tables below then refuse to compile until they carry it. */
export const CAMPAIGN_QUIZ_LOCALES = ['en', 'ka', 'es', 'ru', 'pt', 'de', 'tr', 'fr', 'el', 'it', 'id', 'ar'] as const;
export type CampaignQuizLocale = (typeof CAMPAIGN_QUIZ_LOCALES)[number];

const SPANISH_PUBLIC_SLUGS: Record<string, string> = {
  'guess-the-player': 'adivina-el-jugador',
  'career-path': 'trayectoria-del-jugador',
  'club-badges': 'escudos-de-futbol',
  argentina: 'seleccion-argentina',
  spain: 'seleccion-espanola',
};

/**
 * Russian public slugs: simplified BGN/PCGN transliteration of what Russians search
 * ("викторина арсенал", "угадай футболиста по карьере"). The backend's Search Console
 * mapping (campaign-quiz-search-console.service.ts) mirrors this table.
 */
const RUSSIAN_PUBLIC_SLUGS: Record<string, string> = {
  'career-path': 'ugaday-futbolista-po-karere',
  'guess-the-player': 'ugaday-futbolista',
  'club-badges': 'ugaday-klub-po-embleme',
  'premier-league': 'viktorina-apl',
  'la-liga': 'viktorina-la-liga',
  arsenal: 'viktorina-arsenal',
  'aston-villa': 'viktorina-aston-villa',
  bournemouth: 'viktorina-bornmut',
  brentford: 'viktorina-brentford',
  brighton: 'viktorina-brayton',
  chelsea: 'viktorina-chelsi',
  'coventry-city': 'viktorina-koventri-siti',
  'crystal-palace': 'viktorina-kristal-pelas',
  everton: 'viktorina-everton',
  fulham: 'viktorina-fulkhem',
  'hull-city': 'viktorina-khall-siti',
  'ipswich-town': 'viktorina-ipsvich-taun',
  'leeds-united': 'viktorina-lids-yunayted',
  liverpool: 'viktorina-liverpul',
  'manchester-city': 'viktorina-manchester-siti',
  'manchester-united': 'viktorina-manchester-yunayted',
  'newcastle-united': 'viktorina-nyukasl-yunayted',
  'nottingham-forest': 'viktorina-nottingem-forest',
  sunderland: 'viktorina-sanderlend',
  tottenham: 'viktorina-tottenkhem',
  'real-madrid': 'viktorina-real-madrid',
  barcelona: 'viktorina-barselona',
  argentina: 'viktorina-sbornaya-argentiny',
  spain: 'viktorina-sbornaya-ispanii',
};

/**
 * Brazilian Portuguese public slugs (docs/SEO-GAME-NAMING-PT-2026-10-21.md §4): "quiz-do-<clube>",
 * "quiz-da-selecao-<adjetivo>", and the "adivinhe o jogador" family. Lowercase ASCII, accents stripped. The backend's
 * Search Console mapping (campaign-quiz-search-console.service.ts) mirrors this table.
 */
const PORTUGUESE_PUBLIC_SLUGS: Record<string, string> = {
  'career-path': 'adivinhe-o-jogador-pela-carreira',
  'guess-the-player': 'adivinhe-o-jogador',
  'club-badges': 'adivinhe-o-time-pelo-escudo',
  'premier-league': 'quiz-da-premier-league',
  'la-liga': 'quiz-da-la-liga',
  arsenal: 'quiz-do-arsenal',
  'aston-villa': 'quiz-do-aston-villa',
  bournemouth: 'quiz-do-bournemouth',
  brentford: 'quiz-do-brentford',
  brighton: 'quiz-do-brighton',
  chelsea: 'quiz-do-chelsea',
  'coventry-city': 'quiz-do-coventry-city',
  'crystal-palace': 'quiz-do-crystal-palace',
  everton: 'quiz-do-everton',
  fulham: 'quiz-do-fulham',
  'hull-city': 'quiz-do-hull-city',
  'ipswich-town': 'quiz-do-ipswich-town',
  'leeds-united': 'quiz-do-leeds-united',
  liverpool: 'quiz-do-liverpool',
  'manchester-city': 'quiz-do-manchester-city',
  'manchester-united': 'quiz-do-manchester-united',
  'newcastle-united': 'quiz-do-newcastle',
  'nottingham-forest': 'quiz-do-nottingham-forest',
  sunderland: 'quiz-do-sunderland',
  tottenham: 'quiz-do-tottenham',
  'real-madrid': 'quiz-do-real-madrid',
  barcelona: 'quiz-do-barcelona',
  argentina: 'quiz-da-selecao-argentina',
  spain: 'quiz-da-selecao-espanhola',
};

/**
 * German public slugs (docs/SEO-GAME-NAMING-DE-2026-10-23.md §4): "<verein>-quiz" as German fans type it, national
 * teams by the German country name, and "fussballer erraten" for the guess-the-player family. Lowercase ASCII
 * (ß→ss, ä→ae, ö→oe, ü→ue). career-path reuses the career-path game slug, as pt does: that game has no page of its own
 * and links here. The backend's Search Console mapping (campaign-quiz-search-console.service.ts) mirrors this table.
 */
const GERMAN_PUBLIC_SLUGS: Record<string, string> = {
  'career-path': 'karrierestationen-erraten',
  'guess-the-player': 'fussballer-erraten',
  'club-badges': 'fussball-wappen-quiz',
  'premier-league': 'premier-league-quiz',
  'la-liga': 'la-liga-quiz',
  arsenal: 'arsenal-quiz',
  'aston-villa': 'aston-villa-quiz',
  bournemouth: 'bournemouth-quiz',
  brentford: 'brentford-quiz',
  brighton: 'brighton-quiz',
  chelsea: 'chelsea-quiz',
  'coventry-city': 'coventry-city-quiz',
  'crystal-palace': 'crystal-palace-quiz',
  everton: 'everton-quiz',
  fulham: 'fulham-quiz',
  'hull-city': 'hull-city-quiz',
  'ipswich-town': 'ipswich-town-quiz',
  'leeds-united': 'leeds-united-quiz',
  liverpool: 'liverpool-quiz',
  'manchester-city': 'manchester-city-quiz',
  'manchester-united': 'manchester-united-quiz',
  'newcastle-united': 'newcastle-united-quiz',
  'nottingham-forest': 'nottingham-forest-quiz',
  sunderland: 'sunderland-quiz',
  tottenham: 'tottenham-quiz',
  'real-madrid': 'real-madrid-quiz',
  barcelona: 'fc-barcelona-quiz',
  argentina: 'argentinien-quiz',
  spain: 'spanien-quiz',
};

/**
 * Turkish public slugs: what Google Suggest shows for hl=tr, gl=TR (2026-11-06). "<kulüp>-testi" ("real madrid testi",
 * "chelsea testi", "galatasaray testi çöz"), "premier-lig-quiz", "la-liga-quiz". Guess-the-player takes "futbolcu bilmece"
 * because the clues game page already owns "futbolcu tahmin etme oyunu". Lowercase ASCII (ı→i, ş→s, ğ→g, ç→c, ö→o, ü→u),
 * as the Turkish game pages do. The backend's Search Console mapping (campaign-quiz-search-console.service.ts) mirrors this table.
 */
const TURKISH_PUBLIC_SLUGS: Record<string, string> = {
  'career-path': 'kariyerden-futbolcu-tahmin-etme',
  'guess-the-player': 'futbolcu-bilmece',
  'club-badges': 'logodan-takim-bilme',
  'premier-league': 'premier-lig-quiz',
  'la-liga': 'la-liga-quiz',
  arsenal: 'arsenal-testi',
  'aston-villa': 'aston-villa-testi',
  bournemouth: 'bournemouth-testi',
  brentford: 'brentford-testi',
  brighton: 'brighton-testi',
  chelsea: 'chelsea-testi',
  'coventry-city': 'coventry-city-testi',
  'crystal-palace': 'crystal-palace-testi',
  everton: 'everton-testi',
  fulham: 'fulham-testi',
  'hull-city': 'hull-city-testi',
  'ipswich-town': 'ipswich-town-testi',
  'leeds-united': 'leeds-united-testi',
  liverpool: 'liverpool-testi',
  'manchester-city': 'manchester-city-testi',
  'manchester-united': 'manchester-united-testi',
  'newcastle-united': 'newcastle-united-testi',
  'nottingham-forest': 'nottingham-forest-testi',
  sunderland: 'sunderland-testi',
  tottenham: 'tottenham-testi',
  'real-madrid': 'real-madrid-testi',
  barcelona: 'barcelona-testi',
  argentina: 'arjantin-milli-takimi-testi',
  spain: 'ispanya-milli-takimi-testi',
};

/**
 * French public slugs (docs/SEO-GAME-NAMING-FR-2026-11-06.md §4): "quiz-<club>" with the full club name, because bare city
 * names are Quiz Room bars and pubs; national teams "quiz-<pays>-foot", because the country alone reads as geography.
 * Lowercase ASCII, accents stripped. career-path reuses the career-path game slug, as pt and de do. The backend's Search
 * Console mapping (campaign-quiz-search-console.service.ts) mirrors this table.
 */
const FRENCH_PUBLIC_SLUGS: Record<string, string> = {
  'career-path': 'devine-le-joueur-avec-les-clubs',
  'guess-the-player': 'devine-le-joueur',
  'club-badges': 'quiz-logo-foot',
  'premier-league': 'quiz-premier-league',
  'la-liga': 'quiz-la-liga',
  arsenal: 'quiz-arsenal',
  'aston-villa': 'quiz-aston-villa',
  bournemouth: 'quiz-bournemouth',
  brentford: 'quiz-brentford',
  brighton: 'quiz-brighton',
  chelsea: 'quiz-chelsea',
  'coventry-city': 'quiz-coventry-city',
  'crystal-palace': 'quiz-crystal-palace',
  everton: 'quiz-everton',
  fulham: 'quiz-fulham',
  'hull-city': 'quiz-hull-city',
  'ipswich-town': 'quiz-ipswich-town',
  'leeds-united': 'quiz-leeds-united',
  liverpool: 'quiz-liverpool',
  'manchester-city': 'quiz-manchester-city',
  'manchester-united': 'quiz-manchester-united',
  'newcastle-united': 'quiz-newcastle-united',
  'nottingham-forest': 'quiz-nottingham-forest',
  sunderland: 'quiz-sunderland',
  tottenham: 'quiz-tottenham',
  'real-madrid': 'quiz-real-madrid',
  barcelona: 'quiz-fc-barcelone',
  argentina: 'quiz-argentine-foot',
  spain: 'quiz-espagne-foot',
};

const ITALIAN_PUBLIC_SLUGS: Record<string, string> = {
  'ac-milan': 'quiz-milan',
  'ajax': 'quiz-ajax',
  'argentina': 'quiz-argentina',
  'arsenal': 'quiz-arsenal',
  'aston-villa': 'quiz-aston-villa',
  'atletico-madrid': 'quiz-atletico-madrid',
  'ballon-dor': 'quiz-pallone-d-oro',
  'barcelona': 'quiz-barcellona',
  'bayern-munich': 'quiz-bayern-monaco',
  'benfica': 'quiz-benfica',
  'besiktas': 'quiz-besiktas',
  'boca-juniors': 'quiz-boca-juniors',
  'borussia-dortmund': 'quiz-borussia-dortmund',
  'bournemouth': 'quiz-bournemouth',
  'brasileirao': 'quiz-brasileirao',
  'brazil-national-team': 'quiz-nazionale-brasile',
  'brentford': 'quiz-brentford',
  'brighton': 'quiz-brighton',
  'bundesliga': 'quiz-bundesliga',
  'career-path': 'indovina-il-calciatore-dalla-carriera',
  'celtic': 'quiz-celtic',
  'champions-league': 'quiz-champions-league',
  'chelsea': 'quiz-chelsea',
  'chivas': 'quiz-chivas',
  'club-america': 'quiz-club-america',
  'club-badges': 'indovina-lo-stemma',
  'copa-america': 'quiz-copa-america',
  'copa-libertadores': 'quiz-copa-libertadores',
  'corinthians': 'quiz-corinthians',
  'coventry-city': 'quiz-coventry-city',
  'cruz-azul': 'quiz-cruz-azul',
  'cruzeiro': 'quiz-cruzeiro',
  'crystal-palace': 'quiz-crystal-palace',
  'england-national-team': 'quiz-nazionale-inghilterra',
  'everton': 'quiz-everton',
  'fa-cup': 'quiz-fa-cup',
  'fc-porto': 'quiz-porto',
  'fenerbahce': 'quiz-fenerbahce',
  'fifa-club-world-cup': 'quiz-mondiale-per-club',
  'flamengo': 'quiz-flamengo',
  'france-national-team': 'quiz-nazionale-francia',
  'fulham': 'quiz-fulham',
  'galatasaray': 'quiz-galatasaray',
  'germany-national-team': 'quiz-nazionale-germania',
  'gremio': 'quiz-gremio',
  'guess-the-player': 'indovina-il-calciatore',
  'hull-city': 'quiz-hull-city',
  'inter-milan': 'quiz-inter',
  'ipswich-town': 'quiz-ipswich-town',
  'italy-national-team': 'quiz-nazionale-italia',
  'juventus': 'quiz-juventus',
  'la-liga': 'quiz-liga',
  'leeds-united': 'quiz-leeds-united',
  'liga-mx': 'quiz-liga-mx',
  'ligue-1': 'quiz-ligue-1',
  'liverpool': 'quiz-liverpool',
  'manchester-city': 'quiz-manchester-city',
  'manchester-united': 'quiz-manchester-united',
  'marseille': 'quiz-marsiglia',
  'mexico-national-team': 'quiz-nazionale-messico',
  'napoli': 'quiz-napoli',
  'newcastle-united': 'quiz-newcastle-united',
  'nottingham-forest': 'quiz-nottingham-forest',
  'olympique-lyonnais': 'quiz-lione',
  'palmeiras': 'quiz-palmeiras',
  'portugal-national-team': 'quiz-nazionale-portogallo',
  'premier-league': 'quiz-premier-league',
  'psg': 'quiz-psg',
  'pumas-unam': 'quiz-pumas-unam',
  'rangers': 'quiz-rangers',
  'real-madrid': 'quiz-real-madrid',
  'river-plate': 'quiz-river-plate',
  'santos': 'quiz-santos',
  'sao-paulo': 'quiz-sao-paulo',
  'schalke-04': 'quiz-schalke-04',
  'serie-a': 'quiz-serie-a',
  'sevilla': 'quiz-siviglia',
  'spain': 'quiz-spagna',
  'sporting-cp': 'quiz-sporting-lisbona',
  'sunderland': 'quiz-sunderland',
  'tigres': 'quiz-tigres',
  'tottenham': 'quiz-tottenham',
  'turkey-national-team': 'quiz-nazionale-turchia',
  'uefa-europa-league': 'quiz-europa-league',
  'uefa-european-championship': 'quiz-europei',
  'valencia': 'quiz-valencia',
  'vasco-da-gama': 'quiz-vasco-da-gama',
  'world-cup': 'quiz-mondiali',
};

const INDONESIAN_PUBLIC_SLUGS: Record<string, string> = {
  'ac-milan': 'kuis-ac-milan',
  'ajax': 'kuis-ajax',
  'argentina': 'kuis-timnas-argentina',
  'arsenal': 'kuis-arsenal',
  'aston-villa': 'kuis-aston-villa',
  'atletico-madrid': 'kuis-atletico-madrid',
  'ballon-dor': 'kuis-ballon-dor',
  'barcelona': 'kuis-barcelona',
  'bayern-munich': 'kuis-bayern-munich',
  'benfica': 'kuis-benfica',
  'besiktas': 'kuis-besiktas',
  'boca-juniors': 'kuis-boca-juniors',
  'borussia-dortmund': 'kuis-borussia-dortmund',
  'bournemouth': 'kuis-bournemouth',
  'brasileirao': 'kuis-liga-brasil',
  'brazil-national-team': 'kuis-timnas-brasil',
  'brentford': 'kuis-brentford',
  'brighton': 'kuis-brighton',
  'bundesliga': 'kuis-bundesliga',
  'career-path': 'tebak-pemain-dari-karier',
  'celtic': 'kuis-celtic',
  'champions-league': 'kuis-liga-champions',
  'chelsea': 'kuis-chelsea',
  'chivas': 'kuis-chivas',
  'club-america': 'kuis-club-america',
  'club-badges': 'tebak-logo-klub',
  'copa-america': 'kuis-copa-america',
  'copa-libertadores': 'kuis-copa-libertadores',
  'corinthians': 'kuis-corinthians',
  'coventry-city': 'kuis-coventry-city',
  'cruz-azul': 'kuis-cruz-azul',
  'cruzeiro': 'kuis-cruzeiro',
  'crystal-palace': 'kuis-crystal-palace',
  'england-national-team': 'kuis-timnas-inggris',
  'everton': 'kuis-everton',
  'fa-cup': 'kuis-piala-fa',
  'fc-porto': 'kuis-fc-porto',
  'fenerbahce': 'kuis-fenerbahce',
  'fifa-club-world-cup': 'kuis-piala-dunia-antarklub',
  'flamengo': 'kuis-flamengo',
  'france-national-team': 'kuis-timnas-prancis',
  'fulham': 'kuis-fulham',
  'galatasaray': 'kuis-galatasaray',
  'germany-national-team': 'kuis-timnas-jerman',
  'gremio': 'kuis-gremio',
  'guess-the-player': 'tebak-pemain-bola',
  'hull-city': 'kuis-hull-city',
  'inter-milan': 'kuis-inter-milan',
  'ipswich-town': 'kuis-ipswich-town',
  'italy-national-team': 'kuis-timnas-italia',
  'juventus': 'kuis-juventus',
  'la-liga': 'kuis-la-liga',
  'leeds-united': 'kuis-leeds-united',
  'liga-mx': 'kuis-liga-mx',
  'ligue-1': 'kuis-ligue-1',
  'liverpool': 'kuis-liverpool',
  'manchester-city': 'kuis-manchester-city',
  'manchester-united': 'kuis-manchester-united',
  'marseille': 'kuis-marseille',
  'mexico-national-team': 'kuis-timnas-meksiko',
  'napoli': 'kuis-napoli',
  'netherlands-national-team': 'kuis-timnas-belanda',
  'newcastle-united': 'kuis-newcastle-united',
  'nottingham-forest': 'kuis-nottingham-forest',
  'olympique-lyonnais': 'kuis-olympique-lyonnais',
  'palmeiras': 'kuis-palmeiras',
  'portugal-national-team': 'kuis-timnas-portugal',
  'premier-league': 'kuis-liga-inggris',
  'psg': 'kuis-psg',
  'pumas-unam': 'kuis-pumas-unam',
  'rangers': 'kuis-rangers',
  'real-madrid': 'kuis-real-madrid',
  'river-plate': 'kuis-river-plate',
  'santos': 'kuis-santos',
  'sao-paulo': 'kuis-sao-paulo',
  'schalke-04': 'kuis-schalke-04',
  'serie-a': 'kuis-serie-a',
  'sevilla': 'kuis-sevilla',
  'spain': 'kuis-timnas-spanyol',
  'sporting-cp': 'kuis-sporting-cp',
  'sunderland': 'kuis-sunderland',
  'super-lig': 'kuis-super-lig',
  'tigres': 'kuis-tigres',
  'tottenham': 'kuis-tottenham',
  'turkey-national-team': 'kuis-timnas-turki',
  'uefa-europa-league': 'kuis-liga-europa',
  'uefa-european-championship': 'kuis-piala-eropa',
  'valencia': 'kuis-valencia',
  'vasco-da-gama': 'kuis-vasco-da-gama',
  'world-cup': 'kuis-piala-dunia',
};

const ARABIC_PUBLIC_SLUGS: Record<string, string> = {
  'ac-milan': 'اختبار-ميلان',
  'ajax': 'اختبار-أياكس',
  'argentina': 'اختبار-منتخب-الأرجنتين',
  'arsenal': 'اختبار-أرسنال',
  'aston-villa': 'اختبار-أستون-فيلا',
  'atletico-madrid': 'اختبار-أتلتيكو-مدريد',
  'ballon-dor': 'اختبار-الكرة-الذهبية',
  'barcelona': 'اختبار-برشلونة',
  'bayern-munich': 'اختبار-بايرن-ميونخ',
  'benfica': 'اختبار-بنفيكا',
  'besiktas': 'اختبار-بشكتاش',
  'boca-juniors': 'اختبار-بوكا-جونيورز',
  'borussia-dortmund': 'اختبار-بوروسيا-دورتموند',
  'bournemouth': 'اختبار-بورنموث',
  'brasileirao': 'اختبار-الدوري-البرازيلي',
  'brazil-national-team': 'اختبار-منتخب-البرازيل',
  'brentford': 'اختبار-برينتفورد',
  'brighton': 'اختبار-برايتون',
  'bundesliga': 'اختبار-الدوري-الألماني',
  'career-path': 'اختبار-مسيرة-اللاعب',
  'celtic': 'اختبار-سلتيك',
  'champions-league': 'اختبار-دوري-أبطال-أوروبا',
  'chelsea': 'اختبار-تشيلسي',
  'chivas': 'اختبار-تشيفاس',
  'club-america': 'اختبار-كلوب-أمريكا',
  'club-badges': 'اختبار-شعارات-الأندية',
  'copa-america': 'اختبار-كوبا-أمريكا',
  'copa-libertadores': 'اختبار-كوبا-ليبرتادوريس',
  'corinthians': 'اختبار-كورينثيانز',
  'coventry-city': 'اختبار-كوفنتري-سيتي',
  'cruz-azul': 'اختبار-كروز-أزول',
  'cruzeiro': 'اختبار-كروزيرو',
  'crystal-palace': 'اختبار-كريستال-بالاس',
  'england-national-team': 'اختبار-منتخب-إنجلترا',
  'everton': 'اختبار-إيفرتون',
  'fa-cup': 'اختبار-كأس-الاتحاد-الإنجليزي',
  'fc-porto': 'اختبار-بورتو',
  'fenerbahce': 'اختبار-فنربخشة',
  'fifa-club-world-cup': 'اختبار-كأس-العالم-للأندية',
  'flamengo': 'اختبار-فلامنغو',
  'france-national-team': 'اختبار-منتخب-فرنسا',
  'fulham': 'اختبار-فولهام',
  'galatasaray': 'اختبار-غلطة-سراي',
  'germany-national-team': 'اختبار-منتخب-ألمانيا',
  'gremio': 'اختبار-غريميو',
  'guess-the-player': 'اختبار-خمن-اللاعب',
  'hull-city': 'اختبار-هال-سيتي',
  'inter-milan': 'اختبار-إنتر-ميلان',
  'ipswich-town': 'اختبار-إيبسويتش-تاون',
  'italy-national-team': 'اختبار-منتخب-إيطاليا',
  'juventus': 'اختبار-يوفنتوس',
  'la-liga': 'اختبار-الدوري-الإسباني',
  'leeds-united': 'اختبار-ليدز-يونايتد',
  'liga-mx': 'اختبار-الدوري-المكسيكي',
  'ligue-1': 'اختبار-الدوري-الفرنسي',
  'liverpool': 'اختبار-ليفربول',
  'manchester-city': 'اختبار-مانشستر-سيتي',
  'manchester-united': 'اختبار-مانشستر-يونايتد',
  'marseille': 'اختبار-مارسيليا',
  'mexico-national-team': 'اختبار-منتخب-المكسيك',
  'napoli': 'اختبار-نابولي',
  'netherlands-national-team': 'اختبار-منتخب-هولندا',
  'newcastle-united': 'اختبار-نيوكاسل-يونايتد',
  'nottingham-forest': 'اختبار-نوتنغهام-فورست',
  'olympique-lyonnais': 'اختبار-ليون',
  'palmeiras': 'اختبار-بالميراس',
  'portugal-national-team': 'اختبار-منتخب-البرتغال',
  'premier-league': 'اختبار-الدوري-الإنجليزي-الممتاز',
  'psg': 'اختبار-باريس-سان-جيرمان',
  'pumas-unam': 'اختبار-بوماس-أونام',
  'rangers': 'اختبار-رينجرز',
  'real-madrid': 'اختبار-ريال-مدريد',
  'river-plate': 'اختبار-ريفر-بليت',
  'santos': 'اختبار-سانتوس',
  'sao-paulo': 'اختبار-ساو-باولو',
  'schalke-04': 'اختبار-شالكه-04',
  'serie-a': 'اختبار-الدوري-الإيطالي',
  'sevilla': 'اختبار-إشبيلية',
  'spain': 'اختبار-منتخب-إسبانيا',
  'sporting-cp': 'اختبار-سبورتينغ-لشبونة',
  'sunderland': 'اختبار-سندرلاند',
  'super-lig': 'اختبار-الدوري-التركي',
  'tigres': 'اختبار-تيغريس',
  'tottenham': 'اختبار-توتنهام',
  'turkey-national-team': 'اختبار-منتخب-تركيا',
  'uefa-europa-league': 'اختبار-الدوري-الأوروبي',
  'uefa-european-championship': 'اختبار-بطولة-أمم-أوروبا',
  'valencia': 'اختبار-فالنسيا',
  'vasco-da-gama': 'اختبار-فاسكو-دا-غاما',
  'world-cup': 'اختبار-كأس-العالم',
};

const PUBLIC_SLUGS: Partial<Record<CampaignQuizLocale, Record<string, string>>> = {
  es: SPANISH_PUBLIC_SLUGS,
  ru: RUSSIAN_PUBLIC_SLUGS,
  pt: PORTUGUESE_PUBLIC_SLUGS,
  de: GERMAN_PUBLIC_SLUGS,
  tr: TURKISH_PUBLIC_SLUGS,
  ar: ARABIC_PUBLIC_SLUGS,
  id: INDONESIAN_PUBLIC_SLUGS,
  it: ITALIAN_PUBLIC_SLUGS,
  fr: FRENCH_PUBLIC_SLUGS,
};

const SOURCE_SLUGS: Partial<Record<CampaignQuizLocale, Record<string, string>>> = Object.fromEntries(
  Object.entries(PUBLIC_SLUGS).map(([locale, slugs]) => [
    locale,
    Object.fromEntries(Object.entries(slugs).map(([sourceSlug, publicSlug]) => [publicSlug, sourceSlug])),
  ]),
);

/** The hub folder per edition; English and Georgian share /football-quiz. */
export const CAMPAIGN_HUB_FOLDER: Record<CampaignQuizLocale, string> = {
  en: 'football-quiz',
  ka: 'football-quiz',
  es: 'quiz-de-futbol',
  ru: 'futbolnaya-viktorina',
  pt: 'quiz-de-futebol',
  de: 'fussball-quiz',
  tr: 'futbol-bilgi-yarismasi',
  fr: 'quiz-foot',
  ar: 'اختبار-كرة-القدم',
  id: 'kuis-sepak-bola',
  it: 'quiz-calcio',
  el: 'kouiz-podosfairou',
};

/** hreflang per edition: the internal locale is `pt`, the Brazilian page is announced as pt-BR (HTML_LANG). */
export const CAMPAIGN_HREFLANG: Record<CampaignQuizLocale, string> = {
  en: 'en',
  ka: 'ka',
  es: 'es',
  ru: 'ru',
  pt: 'pt-BR',
  de: 'de',
  tr: 'tr',
  fr: 'fr',
  ar: 'ar',
  id: 'id',
  it: 'it',
  el: 'el',
};

export const CAMPAIGN_OG_LOCALE: Record<CampaignQuizLocale, string> = {
  en: 'en_GB',
  ka: 'ka_GE',
  es: 'es_ES',
  ru: 'ru_RU',
  pt: 'pt_BR',
  de: 'de_DE',
  tr: 'tr_TR',
  fr: 'fr_FR',
  ar: 'ar_SA',
  id: 'id_ID',
  it: 'it_IT',
  el: 'el_GR',
};

export function campaignHubPath(locale: CampaignQuizLocale): string {
  return `/${locale}/${CAMPAIGN_HUB_FOLDER[locale]}`;
}

/** A backend that predates a language rejects it in the query string, with 422 from the validator (older ones said 400). */
export const isLanguageRejected = (status: number): boolean => status === 400 || status === 422;

/** The API accepts lowercase, hyphen-separated slugs of at most 80 characters. */
export const CAMPAIGN_SLUG_PATTERN = /^[a-z0-9ء-غف-ي]+(?:-[a-z0-9ء-غف-ي]+)*$/u;
export const CAMPAIGN_SLUG_MAX_LENGTH = 80;
const isValidSlug = (slug: string) => slug.length <= CAMPAIGN_SLUG_MAX_LENGTH && CAMPAIGN_SLUG_PATTERN.test(slug);

/** Keeps the CMS preview token across a redirect so an editor's preview link still previews. */
export function withPreview(path: string, preview: string | undefined): string {
  return preview ? `${path}?preview=${encodeURIComponent(preview)}` : path;
}

/**
 * Case/whitespace variants of a valid slug redirect to the canonical spelling
 * (incoming links such as /football-quiz/Liverpool); anything else is a 404,
 * never a request to the API (whose validation error would surface as a 500).
 */
export function normalizeCampaignSlug(slug: string): { kind: 'ok' } | { kind: 'redirect'; slug: string } | { kind: 'invalid' } {
  if (isValidSlug(slug)) return { kind: 'ok' };
  const normalized = slug.trim().toLowerCase();
  if (normalized !== slug && isValidSlug(normalized)) return { kind: 'redirect', slug: normalized };
  return { kind: 'invalid' };
}

/**
 * Slugs the backend registry announces (pages the quiz agent adds need no web release). They win over the tables above,
 * which stay as the answer when the registry has not been read (client bundles, older backends). The registry is the
 * same for every visitor, so one copy per server process is shared by all requests: a full read replaces it, and
 * page and catalog responses (from the same registry) add their own entries in between.
 */
let REGISTERED_PUBLIC = new Map<string, string>();
let REGISTERED_SOURCE = new Map<string, string>();

type RegisteredPage = { slug: string; public_slugs?: Partial<Record<CampaignQuizLocale, string>> };

/** Replaces the whole registry (an empty list goes back to the tables alone). */
export function replaceCampaignSlugs(pages: ReadonlyArray<RegisteredPage>): void {
  REGISTERED_PUBLIC = new Map();
  REGISTERED_SOURCE = new Map();
  registerCampaignSlugs(pages);
}

export function registerCampaignSlugs(pages: ReadonlyArray<RegisteredPage>): void {
  for (const page of pages) {
    for (const [locale, publicSlug] of Object.entries(page.public_slugs ?? {})) {
      if (!publicSlug || !isValidSlug(publicSlug) || !(locale in CAMPAIGN_HUB_FOLDER)) continue;
      const previous = REGISTERED_PUBLIC.get(`${locale}:${page.slug}`);
      if (previous && previous !== publicSlug) REGISTERED_SOURCE.delete(`${locale}:${previous}`);
      REGISTERED_PUBLIC.set(`${locale}:${page.slug}`, publicSlug);
      REGISTERED_SOURCE.set(`${locale}:${publicSlug}`, page.slug);
    }
  }
}

export function campaignPublicSlug(sourceSlug: string, locale: CampaignQuizLocale): string {
  return REGISTERED_PUBLIC.get(`${locale}:${sourceSlug}`) ?? PUBLIC_SLUGS[locale]?.[sourceSlug] ?? sourceSlug;
}

export function campaignSourceSlug(publicSlug: string, locale: CampaignQuizLocale): string {
  return REGISTERED_SOURCE.get(`${locale}:${publicSlug}`) ?? SOURCE_SLUGS[locale]?.[publicSlug] ?? publicSlug;
}

export function campaignQuizPath(sourceSlug: string, locale: CampaignQuizLocale): string {
  return `${campaignHubPath(locale)}/${campaignPublicSlug(sourceSlug, locale)}`;
}

export function decodeLocalizedPath(pathname: string): string {
  if (!pathname.includes('%')) return pathname;
  try {
    return decodeURI(pathname);
  } catch {
    return pathname;
  }
}

export function swapCampaignLocalePath(pathname: string, targetLocale: CampaignQuizLocale): string | null {
  const segments = decodeLocalizedPath(pathname).split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const [currentLocale, hub, publicSlug] = segments;
  const sourceLocale = (Object.keys(CAMPAIGN_HUB_FOLDER) as CampaignQuizLocale[])
    .find((locale) => locale === currentLocale && CAMPAIGN_HUB_FOLDER[locale] === hub);
  if (!sourceLocale) return null;

  if (!publicSlug) return campaignHubPath(targetLocale);
  const sourceSlug = campaignSourceSlug(publicSlug, sourceLocale);
  return campaignQuizPath(sourceSlug, targetLocale);
}
