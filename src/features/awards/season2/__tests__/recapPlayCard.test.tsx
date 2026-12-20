import { Suspense, lazy, type ComponentType } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fixture = vi.hoisted(() => ({
  recap: null as Record<string, unknown> | null,
  ack: vi.fn(),
  /** Replaces the server's answer to an acknowledgement (default: accepted, the recap is seen from then on). */
  ackReply: null as null | (() => Promise<{ acknowledged: boolean }>),
}));

vi.mock('next/dynamic', () => ({
  default: (load: () => Promise<{ default: ComponentType<Record<string, unknown>> } | ComponentType<Record<string, unknown>>>) => {
    const Lazy = lazy(async () => {
      const mod = await load();
      return 'default' in mod ? mod : { default: mod };
    });
    return (props: Record<string, unknown>) => <Suspense fallback={null}><Lazy {...props} /></Suspense>;
  },
}));
vi.mock('@/stores/auth.store', async () => {
  const { create } = await import('zustand');
  return { useAuthStore: create(() => ({ status: 'authenticated', user: { id: 'member', nickname: 'Nick' } as { id: string; nickname: string } | null })) };
});
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('@/lib/repositories/seasonRecap.repo', () => ({
  getMySeasonRecap: async () => ({ enabled: true, recap: fixture.recap }),
  ackSeasonRecap: async (...args: unknown[]) => {
    fixture.ack(...args);
    if (fixture.ackReply) return fixture.ackReply();
    if (fixture.recap) fixture.recap = { ...fixture.recap, shouldShow: false };
    return { acknowledged: true };
  },
}));
vi.mock('../SeasonRecapPresenter', () => ({
  default: ({ onDone, replay }: { onDone: () => void; replay: boolean }) => (
    <div role="dialog" data-replay={String(replay)}><button type="button" onClick={onDone}>done</button></div>
  ),
}));

import { MAX_ACK_SENDS, SeasonRecapHost, resetRecapAcks } from '../SeasonRecapHost';
import { RecapPlayCard } from '../RecapPlayCard';
import { useRecapState } from '@/lib/queries/seasonRecap.queries';
import { useAuthStore } from '@/stores/auth.store';

const signIn = () => act(() => { useAuthStore.setState({ status: 'authenticated', user: { id: 'member', nickname: 'Nick' } } as never); });
const signOut = () => act(() => { useAuthStore.setState({ status: 'anonymous', user: null } as never); });

/** As AppShellFrame mounts it: the host only while signed in. */
function Shell() {
  const signedIn = useAuthStore((s) => s.status === 'authenticated');
  return <><RecapPlayCard />{signedIn && <SeasonRecapHost />}</>;
}

const recap = (over: Record<string, unknown> = {}) => ({
  season: 2, shouldShow: true, open: true, opensAt: null, closesAt: new Date(Date.now() + 30 * 86_400_000).toISOString(), seasonFrom: '2026-07-20',
  seasonDays: 143, playersRounded: 21000, days: 40, plays: 300, tier: null, rp: null,
  story: { days: Array.from({ length: 24 }, (_, i) => i + 1), plays: 300, games: 4, top: [], streak: { len: 0, from: 0, to: 0 }, bigDay: { day: 1, plays: 3 }, topDaysPct: 50, topPlaysPct: 50, qm: null, hours: null, favHour: null, favDow: null, rival: null },
  awards: [
    { award: 's2_season', group: 'everyone', scope: 'S2', params: {} },
    { award: 's2_frame', group: 'everyone', scope: 'S2', params: {} },
  ],
  tots: null, boardTrophies: [] as Array<{ id: string; eventSlug: string; place: number }>,
  ...over,
});

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Shell />
    </QueryClientProvider>,
  );
}

const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0)); });

