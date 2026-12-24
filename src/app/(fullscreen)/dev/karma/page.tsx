'use client';

/** Dev preview: the karma parts as a match shows them (?view=leave|auction|off|vote|waiting|cards|versus|blocked, ?score=84, ?locale from the app). */

import { Suspense } from 'react';
import { notFound, useSearchParams } from 'next/navigation';
import { QuitMatchModal } from '@/components/match/QuitMatchModal';
import { AUCTION_QUIT_MODAL_THEME } from '@/features/auction/constants/auction.constants';
import { KarmaCardView } from '@/features/karma/KarmaCard';
import { KarmaBadge, KarmaVoteNotice } from '@/features/karma/KarmaParts';
import { KarmaVersus } from '@/features/karma/KarmaVersus';
import type { MatchKarma } from '@/features/karma/useMatchKarma';
import { useLocale } from '@/contexts/LocaleContext';
import type { KarmaBand } from '@/lib/realtime/socket.types';

const bandOf = (score: number): KarmaBand => (score >= 80 ? 'good' : score >= 60 ? 'yellow' : score >= 40 ? 'red' : 'suspended');
const WAIT: Record<KarmaBand, number> = { good: 0, yellow: 5, red: 30, suspended: 1440 };
const NOOP = () => undefined;

export default function KarmaPreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Suspense><KarmaPreview /></Suspense>;
}

function KarmaPreview() {
  const params = useSearchParams();
  const { t } = useLocale();
  const view = params.get('view') ?? 'leave';
  const score = Number(params.get('score') ?? 84);
  const after = Math.max(0, score - 10);
  const off = view === 'off';
  const voting = view === 'vote' || view === 'waiting';
  const karma: MatchKarma = {
    state: {
      source: 'room', matchId: 'preview', off, canStartVote: !off && !voting,
      me: { score, band: bandOf(score), blockedUntil: null },
      leave: off ? null : { score: after, band: bandOf(after), waitMinutes: WAIT[bandOf(after)] },
      rivals: [{ userId: 'rival', band: 'yellow' }],
      vote: voting ? { id: 1, state: 'open', yes: 1, seats: 2, mine: view === 'waiting' ? true : null, startedByMe: view === 'waiting', endsInMs: 20_000 } : null,
    },
    voteEndsAt: 0, refresh: NOOP, startVote: NOOP, vote: NOOP,
  };
  return (
    <main className="min-h-dvh bg-surface-page p-4 text-white">
      {(view === 'leave' || view === 'off') && <QuitMatchModal open onOpenChange={NOOP} onConfirm={NOOP} onSecondaryConfirm={NOOP} karma={karma} />}
      {view === 'auction' && <QuitMatchModal open onOpenChange={NOOP} onConfirm={NOOP} onSecondaryConfirm={NOOP} karma={karma} karmaLoss={t('karma.leaveAuction')} theme={AUCTION_QUIT_MODAL_THEME} />}
      {voting && <KarmaVoteNotice karma={karma} />}
      {view === 'versus' && <KarmaVersus karma={karma} you="NIKA_10" rival="KONSTANTINOS_PAPADOPOULOS" />}
      {view === 'cards' && (
        <div className="mx-auto grid max-w-md gap-3">
          {[100, 92, 74, 52].map((n) => <KarmaCardView key={n} karma={{ score: n, band: bandOf(n), blockedUntil: null }} />)}
          <KarmaCardView karma={{ score: 34, band: 'suspended', blockedUntil: params.get('until') ?? '2100-01-01T00:00:00Z' }} />
          {(['good', 'yellow', 'red', 'suspended'] as const).map((band) => <KarmaBadge key={band} band={band} label />)}
        </div>
      )}
    </main>
  );
}
