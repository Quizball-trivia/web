import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AvatarPicker } from '../components/AvatarPicker';
import { RankFrameCard } from '../components/RankFrameCard';
import { decodeAvatarCustomization } from '@/lib/avatars';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'en', setLocale: vi.fn(), t: (key: string, params?: Record<string, string>) => (params ? `${key}(${Object.values(params).join(',')})` : key) }),
}));
vi.mock('@/hooks/useMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/components/AvatarDisplay', () => ({ AvatarDisplay: () => null }));
// eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
vi.mock('next/image', () => ({ default: ({ src, alt }: { src: unknown; alt?: string }) => <img src={typeof src === 'string' ? src : ''} alt={alt ?? ''} /> }));
const inventory = vi.hoisted(() => ({ items: [] as Array<{ slug: string }>, loading: false }));
vi.mock('@/lib/queries/store.queries', () => ({
  useStoreProducts: () => ({ data: undefined }),
  useStoreInventory: () => ({ data: inventory.loading ? undefined : { items: inventory.items } }),
}));

function openFrames(ownedPartIds: string[], onSelect = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AvatarPicker open onOpenChange={vi.fn()} onSelect={onSelect} currentCustomization={{ skin: 'skin_male_white' }}
        localPreview={{ ownedPartIds, onPurchase: vi.fn() }} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'wlRewards.framesTab' }));
  return onSelect;
}

describe('AvatarPicker: Frames tab', () => {
  it('previews a won frame on the card, equips it from there, and saves it with the look', () => {
    const onSelect = openFrames(['frame_wl_champion']);
    fireEvent.click(screen.getByRole('button', { name: 'wlRewards.frameName1' }));
    expect(document.querySelector('[data-avatar-frame-preview]')?.getAttribute('data-avatar-frame-preview')).toBe('frame_wl_champion');
    expect(screen.getByText('wlRewards.frameTitle1')).toBeTruthy();

    const equip = screen.getByRole('button', { name: 'store.equip' });
    equip.focus();
    fireEvent.click(equip);
    // Same button, now "Equipped": keyboard focus stays put.
    expect(equip).toHaveTextContent('wlRewards.equipped');
    expect(document.activeElement).toBe(equip);
    expect(screen.getByRole('button', { name: 'wlRewards.frameName1 · wlRewards.equipped' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'profile.avatarPicker.none' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(decodeAvatarCustomization(onSelect.mock.calls[0][0])).toMatchObject({ frame: 'frame_wl_champion' });
  });

  it('previews a locked frame with how to win it and no Equip, leaving the look unchanged', () => {
    openFrames(['frame_wl_champion']);
    const runnerUp = screen.getByRole('button', { name: 'wlRewards.frameName2 — wlRewards.frameUnlock2' });
    expect(runnerUp).toBeEnabled();
    fireEvent.click(runnerUp);

    expect(runnerUp).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-avatar-frame-preview]')?.getAttribute('data-avatar-frame-preview')).toBe('frame_wl_runnerup');
    expect(screen.getByText('wlRewards.frameTitle2')).toBeTruthy();
    expect(document.querySelector('[data-avatar-frame-locked]')?.textContent).toBe('profile.avatarPicker.frameLocked(profile.avatarPicker.frameHow2)');
    expect(screen.queryByRole('button', { name: 'store.equip' })).toBeNull();
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
  });

  it('shows all three in their art, locked, to a player who has won none', () => {
    openFrames([]);
    for (const n of [1, 2, 3]) {
      expect(screen.getByRole('button', { name: `wlRewards.frameName${n} — wlRewards.frameUnlock${n}` })).toBeEnabled();
    }
    expect(document.querySelectorAll('[data-avatar-frame][data-locked]')).toHaveLength(3);
    // Each tile draws the frame's own art (place medallion), not a blank silhouette.
    for (const [id, place] of [['frame_wl_champion', '1'], ['frame_wl_runnerup', '2'], ['frame_wl_podium', '3']]) {
      expect(document.querySelector(`[data-avatar-frame="${id}"] svg text`)?.textContent).toBe(place);
    }
  });

  it('claims nothing locked while the inventory is still loading', () => {
    inventory.loading = true;
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AvatarPicker open onOpenChange={vi.fn()} onSelect={vi.fn()} currentCustomization={{ skin: 'skin_male_white' }} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'wlRewards.framesTab' }));
    expect(document.querySelectorAll('[data-avatar-frame][data-locked]')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'wlRewards.frameName1' }));
    expect(document.querySelector('[data-avatar-frame-locked]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'store.equip' })).toBeNull();
    inventory.loading = false;
  });
});

describe('AvatarPicker: frame ownership from the real inventory', () => {
  it('unlocks the frame whose product the inventory holds, and only that one', () => {
    inventory.items = [{ slug: 'avatar_frame_wl_runnerup' }];
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AvatarPicker open onOpenChange={vi.fn()} onSelect={vi.fn()} currentCustomization={{ skin: 'skin_male_white' }} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'wlRewards.framesTab' }));
    expect(document.querySelector('[data-avatar-frame="frame_wl_runnerup"]')).not.toHaveAttribute('data-locked');
    expect(document.querySelector('[data-avatar-frame="frame_wl_champion"]')).toHaveAttribute('data-locked');
    fireEvent.click(screen.getByRole('button', { name: 'wlRewards.frameName2' }));
    expect(screen.getByRole('button', { name: 'store.equip' })).toBeTruthy();
    inventory.items = [];
  });
});

describe('RankFrameCard with a Weekend League frame', () => {
  const card = (rewardFrame: boolean) => render(
    <RankFrameCard tier="Captain" tierLabel="Captain" rpLabel="2140RP" rewardFrame={rewardFrame}
      customization={{ skin: 'skin_male_white', frame: 'frame_wl_champion' }} />,
  );

  it('draws the equipped frame and its title on the player’s own card, keeping the rank text', () => {
    const { container } = card(true);
    expect(screen.getByText('wlRewards.frameTitle1')).toBeTruthy();
    expect(screen.getByText('Captain')).toBeTruthy();
    expect(container.querySelector('img[src*="/assets/ranks/"]')).toBeNull();
  });

  it('keeps the rank art on cards that are not the current one (next tier, achieved)', () => {
    const { container } = card(false);
    expect(screen.queryByText('wlRewards.frameTitle1')).toBeNull();
    expect(container.querySelector('img[src*="/assets/ranks/"]')).not.toBeNull();
  });
});
