/** Routes that render without authentication, player state or the full app provider tree. */
export function isLightweightSeoRoute(pathname: string): boolean {
  return /^\/(?:(?:en|ka)\/football-quiz|es\/quiz-de-futbol|ru\/futbolnaya-viktorina|pt\/quiz-de-futebol|de\/fussball-quiz|tr\/futbol-bilgi-yarismasi|fr\/quiz-foot|it\/quiz-calcio|id\/kuis-sepak-bola|ar\/(?:اختبار-كرة-القدم|%D8%A7%D8%AE%D8%AA%D8%A8%D8%A7%D8%B1-%D9%83%D8%B1%D8%A9-%D8%A7%D9%84%D9%82%D8%AF%D9%85)|el\/kouiz-podosfairou)(?:\/[^/]+)?\/?$/.test(pathname)
    || /^\/(?:en|ka|es|tr|ru|pt|de|fr|el|it|id|ar)\/download\/?$/.test(pathname);
}
