import { describe, expect, it } from 'vitest';
import { HOME_COPY } from '../home-copy';

describe('localized Quizball brand and reward copy', () => {
  it.each([
    ['en', 'in-game coins', 'cosmetic items', 'cannot be exchanged for money'],
    ['es', 'monedas del juego', 'cosméticos', 'no se pueden cambiar por dinero'],
    ['ka', 'სათამაშო ქოინები', 'კოსმეტიკური', 'ფულზე არ იცვლება'],
    ['tr', 'oyun içi jetonlar', 'kozmetik', 'paraya çevrilemez'],
  ] as const)('describes only in-game rewards for %s', (locale, coins, items, noCash) => {
    const rewardAnswer = HOME_COPY[locale].faq[1].a.toLowerCase();
    expect(rewardAnswer).toContain(coins);
    expect(rewardAnswer).toContain(items);
    expect(rewardAnswer).toContain(noCash);
  });

  it('never promises the paused Weekend League', () => {
    expect(JSON.stringify(HOME_COPY)).not.toMatch(/weekend|hafta sonu|выходного дня|შაბათ-კვირ|akhir pekan|نهاية الأسبوع/i);
  });
});
