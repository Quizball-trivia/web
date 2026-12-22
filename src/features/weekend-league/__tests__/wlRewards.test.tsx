import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { translate, type Locale, type MessageKey } from '@/lib/i18n/messages';
import { WlRewardCeremony } from '../rewards/WlRewardCeremony';
import type { WlRewardBand, WlRewardReceipt } from '../rewards/wlRewards';

const settings = vi.hoisted(() => ({ locale: 'en' as Locale }));
vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: settings.locale,
    t: (key: MessageKey, params?: Record<string, string | number>) => translate(settings.locale, key, params),
  }),
}));
vi.mock('@/lib/sounds/useGameSounds', async (importOriginal) => ({ ...(await importOriginal<object>()), useGameSounds: () => ({ playSfx: vi.fn() }) }));

const JERSEY = { slug: 'avatar_jersey_wl_retro_home', avatarPartId: 'jersey_wl_retro_home', slot: 'jersey' as const };
const FRAME = { slug: 'avatar_frame_wl_champion', avatarPartId: 'frame_wl_champion', slot: 'frame' as const };

function receipt(band: WlRewardBand, coins: number, overrides: Partial<WlRewardReceipt> = {}): WlRewardReceipt {
  const podium = band === 'winner' || band === 'second' || band === 'third';
  return {
    id: `r-${band}`, tournamentId: 't1', weekKey: '2026-10-03', band,
    finalRank: band === 'top10' ? 7 : null, coins, items: podium ? [JERSEY] : [],
    grantedAt: '2026-10-04T12:00:00Z', seen: false, ...overrides,
  };
}

function renderCeremony(r: WlRewardReceipt, extra: Partial<React.ComponentProps<typeof WlRewardCeremony>> = {}) {
  const onClose = vi.fn();
  const onEquip = vi.fn().mockResolvedValue(undefined);
  render(
    <WlRewardCeremony receipt={r} open customization={{}} forceReducedMotion onClose={onClose} onEquip={onEquip} {...extra} />,
  );
  return { onClose, onEquip };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

afterEach(() => { cleanup(); settings.locale = 'en'; });

const WAIT = { timeout: 4000 };

describe('Weekend League reward ceremony', () => {
  it('walks a podium pack from pack to jersey to coins to summary, then equips', async () => {
    const { onClose, onEquip } = renderCeremony(receipt('winner', 40000));
    expect(screen.getByText('Champion pack')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Open pack' }).at(-1)!);
    expect(await screen.findByText('Retro Playmaker Home', undefined, WAIT)).toBeTruthy();
    expect(screen.getByText('Exclusive jersey')).toBeTruthy();
    click('Next');
    expect(await screen.findByText('+40,000', undefined, WAIT)).toBeTruthy();
    click('Next');
    expect(await screen.findByText('Your rewards', undefined, WAIT)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => { click('Equip now'); });
    expect(onEquip).toHaveBeenCalledWith([JERSEY]);
    expect(screen.getByText('Equipped')).toBeTruthy();
    click('Done');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a v2 pack reveals the jersey, then the frame, and equips both in one save', async () => {
    const { onEquip } = renderCeremony(receipt('winner', 40000, { items: [JERSEY, FRAME] }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Open pack' }).at(-1)!);
    expect(await screen.findByText('Retro Playmaker Home', undefined, WAIT)).toBeTruthy();
    click('Next');
    expect(await screen.findByText('Champion frame', undefined, WAIT)).toBeTruthy();
    expect(screen.getByText('Exclusive frame')).toBeTruthy();
    // The frame is shown on the player wearing the pack's jersey, titled.
    expect(screen.getByText('Weekend Champion')).toBeTruthy();
    click('Next');
    expect(await screen.findByText('+40,000', undefined, WAIT)).toBeTruthy();
    click('Next');
    await screen.findByText('Your rewards', undefined, WAIT);
    await act(async () => { click('Equip now'); });
    expect(onEquip).toHaveBeenCalledWith([JERSEY, FRAME]);
  });

  it('still offers Equip when only the jersey is on, and shows Equipped once both are', async () => {
    renderCeremony(receipt('winner', 40000, { items: [JERSEY, FRAME] }), { customization: { jersey: 'jersey_wl_retro_home' } });
    click('Skip');
    expect(await screen.findByRole('button', { name: 'Equip now' }, WAIT)).toBeTruthy();
    cleanup();
    renderCeremony(receipt('winner', 40000, { items: [JERSEY, FRAME] }), {
      customization: { jersey: 'jersey_wl_retro_home', frame: 'frame_wl_champion' },
    });
    click('Skip');
    expect(await screen.findByText('Equipped', undefined, WAIT)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Equip now' })).toBeNull();
  });
});
