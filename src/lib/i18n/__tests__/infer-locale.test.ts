import { describe, expect, it } from 'vitest';

import { inferLocaleFromSignals } from '../infer-locale';

describe('inferLocaleFromSignals', () => {
  it('uses Georgian when the browser language is Georgian', () => {
    expect(inferLocaleFromSignals({
      languages: ['ka-GE', 'en-US'],
      timeZone: 'America/New_York',
    })).toBe('ka');
  });

  it('uses Georgian when the browser timezone is Tbilisi', () => {
    expect(inferLocaleFromSignals({
      languages: ['en-US'],
      timeZone: 'Asia/Tbilisi',
    })).toBe('ka');
  });

  it('does not infer Turkish from timezone or country alone', () => {
    expect(inferLocaleFromSignals({
      languages: ['en-US'],
      timeZone: 'Europe/Istanbul',
      country: 'TR',
    })).toBe('en');
  });

  it('keeps the explicit Georgian country signal ahead of a Spanish browser language', () => {
    expect(inferLocaleFromSignals({
      languages: ['es-ES'],
      country: 'GE',
    })).toBe('ka');
  });

  it('falls back to English for unsupported browser languages and timezones', () => {
    expect(inferLocaleFromSignals({
      languages: ['nl-NL'],
      language: 'nl-NL',
      timeZone: 'Europe/Amsterdam',
    })).toBe('en');
  });

  it('uses French for French, Belgian, Swiss, Canadian and African browser language tags', () => {
    for (const tag of ['fr', 'fr-FR', 'fr-BE', 'fr-CH', 'fr-CA', 'fr-MA', 'fr-SN', 'fr-CI', 'fr_BE', 'FR-fr']) expect(inferLocaleFromSignals({ languages: [tag], language: tag })).toBe('fr');
    expect(inferLocaleFromSignals({ languages: ['fr-FR', 'de-DE'], language: 'fr-FR' })).toBe('fr');
    expect(inferLocaleFromSignals({ languages: ['de-DE', 'fr-FR'], language: 'de-DE' })).toBe('de');
    expect(inferLocaleFromSignals({ languages: ['en-US', 'fr-FR'], language: 'en-US' })).toBe('fr');
  });

  it('follows the browser order between the languages we offer', () => {
    expect(inferLocaleFromSignals({ languages: ['pt-BR', 'es'], language: 'pt-BR' })).toBe('pt');
    expect(inferLocaleFromSignals({ languages: ['en-US', 'ru', 'pt-BR'], language: 'en-US' })).toBe('ru');
  });
});
