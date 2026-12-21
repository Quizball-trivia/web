'use client';

import { QuitMatchModal } from '@/components/match/QuitMatchModal';
import { useLocale } from '@/contexts/LocaleContext';
import { wordSharedCopy } from '@/features/wordgames/copy';
import { useAuthStore } from '@/stores/auth.store';

/** Leaving is final and loses the match, so the header's X asks first (as in the ranked quiz and Auction). */
export function ZoneMatchLeaveDialog({ open, onOpenChange, onLeave }: { open: boolean; onOpenChange: (open: boolean) => void; onLeave: () => void }) {
  const { locale } = useLocale();
  const club = useAuthStore((state) => state.user?.favorite_club ?? null);
  const copy = wordSharedCopy(locale);
  return (
    <QuitMatchModal
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={() => { onOpenChange(false); onLeave(); }}
      confirmLabel={copy.leaveYes}
      description={copy.leaveConfirm}
      playerClubId={club}
    />
  );
}
