import { beforeEach, describe, expect, it, vi } from 'vitest';

const listCampaignQuizPagesMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/campaign-quiz/campaignQuiz.api', () => ({
  listCampaignQuizPages: listCampaignQuizPagesMock,
}));

import { generateMetadata } from '@/app/[locale]/football-quiz/page';
import { generateMetadata as generateSpanishMetadata } from '@/app/[locale]/quiz-de-futbol/page';
import { generateMetadata as generateRussianMetadata } from '@/app/[locale]/futbolnaya-viktorina/page';
import { generateMetadata as generatePortugueseMetadata } from '@/app/[locale]/quiz-de-futebol/page';
import { generateMetadata as generateGermanMetadata } from '@/app/[locale]/fussball-quiz/page';
import { generateMetadata as generateTurkishMetadata } from '@/app/[locale]/futbol-bilgi-yarismasi/page';

const clubBadges = { slug: 'club-badges', locale_mode: 'en_only', category: 'quiz_type', breadcrumb_label: 'Club badges' };

// No quiz has a ka, pt, de, tr or fr edition unless a test says so: those catalogs are then empty.
const withEditions = (...editions: string[]) => async (locale: string) =>
  !['ka', 'pt', 'de', 'tr', 'fr', 'el', 'it', 'id', 'ar'].includes(locale) || editions.includes(locale) ? [clubBadges] : [];
beforeEach(() => {
  listCampaignQuizPagesMock.mockReset().mockImplementation(withEditions());
});

describe('German football quiz hub metadata', () => {
  it('leads with the landing H1 phrase, links every edition and announces de', async () => {
    listCampaignQuizPagesMock.mockImplementation(withEditions('de'));
    const metadata = await generateGermanMetadata({ params: Promise.resolve({ locale: 'de' }) });

    expect(metadata.title).toEqual({ absolute: expect.stringMatching(/^Fußball-Quiz: Fragen und Antworten online/) });
    expect(String((metadata.title as { absolute: string }).absolute)).toContain('teste dein Fußballwissen');
    expect(metadata.alternates).toEqual({
      canonical: 'https://quizball.io/de/fussball-quiz',
      languages: {
        en: 'https://quizball.io/en/football-quiz',
        es: 'https://quizball.io/es/quiz-de-futbol',
        ru: 'https://quizball.io/ru/futbolnaya-viktorina',
        de: 'https://quizball.io/de/fussball-quiz',
        'x-default': 'https://quizball.io/en/football-quiz',
      },
    });
    expect(metadata.openGraph).toMatchObject({ locale: 'de_DE', alternateLocale: ['en_GB', 'es_ES', 'ru_RU'] });

    listCampaignQuizPagesMock.mockImplementation(withEditions('de', 'pt'));
    const withPortuguese = await generateGermanMetadata({ params: Promise.resolve({ locale: 'de' }) });
    expect(withPortuguese.alternates?.languages).toHaveProperty('pt-BR', 'https://quizball.io/pt/quiz-de-futebol');
  });

  it('the other hubs link the de hub only once a quiz has a de edition', async () => {
    for (const metadata of [
      await generateMetadata({ params: Promise.resolve({ locale: 'en' }) }),
      await generateSpanishMetadata({ params: Promise.resolve({ locale: 'es' }) }),
      await generateRussianMetadata({ params: Promise.resolve({ locale: 'ru' }) }),
    ]) {
      expect(metadata.alternates?.languages).not.toHaveProperty('de');
    }
    listCampaignQuizPagesMock.mockImplementation(withEditions('de', 'pt'));
    for (const metadata of [
      await generateMetadata({ params: Promise.resolve({ locale: 'en' }) }),
      await generateSpanishMetadata({ params: Promise.resolve({ locale: 'es' }) }),
      await generateRussianMetadata({ params: Promise.resolve({ locale: 'ru' }) }),
      await generatePortugueseMetadata({ params: Promise.resolve({ locale: 'pt' }) }),
    ]) {
      expect(metadata.alternates?.languages).toHaveProperty('de', 'https://quizball.io/de/fussball-quiz');
    }
  });

  it('has no metadata without a de edition, while the de catalog is unreadable, or outside the de locale', async () => {
    await expect(generateGermanMetadata({ params: Promise.resolve({ locale: 'de' }) })).resolves.toEqual({});
    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => {
      if (locale === 'de') throw new Error('400');
      return [clubBadges];
    });
    await expect(generateGermanMetadata({ params: Promise.resolve({ locale: 'de' }) })).resolves.toEqual({});
    await expect(generateGermanMetadata({ params: Promise.resolve({ locale: 'en' }) })).resolves.toEqual({});
  });
});

describe('Georgian and Turkish football quiz hub metadata', () => {
  it('withholds a language until its catalog has an edition, and a rejected catalog means no hub', async () => {
    await expect(generateTurkishMetadata({ params: Promise.resolve({ locale: 'tr' }) })).resolves.toEqual({});
    await expect(generateMetadata({ params: Promise.resolve({ locale: 'ka' }) })).resolves.toEqual({});
    const english = await generateMetadata({ params: Promise.resolve({ locale: 'en' }) });
    expect(english.alternates?.languages).not.toHaveProperty('tr');
    expect(english.alternates?.languages).not.toHaveProperty('ka');

    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => {
      if (locale === 'tr') throw new Error('400');
      return [clubBadges];
    });
    await expect(generateTurkishMetadata({ params: Promise.resolve({ locale: 'tr' }) })).resolves.toEqual({});
  });

  it('opens the Georgian hub from the ka catalog, not from locale_mode alone', async () => {
    listCampaignQuizPagesMock.mockImplementation(async (locale: string) => {
      if (locale === 'ka') return [];
      return [{ ...clubBadges, locale_mode: 'en_ka' }];
    });
    await expect(generateMetadata({ params: Promise.resolve({ locale: 'ka' }) })).resolves.toEqual({});

    listCampaignQuizPagesMock.mockImplementation(withEditions('ka'));
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'ka' }) });
    expect(metadata.alternates?.canonical).toBe('https://quizball.io/ka/football-quiz');
    expect(metadata.alternates?.languages).toHaveProperty('ka', 'https://quizball.io/ka/football-quiz');
  });
});
