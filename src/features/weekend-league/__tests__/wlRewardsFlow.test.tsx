import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { translate, type MessageKey } from '@/lib/i18n/messages';
import type { WlRewardReceipt } from '../rewards/wlRewards';

const api = vi.hoisted(() => ({
  getMyWlRewards: vi.fn(),
  ackWlReward: vi.fn(),
  getMyEventAwards: vi.fn(),
  updateMe: vi.fn(),
}));
vi.mock('@/lib/repositories/wlRewards.repo', () => ({ getMyWlRewards: api.getMyWlRewards, ackWlReward: api.ackWlReward }));
vi.mock('@/lib/repositories/eventAwards.repo', () => ({ getMyEventAwards: api.getMyEventAwards }));
vi.mock('@/lib/api/endpoints', () => ({ updateMe: api.updateMe }));
vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: MessageKey, params?: Record<string, string | number>) => translate('en', key, params),
  }),
}));
vi.mock('@/lib/sounds/useGameSounds', async (importOriginal) => ({ ...(await importOriginal<object>()), useGameSounds: () => ({ playSfx: vi.fn() }) }));

interface TestUser { id: string; level?: number; avatar_customization: Record<string, string> | null; avatar_url: string | null }
interface TestAuthState {
  status: 'authenticated' | 'anonymous';
  user: TestUser | null;
  setAuthenticated: (user: TestUser) => void;
}
vi.mock('@/stores/auth.store', async () => {
  const { create } = await import('zustand');
  return {
    useAuthStore: create<TestAuthState>((set) => ({
      status: 'authenticated',
      user: null,
      setAuthenticated: (user) => set({ user, status: 'authenticated' }),
    })),
  };
});

import { useAuthStore } from '@/stores/auth.store';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { rewardSession } from '../rewards/rewardSession';
import { WlFinalRewards } from '../rewards/WlFinalRewards';
import { WlRewardCeremonyHost } from '../rewards/WlRewardCeremonyHost';
import { queryKeys } from '@/lib/queries/queryKeys';

const auth = useAuthStore as unknown as {
  getState: () => TestAuthState;
  setState: (partial: Partial<TestAuthState>) => void;
};
const ALICE: TestUser = { id: 'alice', level: 1, avatar_customization: { hair: 'hair_boy_basic' }, avatar_url: null };
const BOB: TestUser = { id: 'bob', level: 1, avatar_customization: null, avatar_url: null };

const TOURNAMENT = 't-final';
const JERSEY = { slug: 'avatar_jersey_wl_retro_home', avatarPartId: 'jersey_wl_retro_home', slot: 'jersey' as const };

function coinReward(overrides: Partial<WlRewardReceipt> = {}): WlRewardReceipt {
  return {
    id: 'r-coins', tournamentId: TOURNAMENT, weekKey: '2026-10-03', band: 'participant',
    finalRank: null, coins: 1500, items: [], grantedAt: '2026-10-04T12:00:00Z', seen: false, ...overrides,
  };
}
const packReward = (overrides: Partial<WlRewardReceipt> = {}) =>
  coinReward({ id: 'r-pack', band: 'winner', finalRank: 1, coins: 40000, items: [JERSEY], ...overrides });

/** The server's view, per account: acknowledging flips `seen` for every later fetch. */
function serve(byUser: Record<string, WlRewardReceipt[]>) {
  const rewards = { ...byUser };
  api.getMyWlRewards.mockImplementation(async () => rewards[auth.getState().user?.id ?? ''] ?? []);
  api.ackWlReward.mockImplementation(async (id: string) => {
    for (const userId of Object.keys(rewards)) {
      rewards[userId] = rewards[userId].map((reward) => (reward.id === id ? { ...reward, seen: true } : reward));
    }
    return { acknowledged: true };
  });
  return { set: (userId: string, next: WlRewardReceipt[]) => { rewards[userId] = next; } };
}

function mount(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return { ...view, client, rerenderUi: (next: React.ReactNode) => view.rerender(<QueryClientProvider client={client}>{next}</QueryClientProvider>) };
}

/** Wait until every request has landed AND React has rendered the result, so a
 *  "nothing is shown" assertion cannot pass merely because it ran too early. */
