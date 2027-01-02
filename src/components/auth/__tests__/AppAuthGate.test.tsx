import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/lib/types';

const state = vi.hoisted(() => ({ pathname: '/auction', status: 'anonymous', user: null as User | null, bootstrap: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname, useRouter: () => ({ replace: state.replace }) }));
vi.mock('@/stores/auth.store', () => ({ useAuthStore: (selector: (value: typeof state) => unknown) => selector(state) }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key }) }));
const stopLoadedBgm = vi.hoisted(() => vi.fn());
vi.mock('@/lib/sounds/audioControl', () => ({ stopLoadedBgm }));
const flags = vi.hoisted(() => ({ season3: false }));
vi.mock('@/lib/config', () => ({ GUEST_LOBBIES_ENABLED: true, get SEASON_3_ENABLED() { return flags.season3; } }));
vi.mock('@/lib/realtime/realtime-principal', () => ({ useRealtimePrincipal: () => ({ kind: 'guest' }) }));
vi.mock('@/features/auth/GuestAuthDialog', () => ({ GuestAuthDialog: () => {
  const open = useAuthPromptStore(value => value.isOpen);
  return <div data-testid="auth-dialog-host">{open ? <div role="dialog">Sign in</div> : null}</div>;
} }));
vi.mock('@/features/auth/AccountBannedScreen', () => ({ AccountBannedScreen: () => <div>Banned</div> }));
vi.mock('@/components/shared/LoadingScreen', () => ({ LoadingScreen: () => <div>Loading</div> }));

import AppAuthGate from '../AppAuthGate';
import { HubMemberRedirect } from '@/features/marketing/HubMemberRedirect';
import { GuestResultsCta } from '@/features/friend/components/GuestResultsCta';
import { useAuthPromptStore } from '@/stores/authPrompt.store';
import { peekPostAuthRedirect, rememberPostAuthRedirect } from '@/lib/auth/postAuthRedirect';
import { STORAGE_KEYS } from '@/utils/storage';

const FRIENDS = { path: '/social', intent: 'social' } as const;

