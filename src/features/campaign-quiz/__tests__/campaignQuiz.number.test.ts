import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatCampaignNumber } from '../campaignQuiz.number';

const ONE_DECIMAL = { minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const NBSP = ' ';

describe('formatCampaignNumber — Georgian', () => {
  afterEach(() => vi.restoreAllMocks());

  it('never asks the runtime for Georgian number data, so a browser without it renders the same text', () => {
    const NativeNumberFormat = Intl.NumberFormat;
    const requested: unknown[] = [];
    vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (locales?: string | string[], options?: Intl.NumberFormatOptions) {
      requested.push(locales);
      return new NativeNumberFormat(locales, options);
    } as typeof Intl.NumberFormat);
    const toLocaleString = vi.spyOn(Number.prototype, 'toLocaleString');

    expect(formatCampaignNumber(2.55, 'ka', ONE_DECIMAL)).toBe('2,6');
    expect(formatCampaignNumber(12345, 'ka')).toBe(`12${NBSP}345`);
    expect(requested.every((locale) => !String(locale).startsWith('ka'))).toBe(true);
    expect(toLocaleString).not.toHaveBeenCalled();
  });
});
