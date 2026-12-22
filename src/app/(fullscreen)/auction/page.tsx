'use client';

import { Suspense, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuctionFlowScreen } from '@/features/auction/AuctionFlowScreen';
import { StadiumBiddingPreview } from '@/features/auction/components/bidding/StadiumBiddingPreview';
import { usePlayer } from '@/contexts/PlayerContext';

const never = () => () => {};

function AuctionPageInner() {
  const { player: known } = usePlayer();
  // Who is playing can be known before this part of the page has taken over the server's markup, which names nobody:
  // the first render must match it.
  const player = useSyncExternalStore(never, () => known, () => null);
  const searchParams = useSearchParams();

  // Opt-in preview of the experimental 3-stadium layout on the live URL:
  // /auction?stadium=1 — renders the same mock prototype as /dev/auction-stadium
  // without touching the real live game (default /auction is unchanged).
  // Dev-only: in production the live route must never be swappable for a mock
  // via query string (the preview lives at /dev/auction-stadium).
  if (process.env.NODE_ENV !== 'production' && searchParams.get('stadium')) {
    return <StadiumBiddingPreview />;
  }

  return (
    <AuctionFlowScreen
      username={player?.username ?? ''}
      avatarSeed={player?.avatar ?? 'avatar-1'}
      avatarCustomization={player?.avatarCustomization ?? null}
      mode="live"
    />
  );
}

export default function AuctionPage() {
  return (
    <Suspense fallback={null}>
      <AuctionPageInner />
    </Suspense>
  );
}
