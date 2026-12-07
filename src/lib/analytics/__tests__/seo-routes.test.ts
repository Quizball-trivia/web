import { describe, expect, it } from 'vitest';
import { campaignHubPath, campaignQuizPath } from '@/features/campaign-quiz/campaignQuiz.routes';
import { isLightweightSeoRoute } from '@/lib/seo/lightweight-routes';
import { SEO_QUIZ_PATH, isSeoAnalyticsPath } from '../seo-routes';
describe('shared SEO routing for replay and vitals', () => {
  it.each(['en'] as const)('routes the %s quiz hub and its pages as SEO pages', (locale) => {
    for (const path of [campaignHubPath(locale), campaignQuizPath('arsenal', locale)]) {
      expect(SEO_QUIZ_PATH.test(path)).toBe(true);
      expect(isLightweightSeoRoute(path)).toBe(true);
    }
  });
  it.each(['/en'])('includes the public hub %s', path => {
    expect(isSeoAnalyticsPath(path)).toBe(true);
  });
  it.each(['/en/football-quiz', '/es/quiz-de-futbol/adivina-el-jugador/'])('includes %s', path => {
    expect(SEO_QUIZ_PATH.test(path)).toBe(true);
    expect(isSeoAnalyticsPath(path)).toBe(true);
  });
  it.each(['/es/football-quiz', '/en/football-quiz-extra', '/es/quiz-de-futbol/a/b', '/play'])('excludes %s', path => {
    expect(isSeoAnalyticsPath(path)).toBe(false);
  });
});
