import { describe, expect, it } from 'vitest';
import { HOME_COPY } from '../home-copy';

describe('localized Quizball brand and reward copy', () => {
  it.each([
    ['en', 'in-game coins', 'rare cosmetic', 'cannot be exchanged for money'],
    ['es', 'monedas del juego', 'cosméticos raros', 'no se pueden cambiar por dinero'],
    ['ka', 'სათამაშო ქოინები', 'იშვიათი კოსმეტიკური', 'ფულზე არ იცვლება'],
    ['tr', 'oyun içi jetonlar', 'nadir kozmetik', 'paraya çevrilemez'],
  ] as const)('describes only in-game Weekend League rewards for %s', (locale, coins, items, noCash) => {
    const rewardAnswer = HOME_COPY[locale].faq[1].a;
    expect(rewardAnswer).toContain(coins);
    expect(rewardAnswer).toContain(items);
    expect(rewardAnswer).toContain(noCash);
  });
});