async function settle(client: QueryClient) {
  await waitFor(() => expect(client.isFetching() + client.isMutating()).toBe(0), { timeout: 10_000 });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)); });
}

// Under parallel CI load the first fetch + render can take seconds.
const WAIT = { timeout: 10_000 };
vi.setConfig({ testTimeout: 30_000 });
const dialogs = () => screen.queryAllByRole('dialog');
// The coin figure counts up on real timers, so "the reveal opened" waits for the static title.
const participantRevealOpened = () => screen.findByText('Thanks for playing', undefined, WAIT);

beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getMyEventAwards.mockResolvedValue({ data: [], error: null });
  api.updateMe.mockImplementation(async (body: { avatar_customization: unknown }) => body);
  window.sessionStorage.clear();
  rewardSession.resetForTests();
  auth.setState({ status: 'authenticated', user: { ...ALICE } });
});
afterEach(() => { cleanup(); });

describe('app-wide reward reveal', () => {
  it('plays an unopened reward once, and acknowledging it stops any replay', async () => {
    serve({ alice: [coinReward()] });
    const first = mount(<WlRewardCeremonyHost />);
    expect(await participantRevealOpened()).toBeTruthy();
    expect(dialogs()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Collect' }));
    await waitFor(() => expect(dialogs()).toHaveLength(0), WAIT);
    await settle(first.client);
    expect(api.ackWlReward).toHaveBeenCalledTimes(1);
    expect(api.ackWlReward).toHaveBeenCalledWith('r-coins');

    // A later visit in a brand-new browser session must stay quiet too.
    first.unmount();
    window.sessionStorage.clear();
    rewardSession.resetForTests();
    const second = mount(<WlRewardCeremonyHost />);
    await settle(second.client);
    expect(api.getMyWlRewards).toHaveBeenCalled();
    expect(dialogs()).toHaveLength(0);
    expect(api.ackWlReward).toHaveBeenCalledTimes(1);
  });

  it('keeps a closed reward closed when the acknowledgement failed, and tells the server again later', async () => {
    serve({ alice: [coinReward()] });
    api.ackWlReward.mockRejectedValue(new Error('offline'));
    const first = mount(<WlRewardCeremonyHost />);
    await participantRevealOpened();
    fireEvent.click(screen.getByRole('button', { name: 'Collect' }));
    await waitFor(() => expect(dialogs()).toHaveLength(0), WAIT);
    await settle(first.client);
    expect(dialogs()).toHaveLength(0);
    expect(api.ackWlReward).toHaveBeenCalledTimes(1);

    // Same tab, new mount (e.g. back from a fullscreen game): the server still
    // says "unseen", yet it must not replay — and the ack is retried.
    first.unmount();
    api.ackWlReward.mockResolvedValue({ acknowledged: true });
    const second = mount(<WlRewardCeremonyHost />);
    await settle(second.client);
    expect(dialogs()).toHaveLength(0);
    expect(api.ackWlReward).toHaveBeenCalledTimes(2);
  });

  it('never shows one account\'s reward to the next account on the same browser', async () => {
    serve({ alice: [packReward()], bob: [] });
    const view = mount(<WlRewardCeremonyHost />);
    expect(await screen.findByText('Champion pack', undefined, WAIT)).toBeTruthy();

    act(() => auth.setState({ status: 'anonymous', user: null }));
    await waitFor(() => expect(dialogs()).toHaveLength(0), WAIT);

    const callsBefore = api.getMyWlRewards.mock.calls.length;
    act(() => auth.setState({ status: 'authenticated', user: { ...BOB } }));
    await settle(view.client);
    expect(api.getMyWlRewards.mock.calls.length).toBe(callsBefore + 1);
    expect(dialogs()).toHaveLength(0);
    expect(api.updateMe).not.toHaveBeenCalled();
  });

  it('keeps re-sending a failed acknowledgement on every fresh fetch until it sticks', async () => {
    serve({ alice: [coinReward()] });
    api.ackWlReward.mockRejectedValue(new Error('offline'));
    const view = mount(<WlRewardCeremonyHost />);
    await participantRevealOpened();
    fireEvent.click(screen.getByRole('button', { name: 'Collect' }));
    await waitFor(() => expect(dialogs()).toHaveLength(0), WAIT);
    await settle(view.client);
    expect(api.ackWlReward).toHaveBeenCalledTimes(1);

    for (const expected of [2, 3]) {
      await act(async () => { await view.client.invalidateQueries({ queryKey: queryKeys.weekendLeague.rewards('alice') }); });
      await settle(view.client);
      expect(api.ackWlReward).toHaveBeenCalledTimes(expected);
      expect(dialogs()).toHaveLength(0);
    }
  });

  it('remembers a reveal closed in another tab, across a reload of this one', async () => {
    serve({ alice: [coinReward()] });
    const view = mount(<WlRewardCeremonyHost />);
    await participantRevealOpened();

    act(() => { rewardSession.receiveDismissal('r-coins'); });
    await waitFor(() => expect(dialogs()).toHaveLength(0), WAIT);
    expect(window.sessionStorage.getItem('qb_wl_reward_dismissed')).toContain('r-coins');

    // Reload: memory is gone, session storage is not, and the server still says unseen.
    view.unmount();
    rewardSession.resetForTests();
    const reloaded = mount(<WlRewardCeremonyHost />);
    await settle(reloaded.client);
    expect(dialogs()).toHaveLength(0);
    expect(api.ackWlReward).toHaveBeenCalledWith('r-coins');
  });

  it('finishes the reveal it started when another reward arrives ahead of it, then shows that one', async () => {
    const server = serve({ alice: [coinReward()] });
    const view = mount(<WlRewardCeremonyHost />);
    expect(await participantRevealOpened()).toBeTruthy();

    // A second receipt lands and sorts first.
    server.set('alice', [packReward({ tournamentId: 'another-weekend' }), coinReward()]);
    await act(async () => { await view.client.invalidateQueries({ queryKey: queryKeys.weekendLeague.rewards('alice') }); });
    await settle(view.client);
    expect(dialogs()).toHaveLength(1);
    expect(screen.getByText('Thanks for playing')).toBeTruthy();
    expect(screen.queryByText('Champion pack')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Collect' }));
    expect(await screen.findByText('Champion pack', undefined, WAIT)).toBeTruthy();
    expect(dialogs()).toHaveLength(1);
    expect(api.ackWlReward).toHaveBeenCalledTimes(1);
    expect(api.ackWlReward).toHaveBeenCalledWith('r-coins');
  });

});

describe('rewards on the final result screen', () => {
  function Screen({ onResult }: { onResult: boolean }) {
    return (
      <>
        {onResult && <WlFinalRewards tournamentId={TOURNAMENT} />}
        <WlRewardCeremonyHost />
      </>
    );
  }

  it('does not auto-play over the result screen, then hands an unopened pack to the app-wide reveal when the player leaves', async () => {
    serve({ alice: [packReward()] });
    const view = mount(<Screen onResult />);

    expect(await screen.findByText('+40,000', undefined, WAIT)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open pack' })).toBeTruthy();
    await settle(view.client);
    expect(dialogs()).toHaveLength(0);

    // Player quits the result screen without opening the pack.
    view.rerenderUi(<Screen onResult={false} />);
    expect(await screen.findByText('Champion pack', undefined, WAIT)).toBeTruthy();
    expect(dialogs()).toHaveLength(1);
    expect(api.ackWlReward).not.toHaveBeenCalled();
  });

  it('a pack opened and closed on the result screen is not replayed by the app-wide reveal afterwards', async () => {
    serve({ alice: [coinReward({ band: 'top10', finalRank: 7, coins: 8000 })] });
    // Even if the acknowledgement never reaches the server.
    api.ackWlReward.mockRejectedValue(new Error('offline'));
    const view = mount(<Screen onResult />);
    fireEvent.click(await screen.findByRole('button', { name: 'Collect' }, WAIT));
    expect(await screen.findByText('Top 10 finish', undefined, WAIT)).toBeTruthy();
    expect(dialogs()).toHaveLength(1);

    fireEvent.click(screen.getAllByRole('button', { name: 'Collect' }).at(-1)!);
    await waitFor(() => expect(dialogs()).toHaveLength(0), WAIT);
    await settle(view.client);
    expect(api.ackWlReward).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Collect' })).toBeNull();
    expect(screen.getByText('+8,000')).toBeTruthy();

    view.rerenderUi(<Screen onResult={false} />);
    await settle(view.client);
    expect(dialogs()).toHaveLength(0);
  });

  it('equips through the profile update, keeps the rest of the avatar, and does not overwrite newer account state', async () => {
    serve({ alice: [packReward()] });
    let finishSave: (value: { avatar_customization: Record<string, string> }) => void = () => undefined;
    api.updateMe.mockImplementation(() => new Promise((resolve) => { finishSave = resolve; }));
    mount(<WlFinalRewards tournamentId={TOURNAMENT} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open pack' }, WAIT));
    fireEvent.click(await screen.findByRole('button', { name: 'Skip' }, WAIT));
    const equipButton = await screen.findByRole('button', { name: 'Equip now' }, WAIT);
    fireEvent.click(equipButton);

    await waitFor(() => expect(api.updateMe).toHaveBeenCalledTimes(1));
    const sent = { hair: 'hair_boy_basic', jersey: 'jersey_wl_retro_home' };
    expect(api.updateMe).toHaveBeenCalledWith({ avatar_customization: sent });

    // The account changes while the save is in flight (a level-up lands).
    act(() => auth.setState({ user: { ...auth.getState().user!, level: 2 } }));
    await act(async () => { finishSave({ avatar_customization: sent }); });

    expect(await screen.findByText('Equipped', undefined, WAIT)).toBeTruthy();
    expect(auth.getState().user).toMatchObject({ id: 'alice', level: 2, avatar_customization: sent });
  });

  it('does not write a finished equip into a different account', async () => {
    serve({ alice: [packReward()] });
    let finishSave: (value: { avatar_customization: Record<string, string> }) => void = () => undefined;
    api.updateMe.mockImplementation(() => new Promise((resolve) => { finishSave = resolve; }));
    mount(<WlFinalRewards tournamentId={TOURNAMENT} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open pack' }, WAIT));
    fireEvent.click(await screen.findByRole('button', { name: 'Skip' }, WAIT));
    fireEvent.click(await screen.findByRole('button', { name: 'Equip now' }, WAIT));
    await waitFor(() => expect(api.updateMe).toHaveBeenCalledTimes(1));

    act(() => auth.setState({ status: 'authenticated', user: { ...BOB } }));
    await act(async () => { finishSave({ avatar_customization: { jersey: 'jersey_wl_retro_home' } }); });
    expect(auth.getState().user).toEqual(BOB);
  });

  it('lets go of the reveal when the account changes under an open one, so the next account sees theirs', async () => {
    serve({ alice: [packReward()], bob: [coinReward({ id: 'r-bob', tournamentId: 'bobs-tournament' })] });
    const view = mount(<Screen onResult />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open pack' }, WAIT));
    expect(await screen.findByText('Champion pack', undefined, WAIT)).toBeTruthy();

    act(() => auth.setState({ status: 'authenticated', user: { ...BOB } }));
    await settle(view.client);
    expect(screen.queryByText('Champion pack')).toBeNull();
    // Bob's own unopened reward is revealed by the app-wide host: the slot was released.
    expect(await participantRevealOpened()).toBeTruthy();
    expect(dialogs()).toHaveLength(1);
  });

  it('ignores a reward from another tournament', async () => {
    serve({ alice: [coinReward({ tournamentId: 'last-week', seen: true })] });
    const view = mount(<WlFinalRewards tournamentId={TOURNAMENT} />);
    await settle(view.client);
    expect(screen.getByText('Working out your rewards…')).toBeTruthy();
    expect(screen.queryByText('+1,500')).toBeNull();
  });

});

describe('earn-only jerseys', () => {
  it('are never handed to generated bot or placeholder avatars', () => {
    const jerseys = new Set<string>();
    for (let i = 0; i < 3000; i += 1) jerseys.add(String(randomBotAvatar(`bot-${i}`).jersey));
    expect(jerseys.size).toBeGreaterThan(20);
    expect([...jerseys].filter((id) => id.startsWith('jersey_wl_'))).toEqual([]);
  });
});
