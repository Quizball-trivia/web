import { render, screen, waitFor } from '@testing-library/react';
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
