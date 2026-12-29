import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

const copy: Record<string, string> = {
  'dailyGames.challengeComplete': 'Challenge Complete!',
  'dailyGames.correctAnswers': 'Correct Answers',
  'dailyGames.completionGreat': 'Great job — see you tomorrow!',
  'dailyGames.dayStreak': '{count}-day streak',
  'dailyGames.streakProgress': 'Seven-day streak progress',
  'dailyGames.tomorrowsStreakReward': "Tomorrow's streak reward",
  'dailyGames.tomorrowCoinReward': '+{count} coins after one more Daily Challenge',
  'dailyGames.keepStreakTomorrow': 'Come back tomorrow',
  'dailyGames.remindMeTomorrow': 'Remind me tomorrow',
  'dailyGames.reminderSetTomorrow': 'Reminder set for tomorrow',
  'dailyGames.savingReminder': 'Setting reminder...',
  'dailyGames.reminderSaveFailed': 'Reminder failed',
  'dailyGames.backToChallenges': 'Back to Challenges',
};

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, string | number>) => {
      const template = copy[key] ?? key;
      return template.replace(/\{(\w+)\}/g, (match, name) => String(params?.[name] ?? match));
    },
  }),
}));

import { DailyChallengeCompleteModal, DailyChallengeCompleteModalContent } from '../DailyChallengeCompleteModal';

describe('DailyChallengeCompleteModalContent comeback treatment', () => {
  it('does not offer a reminder when delivery is disabled by the backend', () => {
    render(
      <DailyChallengeCompleteModalContent
        title="Countdown"
        correct={4}
        total={5}
        onDone={vi.fn()}
        comebackCta={{
          streakDays: 1,
          tomorrowBonusCoins: 0,
          remindersEnabled: false,
          reminderScheduled: false,
          onReminder: vi.fn(),
        }}
      />,
    );

    expect(screen.queryByRole('button', { name: /remind me tomorrow/i })).not.toBeInTheDocument();
  });
});

describe('DailyChallengeCompleteModal reports', () => {
  const props = { open: true, title: 'Countdown', correct: 3, total: 5, onDone: vi.fn(), challengeType: 'countdown' };
  const attempt = { id: 'attempt-1', itemCount: 5, index: 2 } as ComponentProps<typeof DailyChallengeCompleteModal>['attempt'];

  it('has the flag for a finished run, and none without one', () => {
    const { rerender } = render(<DailyChallengeCompleteModal {...props} attempt={attempt} />);
    expect(document.querySelectorAll('[data-report-flag="daily-challenges"]')).toHaveLength(1);
    // Only what was on screen: the run ended with its third item.
    fireEvent.click(document.querySelector('[data-report-flag]')!);
    expect(document.querySelectorAll('[data-report-sheet] [aria-pressed]')).toHaveLength(3);
    rerender(<DailyChallengeCompleteModal {...props} />);
    expect(document.querySelectorAll('[data-report-flag]')).toHaveLength(0);
  });
});

describe('DailyChallengeCompleteModal practice rounds', () => {
  it('finishes immediately without rendering the member modal', async () => {
    const onDone = vi.fn();
    const { container, rerender } = render(
      <DailyChallengeCompleteModal open practice title="Countdown" correct={3} total={5} onDone={onDone} />,
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(onDone).toHaveBeenCalledWith();
    expect(container).toBeEmptyDOMElement();
    // A re-render with the same open state does not finish twice.
    rerender(<DailyChallengeCompleteModal open practice title="Countdown" correct={3} total={5} onDone={onDone} />);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
