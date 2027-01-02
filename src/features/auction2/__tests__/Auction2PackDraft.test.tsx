import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Auction2PackDraft as Draft, Auction2State } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({ locale: 'ka', t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key) }),
}));
vi.mock('@/lib/queries/auctionFriendly.queries', () => ({ useAuctionFriendlyOptions: () => ({ data: undefined }) }));
vi.mock('@/features/zone-match/zoneMatch3d.webgl', () => ({ useWebGL: () => false }));
vi.mock('../components/AuctionRoom', () => ({ AuctionRoom: () => null }));

import { Auction2PackDraft } from '../components/Auction2PackDraft';

const SLUGS = ['p1', 'p2', 'p3', 'p4', 'p5'];
const ORDER = ['b', 'a', 'c', 'd'];
const state = { matchId: 'm', seats: ['a', 'b', 'c', 'd'].map((seatId) => ({ seatId, displayName: `Manager ${seatId}` })) } as unknown as Auction2State;

/** The draft with this many packs blocked (p1 first), the next turn already running. */
function draftAt(blocked: number): Draft {
  const at = Date.now();
  return {
    packs: SLUGS.map((slug) => ({ slug, title: { en: `Pack ${slug}` } })), order: ORDER,
    bans: Array.from({ length: blocked }, (_, index) => ({ seatId: ORDER[index], slug: SLUGS[index] })),
    turnSeatId: ORDER[blocked] ?? null, turnStartsAt: new Date(at).toISOString(), turnEndsAt: new Date(at + 10_000).toISOString(),
  };
}
const view = (draft: Draft, props: { onBan?: (slug: string) => void; onDone?: () => void; refusedAt?: number | null } = {}) => (
  <Auction2PackDraft state={state} draft={draft} selfSeatId="a" serverOffsetMs={0} onBan={props.onBan ?? (() => {})} onDone={props.onDone ?? (() => {})} refusedAt={props.refusedAt} />
);
const pack = (slug: string) => document.querySelector<HTMLButtonElement>(`[data-pack="${slug}"]`)!;

// The packs are laid out once the screen is measured.
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('Auction2PackDraft', () => {
  it('only watches while another manager is choosing', () => {
    const onBan = vi.fn();
    render(view(draftAt(0), { onBan }));
    expect(screen.getByText('auction2.draftTheirTurn {"name":"Manager b"}')).toBeTruthy();
    expect(pack('p1').disabled).toBe(true);
    fireEvent.click(pack('p1'));
    expect(onBan).not.toHaveBeenCalled();
    expect(screen.queryByText('auction2.draftPick')).toBeNull();
  });

  it('blocks the pack he picked once he confirms, and only once', () => {
    const onBan = vi.fn();
    render(view(draftAt(1), { onBan }));
    expect(pack('p1').disabled).toBe(true);
    fireEvent.click(pack('p3'));
    expect(onBan).not.toHaveBeenCalled();
    const button = screen.getByText('auction2.draftBlock {"pack":"Pack p3"}');
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onBan).toHaveBeenCalledTimes(1);
    expect(onBan).toHaveBeenCalledWith('p3');
  });

  it('lets him send it again when the server refused it', () => {
    const onBan = vi.fn();
    const draft = draftAt(1);
    const { rerender } = render(view(draft, { onBan }));
    fireEvent.click(pack('p3'));
    fireEvent.click(pack('p3'));
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(view(draft, { onBan, refusedAt: Date.now() + 50 }));
    expect(screen.getByRole('alert').textContent).toBe('auction2.draftRefused');
    fireEvent.click(pack('p4'));
    fireEvent.click(pack('p4'));
    expect(onBan.mock.calls).toEqual([['p3'], ['p4']]);
  });

  it('opens the packs again when a block was never answered', () => {
    const onBan = vi.fn();
    render(view(draftAt(1), { onBan }));
    fireEvent.click(pack('p3'));
    fireEvent.click(pack('p3'));
    expect(pack('p4').disabled).toBe(true);
    act(() => { vi.advanceTimersByTime(3_000); });
    fireEvent.click(pack('p4'));
    fireEvent.click(pack('p4'));
    expect(onBan.mock.calls).toEqual([['p3'], ['p4']]);
  });

  it('sends what he picked at the last moment, and nothing when he picked nothing', () => {
    const onBan = vi.fn();
    const { unmount } = render(view(draftAt(1), { onBan }));
    act(() => { vi.advanceTimersByTime(9_900); });
    expect(onBan).not.toHaveBeenCalled();
    unmount();
    render(view(draftAt(1), { onBan }));
    fireEvent.click(pack('p5'));
    act(() => { vi.advanceTimersByTime(9_000); });
    expect(onBan).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(900); });
    expect(onBan.mock.calls).toEqual([['p5']]);
  });

  it('does not send a refused last-moment pick again and again', () => {
    const onBan = vi.fn();
    const draft = draftAt(1);
    const { rerender } = render(view(draft, { onBan }));
    fireEvent.click(pack('p5'));
    act(() => { vi.advanceTimersByTime(9_500); });
    expect(onBan).toHaveBeenCalledTimes(1);
    rerender(view(draft, { onBan, refusedAt: Date.now() }));
    act(() => { vi.advanceTimersByTime(200); });
    expect(onBan).toHaveBeenCalledTimes(1);
    expect(pack('p4').disabled).toBe(false);
  });

  it('holds up the pack left over, then moves on', () => {
    const onDone = vi.fn();
    render(view(draftAt(4), { onDone }));
    expect(screen.getByText('auction2.packLabel')).toBeTruthy();
    expect(document.querySelector('[data-won]')?.getAttribute('data-pack')).toBe('p5');
    expect(onDone).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('at a table of more than four lists only the managers drawn to block, and says so', () => {
    const six = { matchId: 'm', seats: ['a', 'b', 'c', 'd', 'e', 'f'].map((seatId) => ({ seatId, displayName: `Manager ${seatId}` })) } as unknown as Auction2State;
    render(<Auction2PackDraft state={six} draft={{ ...draftAt(0), order: ['f', 'b', 'c', 'd'], turnSeatId: 'f' }} selfSeatId="a" serverOffsetMs={0} onBan={() => {}} onDone={() => {}} />);
    expect([...document.querySelectorAll('[data-draft-seat]')].map((el) => el.getAttribute('data-draft-seat'))).toEqual(['b', 'c', 'd', 'f']);
    expect(screen.getByText('auction2.draftRuleDrawn')).toBeTruthy();
  });
});
