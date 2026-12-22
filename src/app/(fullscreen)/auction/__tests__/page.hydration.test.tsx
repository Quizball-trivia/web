import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

const who = vi.hoisted(() => ({ username: '' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('@/contexts/PlayerContext', () => ({ usePlayer: () => ({ player: { username: who.username, avatar: 'a' } }) }));
vi.mock('@/features/auction/components/bidding/StadiumBiddingPreview', () => ({ StadiumBiddingPreview: () => null }));
vi.mock('@/features/auction/AuctionFlowScreen', () => ({ AuctionFlowScreen: ({ username }: { username: string }) => <p>{username || 'You'}</p> }));

import AuctionPage from '../page';

it('a guest known before the page takes over still gets the page the server drew, then their own name', async () => {
  const host = document.createElement('div');
  who.username = '';
  host.innerHTML = renderToString(<AuctionPage />);
  who.username = 'Guest';
  const onRecoverableError = vi.fn();
  await act(async () => { hydrateRoot(host, <AuctionPage />, { onRecoverableError }); });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(host.textContent).toBe('Guest');
});