describe('Season recap on the Play card', () => {
  beforeEach(() => {
    resetRecapAcks();
    fixture.ackReply = null;
    fixture.recap = recap();
    useAuthStore.setState({ status: 'authenticated', user: { id: 'member', nickname: 'Nick' } } as never);
    window.localStorage.clear();
    window.sessionStorage.clear();
    useRecapState.setState({ dismissed: {}, replay: null, shownTrophies: [] });
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('never opens the recap by itself; the card is there instead', async () => {
    mount();
    expect(await screen.findByText('Your Season 2, wrapped')).toBeTruthy();
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('plays the recap on tap, acknowledges it at the end and the card goes away', async () => {
    mount();
    fireEvent.click(await screen.findByText('Watch & claim'));
    await settle();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('data-replay')).toBe('false');
    fireEvent.click(screen.getByText('done'));
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
    expect(fixture.ack).toHaveBeenCalledWith(2, 'member', []);
  });

  it('players without a story get the rewards card', async () => {
    fixture.recap = recap({ story: null });
    mount();
    expect(await screen.findByText('Season 2 is over')).toBeTruthy();
    fireEvent.click(screen.getByText('Claim rewards'));
    await settle();
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('✕ counts as seen: one acknowledgement (with the board trophies), no recap, the card gone for good', async () => {
    fixture.recap = recap({ boardTrophies: [{ id: '00000000-0000-4000-8000-000000000001', eventSlug: 'x', place: 1 }] });
    const first = mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
    await settle();
    expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fixture.ack).toHaveBeenCalledTimes(1);
    expect(fixture.ack).toHaveBeenCalledWith(2, 'member', ['00000000-0000-4000-8000-000000000001']);
    first.unmount();
    fixture.recap = recap({ shouldShow: false });
    mount();
    await settle();
    expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
  });

  it('a failing acknowledgement is retried a bounded number of times, not forever', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      fixture.ackReply = () => Promise.reject(new Error('server down'));
      mount();
      fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
      for (let i = 0; i < 40; i++) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
      const sent = fixture.ack.mock.calls.length;
      // More than one send's own retries (1 + 3): the host did resend after a fresh answer, and then stopped.
      expect(sent).toBeGreaterThan(4);
      expect(sent).toBeLessThanOrEqual(MAX_ACK_SENDS * 4);
      for (let i = 0; i < 20; i++) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
      expect(fixture.ack.mock.calls.length).toBe(sent);
      expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('an acknowledgement still in flight is not sent again when the shell remounts', async () => {
    let release: (v: { acknowledged: boolean }) => void = () => {};
    fixture.ackReply = () => new Promise((resolve) => { release = resolve; });
    const first = mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Hide' }));
    await settle();
    expect(fixture.ack).toHaveBeenCalledTimes(1);
    first.unmount();
    mount();
    await settle();
    expect(fixture.ack).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
    fixture.recap = { ...fixture.recap!, shouldShow: false };
    await act(async () => { release({ acknowledged: true }); });
  });

  it('a playback asked for before a sign-out does not open by itself after signing back in', async () => {
    mount();
    fireEvent.click(await screen.findByText('Watch & claim'));
    await settle();
    expect(await screen.findByRole('dialog')).toBeTruthy();
    signOut();
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    signIn();
    await settle();
    expect(await screen.findByText('Your Season 2, wrapped')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('profile "Watch again" after the recap was seen replays it without another acknowledgement', async () => {
    fixture.recap = recap({ shouldShow: false });
    mount();
    await settle();
    act(() => { useRecapState.getState().play('member:2'); });
    await settle();
    expect((await screen.findByRole('dialog')).getAttribute('data-replay')).toBe('true');
    fireEvent.click(screen.getByText('done'));
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fixture.ack).not.toHaveBeenCalled();
  });

  it('shows nothing once seen, and nothing to guests', async () => {
    fixture.recap = recap({ shouldShow: false });
    const seen = mount();
    await settle();
    expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
    seen.unmount();
    signOut();
    fixture.recap = recap();
    mount();
    await settle();
    expect(screen.queryByText('Your Season 2, wrapped')).toBeNull();
  });
});
