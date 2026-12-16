import { beforeEach, describe, expect, it, vi } from 'vitest';

const listCampaignQuizPagesMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/campaign-quiz/campaignQuiz.api', async (importOriginal) => ({
  CampaignQuizApiError: (await importOriginal<typeof import('@/features/campaign-quiz/campaignQuiz.api')>()).CampaignQuizApiError,
  listCampaignQuizPages: listCampaignQuizPagesMock,
}));

import sitemap from '../sitemap';
import { CampaignQuizApiError } from '@/features/campaign-quiz/campaignQuiz.api';
import { DOWNLOAD_UPDATED_AT } from '@/lib/seo/app-download';

describe('sitemap lastModified signals', () => {
  beforeEach(() => {
    listCampaignQuizPagesMock.mockReset();
  });

  it('omits fake dates from evergreen pages and uses CMS dates for campaign URLs', async () => {
    const catalog = [
      { slug: 'club-badges', locale_mode: 'en_only', updated_at: '2026-08-12T10:00:00.000Z' },
      { slug: 'liverpool', locale_mode: 'en_only', updated_at: '2026-08-20T12:30:00.000Z' },
    ];
    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => (locale === 'ka' || locale === 'tr' ? [] : catalog));

    const entries = await sitemap();
    const englishHome = entries.find((entry) => entry.url.endsWith('/en'));
    const hub = entries.find((entry) => entry.url.endsWith('/en/football-quiz'));
    const liverpool = entries.find((entry) => entry.url.endsWith('/en/football-quiz/liverpool'));

    expect(englishHome?.lastModified).toBeUndefined();
    for (const locale of ['en', 'ka', 'es', 'tr']) {
      const downloads = entries.filter((entry) => entry.url === `https://quizball.io/${locale}/download`);
      expect(downloads).toHaveLength(1);
      expect(downloads[0].lastModified).toEqual(new Date(DOWNLOAD_UPDATED_AT));
    }
    expect(entries.find((entry) => entry.url.endsWith('/en/about'))?.lastModified)
      .toEqual(new Date('2026-08-30T00:00:00.000Z'));
    expect(entries.find((entry) => entry.url.endsWith('/es/editorial-methodology'))?.lastModified)
      .toEqual(new Date('2026-08-30T00:00:00.000Z'));
    expect(entries.find((entry) => entry.url.endsWith('/en/football-knowledge-index'))?.lastModified)
      .toEqual(new Date('2026-08-30T00:00:00.000Z'));
    expect(entries.some((entry) => entry.url.endsWith('/es/football-knowledge-index'))).toBe(true);
    expect(entries.some((entry) => entry.url.endsWith('/ka/football-knowledge-index'))).toBe(false);
    expect(entries.some((entry) => entry.url.endsWith('/en/press'))).toBe(true);
    expect(entries.some((entry) => entry.url.endsWith('/es/press'))).toBe(true);
    expect(entries.some((entry) => entry.url.endsWith('/ka/press'))).toBe(false);
    expect(hub?.lastModified).toEqual(new Date('2026-08-20T12:30:00.000Z'));
    expect(entries.find((entry) => entry.url === 'https://quizball.io/ru/futbolnaya-viktorina')?.lastModified)
      .toEqual(new Date('2026-08-20T12:30:00.000Z'));
    expect(entries.find((entry) => entry.url === 'https://quizball.io/ru/futbolnaya-viktorina/ugaday-klub-po-embleme')?.lastModified)
      .toEqual(new Date('2026-08-12T10:00:00.000Z'));
    expect(entries.some((entry) => entry.url === 'https://quizball.io/ru/futbolnaya-viktorina/viktorina-liverpul')).toBe(true);
    expect(liverpool?.lastModified).toEqual(new Date('2026-08-20T12:30:00.000Z'));
    expect(entries.some((entry) => entry.url.endsWith('/ka/football-quiz'))).toBe(false);
  });

  it.each([
    ['it', 'https://quizball.io/it/quiz-calcio', 'https://quizball.io/it/quiz-calcio/indovina-lo-stemma', 'https://quizball.io/it/quiz-calcio/quiz-liverpool'],
    ['ka', 'https://quizball.io/ka/football-quiz', 'https://quizball.io/ka/football-quiz/club-badges', 'https://quizball.io/ka/football-quiz/liverpool'],
  ])('lists the %s hub and a quiz page only when that catalog has its edition', async (language, hub, listed, unlisted) => {
    const pages = [
      { slug: 'club-badges', locale_mode: 'en_ka', updated_at: '2026-08-12T10:00:00.000Z' },
      { slug: 'liverpool', locale_mode: 'en_ka', updated_at: '2026-08-20T12:30:00.000Z' },
    ];
    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => (locale === language ? pages.slice(0, 1) : pages));

    const entries = await sitemap();

    expect(entries.find((entry) => entry.url === hub)?.lastModified).toEqual(new Date('2026-08-12T10:00:00.000Z'));
    expect(entries.some((entry) => entry.url === listed)).toBe(true);
    expect(entries.some((entry) => entry.url === unlisted)).toBe(false);
  });

  it('a backend without Portuguese pages (400 on locale=pt) gives no pt entries instead of failing', async () => {
    const pages = [{ slug: 'liverpool', locale_mode: 'en_only', updated_at: '2026-08-20T12:30:00.000Z' }];
    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => {
      if (locale === 'pt') throw new CampaignQuizApiError(400);
      return pages;
    });

    const entries = await sitemap();

    expect(entries.some((entry) => entry.url.includes('/pt/quiz-de-futebol'))).toBe(false);
    expect(entries.some((entry) => entry.url.endsWith('/en/football-quiz/liverpool'))).toBe(true);

    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => {
      if (locale === 'pt') throw new CampaignQuizApiError(503);
      return pages;
    });
    await expect(sitemap()).rejects.toBeInstanceOf(CampaignQuizApiError);
  });
});