describe('guest sign-in navigation through the shared app gate', () => {
  beforeEach(() => {
    state.pathname = '/auction'; state.status = 'anonymous'; state.user = null; flags.season3 = false;
    vi.clearAllMocks(); localStorage.removeItem(STORAGE_KEYS.POST_AUTH_REDIRECT);
    useAuthPromptStore.setState({ isOpen: false, earlyTap: null, loggingOut: false });
  });
  it.each(['/auction'])('opens the results sign-in dialog on fullscreen %s', async pathname => {
    state.pathname = pathname;
    render(<AppAuthGate><GuestResultsCta /></AppAuthGate>);
    expect(screen.queryByTestId('auth-dialog-host')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('guest-results-cta'));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });
  it('returns a signed-in guest to the saved room after the guest UI unmounts', () => {
    rememberPostAuthRedirect('/friend/room/ABC123');
    const view = render(<AppAuthGate><GuestResultsCta /></AppAuthGate>);
    fireEvent.click(screen.getByTestId('guest-results-cta'));
    state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    view.rerender(<AppAuthGate><GuestResultsCta /></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/friend/room/ABC123');
    expect(peekPostAuthRedirect()).toBeNull();
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });
  it('keeps the saved room through onboarding rather than replacing it with the hub', () => {
    state.pathname = '/play'; rememberPostAuthRedirect('/friend/room/ABC123');
    state.status = 'authenticated'; state.user = { onboarding_complete: false } as User;
    const view = render(<AppAuthGate><div>Hub</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/onboarding');
    expect(peekPostAuthRedirect()).toBe('/friend/room/ABC123');
    act(() => { state.pathname = '/onboarding'; state.user = { onboarding_complete: true } as User; });
    view.rerender(<AppAuthGate><div>Onboarding</div></AppAuthGate>);
    expect(state.replace).toHaveBeenLastCalledWith('/friend/room/ABC123');
  });
  it("a new member sent to onboarding from a friend's link comes back to that day of that country", () => {
    window.history.replaceState(null, '', '/daily-grid?dia=2027-01-08&c=tr');
    state.pathname = '/daily-grid'; state.status = 'authenticated'; state.user = { onboarding_complete: false } as User;
    const view = render(<AppAuthGate><div>Grid</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/onboarding');
    act(() => { window.history.replaceState(null, '', '/onboarding'); state.pathname = '/onboarding'; state.user = { onboarding_complete: true } as User; });
    view.rerender(<AppAuthGate><div>Onboarding</div></AppAuthGate>);
    expect(state.replace).toHaveBeenLastCalledWith('/daily-grid?dia=2027-01-08&c=tr');
    window.history.replaceState(null, '', '/');
  });
  it('stops already-loaded music synchronously before redirecting a signed-out player from a private route', () => {
    state.pathname = '/profile';
    render(<AppAuthGate><div>Profile</div></AppAuthGate>);
    expect(stopLoadedBgm).toHaveBeenCalledWith(0);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(stopLoadedBgm.mock.invocationCallOrder[0]).toBeLessThan(state.replace.mock.invocationCallOrder[0]);
  });
  it('asks to sign in when a menu tap was let through on a sign-in that is over', () => {
    state.pathname = '/social'; state.status = 'loading';
    useAuthPromptStore.getState().setEarlyTap(FRIENDS);
    const view = render(<AppAuthGate><div>Friends</div></AppAuthGate>);
    expect(state.replace).not.toHaveBeenCalled();
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
    state.status = 'anonymous';
    view.rerender(<AppAuthGate><div>Friends</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(useAuthPromptStore.getState()).toMatchObject({ isOpen: true, intent: 'social', earlyTap: null });
  });
  it('shows a member the tab they tapped once the account is read, and forgets the question', async () => {
    state.pathname = '/social'; state.status = 'loading';
    useAuthPromptStore.getState().setEarlyTap(FRIENDS);
    const view = render(<AppAuthGate><div>Friends</div></AppAuthGate>);
    state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    view.rerender(<AppAuthGate><div>Friends</div></AppAuthGate>);
    expect(await screen.findByText('Friends')).toBeInTheDocument();
    expect(state.replace).not.toHaveBeenCalled();
    expect(useAuthPromptStore.getState()).toMatchObject({ isOpen: false, earlyTap: null });
  });
  it('home page: a tapped tab survives the account loading before the tab opens', () => {
    state.pathname = '/ka'; state.status = 'loading';
    const page = <AppAuthGate><HubMemberRedirect /></AppAuthGate>;
    const view = render(page);
    useAuthPromptStore.getState().setEarlyTap(FRIENDS);
    state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    view.rerender(<AppAuthGate><HubMemberRedirect /></AppAuthGate>);
    expect(state.replace.mock.calls).toEqual([['/social']]);
    state.pathname = '/social';
    view.rerender(<AppAuthGate><div>Friends</div></AppAuthGate>);
    expect(useAuthPromptStore.getState().earlyTap).toBeNull();
  });
  it('home page: an early tap on Events survives too, and asks nothing of a visitor there', () => {
    state.pathname = '/ka'; state.status = 'loading';
    const view = render(<AppAuthGate><HubMemberRedirect /></AppAuthGate>);
    useAuthPromptStore.getState().setEarlyTap({ path: '/events', intent: 'signin' });
    state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    view.rerender(<AppAuthGate><HubMemberRedirect /></AppAuthGate>);
    expect(state.replace.mock.calls).toEqual([['/events']]);
    state.pathname = '/events'; state.status = 'anonymous'; state.user = null;
    view.rerender(<AppAuthGate><div>Events</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledTimes(1);
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });
  it('home page: a member who tapped nothing goes to Play as before', () => {
    state.pathname = '/ka'; state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    render(<AppAuthGate><HubMemberRedirect /></AppAuthGate>);
    expect(state.replace.mock.calls).toEqual([['/play']]);
  });
  it('asks when the sign-in turned out to be over before the tab opened', () => {
    state.pathname = '/ka'; state.status = 'loading';
    const view = render(<AppAuthGate><div>Hub</div></AppAuthGate>);
    useAuthPromptStore.getState().setEarlyTap(FRIENDS);
    state.status = 'anonymous';
    view.rerender(<AppAuthGate><div>Hub</div></AppAuthGate>);
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
    state.pathname = '/social';
    view.rerender(<AppAuthGate><div>Friends</div></AppAuthGate>);
    expect(useAuthPromptStore.getState()).toMatchObject({ isOpen: true, intent: 'social', earlyTap: null });
  });
  it('home page: a tapped Store is where a new member lands after onboarding', () => {
    flags.season3 = true;
    state.pathname = '/ka'; state.status = 'loading';
    const view = render(<AppAuthGate><HubMemberRedirect /></AppAuthGate>);
    useAuthPromptStore.getState().setEarlyTap({ path: '/store', intent: 'signin' });
    state.status = 'authenticated'; state.user = { onboarding_complete: false } as User;
    view.rerender(<AppAuthGate><HubMemberRedirect /></AppAuthGate>);
    expect(state.replace).toHaveBeenLastCalledWith('/onboarding');
    state.pathname = '/onboarding'; state.user = { onboarding_complete: true } as User;
    view.rerender(<AppAuthGate><div>Onboarding</div></AppAuthGate>);
    expect(state.replace).toHaveBeenLastCalledWith('/store');
  });
  it('forgets the tap of a banned account', () => {
    state.pathname = '/social'; state.status = 'loading';
    useAuthPromptStore.getState().setEarlyTap(FRIENDS);
    const view = render(<AppAuthGate><div>Friends</div></AppAuthGate>);
    state.status = 'banned';
    view.rerender(<AppAuthGate><div>Friends</div></AppAuthGate>);
    state.status = 'anonymous';
    view.rerender(<AppAuthGate><div>Friends</div></AppAuthGate>);
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });
  it('forgets a tap the visitor went back from', () => {
    state.pathname = '/social'; state.status = 'loading';
    useAuthPromptStore.getState().setEarlyTap(FRIENDS);
    const view = render(<AppAuthGate><div>Friends</div></AppAuthGate>);
    state.pathname = '/play';
    view.rerender(<AppAuthGate><div>Play</div></AppAuthGate>);
    state.status = 'anonymous'; state.pathname = '/profile';
    view.rerender(<AppAuthGate><div>Profile</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });
  it('Season 3: a guest opening /store gets the sign-in prompt, and lands back on /store after signing in', async () => {
    flags.season3 = true;
    state.pathname = '/store';
    const view = render(<AppAuthGate><div>Store</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(useAuthPromptStore.getState().isOpen).toBe(true);
    expect(peekPostAuthRedirect()).toBe('/store');
    // On Play (where the redirect lands) the prompt is up.
    state.pathname = '/play';
    view.rerender(<AppAuthGate><div>Play</div></AppAuthGate>);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    view.rerender(<AppAuthGate><div>Store</div></AppAuthGate>);
    expect(state.replace).toHaveBeenLastCalledWith('/store');
  });
  it('Season 3: logging out on /store goes to Play without asking to sign in again', () => {
    flags.season3 = true;
    state.pathname = '/store'; state.status = 'authenticated'; state.user = { onboarding_complete: true } as User;
    const view = render(<AppAuthGate><div>Store</div></AppAuthGate>);
    useAuthPromptStore.getState().setLoggingOut(true);
    state.status = 'anonymous'; state.user = null;
    view.rerender(<AppAuthGate><div>Store</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
    expect(peekPostAuthRedirect()).toBeNull();
    // Over once they are on Play: opening the store after that asks as usual.
    state.pathname = '/play';
    view.rerender(<AppAuthGate><div>Play</div></AppAuthGate>);
    state.pathname = '/store';
    view.rerender(<AppAuthGate><div>Store</div></AppAuthGate>);
    expect(useAuthPromptStore.getState().isOpen).toBe(true);
  });
  it('flag off: a guest opening /store is sent to Play as before (no prompt, nothing remembered)', () => {
    state.pathname = '/store';
    render(<AppAuthGate><div>Store</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
    expect(peekPostAuthRedirect()).toBeNull();
  });
  it.each(['/profile', '/settings', '/social'])('Season 3 keeps other private routes as they were (%s: to Play, no prompt)', (pathname) => {
    flags.season3 = true;
    state.pathname = pathname;
    render(<AppAuthGate><div>Page</div></AppAuthGate>);
    expect(state.replace).toHaveBeenCalledWith('/play');
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });
  it.each(['/auction', '/ranked2', '/play'])('Season 3 leaves guest routes alone (%s)', (pathname) => {
    flags.season3 = true;
    state.pathname = pathname;
    render(<AppAuthGate><div>Page</div></AppAuthGate>);
    expect(state.replace).not.toHaveBeenCalled();
    expect(useAuthPromptStore.getState().isOpen).toBe(false);
  });
});
