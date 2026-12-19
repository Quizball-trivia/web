import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALES } from '@/lib/i18n/locale';
import { DOWNLOAD_COPY } from '@/lib/seo/app-download';
import { isLightweightSeoRoute } from '@/lib/seo/lightweight-routes';

vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND'); } }));

import DownloadPage, { generateMetadata } from '../page';

describe('official Android download page', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it.each(LOCALES)('sets canonical and reciprocal alternates for %s without overriding indexability', async (locale) => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
    expect(metadata.alternates?.canonical).toBe(`https://quizball.io/${locale}/download`);
    expect(metadata.alternates?.languages).toEqual({
      en: 'https://quizball.io/en/download', ka: 'https://quizball.io/ka/download',
      es: 'https://quizball.io/es/download', tr: 'https://quizball.io/tr/download',
      ru: 'https://quizball.io/ru/download', 'pt-BR': 'https://quizball.io/pt/download',
      de: 'https://quizball.io/de/download',
      fr: 'https://quizball.io/fr/download',
      el: 'https://quizball.io/el/download',
      it: 'https://quizball.io/it/download',
      id: 'https://quizball.io/id/download',
      ar: 'https://quizball.io/ar/download',
      'x-default': 'https://quizball.io/en/download',
    });
    // Inherit production/preview robots from the root; do not accidentally index previews.
    expect(metadata.robots).toBeUndefined();
    expect(metadata.description).toBe(DOWNLOAD_COPY[locale].description);
  });

  it('rejects unsupported locales in both the document and metadata', async () => {
    const params = Promise.resolve({ locale: 'xx' });
    await expect(DownloadPage({ params })).rejects.toThrow('NOT_FOUND');
    await expect(generateMetadata({ params })).rejects.toThrow('NOT_FOUND');
  });

  it('uses lightweight providers only for exact download and existing public quiz paths', () => {
    for (const locale of LOCALES) {
      expect(isLightweightSeoRoute(`/${locale}/download`)).toBe(true);
      expect(isLightweightSeoRoute(`/${locale}/download/`)).toBe(true);
    }
    expect(isLightweightSeoRoute('/en/football-quiz/career-path')).toBe(true);
    expect(isLightweightSeoRoute('/es/quiz-de-futbol')).toBe(true);
    expect(isLightweightSeoRoute('/ru/futbolnaya-viktorina')).toBe(true);
    expect(isLightweightSeoRoute('/ru/futbolnaya-viktorina/viktorina-arsenal')).toBe(true);
    expect(isLightweightSeoRoute('/pt/quiz-de-futebol')).toBe(true);
    expect(isLightweightSeoRoute('/pt/quiz-de-futebol/adivinhe-o-jogador')).toBe(true);
    expect(isLightweightSeoRoute('/de/fussball-quiz')).toBe(true);
    expect(isLightweightSeoRoute('/de/fussball-quiz/fussballer-erraten')).toBe(true);
    expect(isLightweightSeoRoute('/de/fussball-quiz-mit-freunden')).toBe(false);
    expect(isLightweightSeoRoute('/pt/quiz-de-futbol')).toBe(false);
    for (const path of ['/en', '/play', '/auth/welcome', '/xx/download', '/en/download/other', '/download']) {
      expect(isLightweightSeoRoute(path)).toBe(false);
    }
  });
});
