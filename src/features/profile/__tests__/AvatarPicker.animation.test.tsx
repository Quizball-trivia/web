import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AvatarPicker } from '../components/AvatarPicker';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', setLocale: vi.fn(), t: (key: string) => key }) }));
vi.mock('@/hooks/useMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/components/AvatarDisplay', () => ({ AvatarDisplay: () => null }));
// eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
vi.mock('next/image', () => ({ default: ({ src, alt }: { src: unknown; alt?: string }) => <img src={typeof src === 'string' ? src : ''} alt={alt ?? ''} /> }));
vi.mock('@/lib/config', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/config')>()), SEASON_3_ENABLED: true }));
vi.mock('@/lib/queries/store.queries', () => ({
  useStoreProducts: () => ({ data: { items: state.sold.map((slug) => ({ slug })) } }),
  useStoreWallet: () => ({ data: undefined }),
  useStoreInventory: () => ({ data: { items: state.owned.map((slug) => ({ slug })) } }),
}));
vi.mock('@/features/card-animations/CardFigure', () => ({
  CardFigure: ({ animation }: { animation: string | null }) => <div data-figure={animation ?? 'still'} />,
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const state = vi.hoisted(() => ({
  locker: { enabled: true, owned: ['keepy-ups', 'flex'], equipped: 'keepy-ups', on: true } as { enabled: boolean; owned: string[]; equipped: string; on: boolean },
  set: vi.fn(),
  sold: [] as string[],
  owned: [] as string[],
}));
vi.mock('@/features/card-animations/api', () => ({
  useCardAnimationLocker: () => ({ locker: state.locker, failed: false, signedIn: true }),
  useSetCardAnimation: () => ({ set: state.set, busy: false }),
  useCardAnimationCatalogue: () => ({ items: { groove: { slug: 'card_anim_groove', price: 3000 } }, bundle: null, ready: true }),
}));

function openPicker(initialTab?: 'animation') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AvatarPicker open onOpenChange={vi.fn()} onSelect={vi.fn()} currentCustomization={{ skin: 'skin_male_white' }} initialTab={initialTab}
        card={{ tier: 'Captain', tierLabel: 'Captain', rpLabel: '2140RP' }} />
    </QueryClientProvider>,
  );
}

describe('AvatarPicker: Animation tab', () => {
  beforeEach(() => {
    state.locker = { enabled: true, owned: ['keepy-ups', 'flex'], equipped: 'keepy-ups', on: true };
    state.set.mockReset();
    state.set.mockImplementation(async (body: { animation?: string; on?: boolean }) => ({ ...state.locker, ...(body.animation ? { equipped: body.animation } : {}), ...(body.on !== undefined ? { on: body.on } : {}) }));
  });

  it('opens on the Animation tab when asked (own card tap) and lists only owned moves, the in-use one ticked', () => {
    openPicker('animation');
    expect(screen.getByRole('button', { name: 'profile.avatarPicker.tabAnimation' })).toHaveAttribute('aria-pressed', 'true');
    const picks = [...document.querySelectorAll('[data-card-anim-pick]')].map((el) => el.getAttribute('data-card-anim-pick'));
    expect(picks).toEqual(['idle-bounce', 'keepy-ups', 'flex']);
    expect(document.querySelector('[data-card-anim-pick="keepy-ups"]')).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-card-anim-pick="flex"]')).toHaveAttribute('aria-pressed', 'false');
    expect(document.querySelector('[data-avatar-animation-preview]')).toHaveAttribute('data-avatar-animation-preview', 'keepy-ups');
    expect(document.querySelector('[data-card-anim-store]')).toHaveAttribute('href', '/store#card-animations');
  });

  it('picking an owned move calls the setter with it switched on; the in-use one does nothing', async () => {
    openPicker('animation');
    fireEvent.click(document.querySelector('[data-card-anim-pick="keepy-ups"]')!);
    expect(state.set).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector('[data-card-anim-pick="flex"]')!);
    await waitFor(() => expect(state.set).toHaveBeenCalledWith({ animation: 'flex', on: true }));
  });

  it('has the Toxic Cards tab only while they are sold, or for who has one of them', () => {
    const tab = () => screen.queryByRole('button', { name: /store.rm.toxicCards/ });
    const looks: [string[], string[]][] = [[[], []], [['s3_toxic_cards'], []], [[], ['toxic_emotes_faces']]];
    const seen = looks.map(([sold, owned]) => {
      Object.assign(state, { sold, owned });
      openPicker();
      const there = tab() !== null;
      cleanup();
      return there;
    });
    Object.assign(state, { sold: [], owned: [] });
    expect(seen).toEqual([false, true, true]);
  });

  it('the switch turns the card animation off', async () => {
    openPicker('animation');
    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(state.set).toHaveBeenCalledWith({ on: false }));
  });

  it('is hidden while the server switch is off, and an Animation start falls back to the first tab', () => {
    state.locker = { ...state.locker, enabled: false };
    openPicker('animation');
    expect(screen.queryByRole('button', { name: 'profile.avatarPicker.tabAnimation' })).toBeNull();
    expect(screen.getByRole('button', { name: 'profile.avatarPicker.tabSkin' })).toHaveAttribute('aria-pressed', 'true');
  });
});
