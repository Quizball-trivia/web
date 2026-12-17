/** Shared by capture and replay: Spanish, Russian, Portuguese, German, Turkish and French quiz URLs have a translated base. */
export const SEO_QUIZ_PATH = /^\/(?:(?:en|ka)\/football-quiz|es\/quiz-de-futbol|ru\/futbolnaya-viktorina|pt\/quiz-de-futebol|de\/fussball-quiz|tr\/futbol-bilgi-yarismasi|fr\/quiz-foot|it\/quiz-calcio|id\/kuis-sepak-bola|ar\/(?:اختبار-كرة-القدم|%D8%A7%D8%AE%D8%AA%D8%A8%D8%A7%D8%B1-%D9%83%D8%B1%D8%A9-%D8%A7%D9%84%D9%82%D8%AF%D9%85)|el\/kouiz-podosfairou)(?:\/[^/?#]+)?\/?$/;
export const SEO_LANDING_PATH = /^\/(?:en|ka|es|tr|ru|pt|de|fr|el|it|id|ar)\/?$/;

export function isSeoAnalyticsPath(pathname: string): boolean {
  return SEO_LANDING_PATH.test(pathname) || SEO_QUIZ_PATH.test(pathname);
}
