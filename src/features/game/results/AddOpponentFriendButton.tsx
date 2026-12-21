'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, UserPlus, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

import { useLocale } from '@/contexts/LocaleContext';
import { ApiError } from '@/lib/api/api';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useFriendRequests, useSocialFriends } from '@/lib/queries/social.queries';
import { acceptFriendRequest, createFriendRequest } from '@/lib/repositories/social.repo';
import { cn } from '@/lib/utils';

import { deriveOpponentFriendState, type OpponentFriendRelationship } from './friendRelationship';

type OptimisticStatus = Extract<OpponentFriendRelationship['status'], 'sent' | 'friends'>;

const BASE_CLASS =
  'inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3 font-poppins text-[11px] font-semibold uppercase text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-default sm:h-9 sm:px-3.5 sm:text-xs';

function isConflictError(error: unknown) {
  return error instanceof ApiError && error.status === 409;
}

export function AddOpponentFriendButton({
  opponentId,
  opponentUsername,
  compact = false,
}: {
  compact?: boolean;
  opponentId: string;
  opponentUsername: string;
}) {
  const normalizedOpponentId = opponentId.trim();
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const friendsQuery = useSocialFriends();
  const requestsQuery = useFriendRequests();
  // Keyed to the opponent it was set for and reconciled against the live
  // cache by derivation rather than by effects: a stale entry simply stops
  // applying (different opponent, or the cache caught up), so nothing needs
  // to clear it.
  const [optimistic, setOptimistic] = useState<{ opponentId: string; status: OptimisticStatus } | null>(null);
  const setOptimisticStatus = (status: OptimisticStatus | null) =>
    setOptimistic(status === null ? null : { opponentId: normalizedOpponentId, status });

  const derivedRelationship = useMemo(
    () => deriveOpponentFriendState(normalizedOpponentId, friendsQuery.data, requestsQuery.data),
    [friendsQuery.data, normalizedOpponentId, requestsQuery.data],
  );

  // Optimistic "friends" must hold until the cache agrees: right after an
  // accept the requests cache still says "received", and reverting there
  // would re-enable the accept button for an already-handled request.
  // Optimistic "sent" yields as soon as the cache says anything but "none".
  const rawOptimistic = optimistic?.opponentId === normalizedOpponentId ? optimistic.status : null;
  const optimisticStatus =
    rawOptimistic === 'friends'
      ? derivedRelationship.status === 'friends' ? null : 'friends'
      : rawOptimistic === 'sent' && derivedRelationship.status === 'none'
        ? 'sent'
        : null;

  const prevDerivedStatusRef = useRef(derivedRelationship.status);
  useEffect(() => {
    const prev = prevDerivedStatusRef.current;
    prevDerivedStatusRef.current = derivedRelationship.status;
    // The requests query polls every 60s but the friends query doesn't. When
    // the opponent accepts, the outgoing request vanishes on the next poll
    // while the cached friends list still lacks them — refetch it so the
    // button lands on "Friends" instead of reverting to "Add friend".
    if (derivedRelationship.status === 'none' && (prev === 'sent' || prev === 'received')) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.social.friends() });
    }
  }, [derivedRelationship.status, queryClient]);

  const relationship: OpponentFriendRelationship =
    optimisticStatus === 'sent'
      ? { status: 'sent' }
      : optimisticStatus === 'friends'
        ? { status: 'friends' }
        : derivedRelationship;

  const invalidateSocialQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.social.friends() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.social.requests() }),
    ]);
  };

  const sendRequestMutation = useMutation({
    mutationFn: (targetUserId: string) => createFriendRequest({ targetUserId }),
  });

  const acceptRequestMutation = useMutation({
    mutationFn: (requestId: string) => acceptFriendRequest(requestId),
  });

  if (!normalizedOpponentId) {
    return null;
  }

  const opponentLabel = opponentUsername.trim();
  const addAriaLabel = opponentLabel
    ? `${t('results.addFriend')} ${opponentLabel}`
    : t('results.addFriend');

  // Four podium columns can be narrower than a translated label. Keep the accessible name.
  const layout = compact
    ? 'h-9 min-w-9 max-w-full gap-1 px-1.5 text-[10px] leading-tight sm:px-2 sm:text-[10px] [&_svg]:shrink-0'
    : '';
  const label = (text: string, short: string) => compact ? (
    <span className="hidden min-w-0 [overflow-wrap:anywhere] @[76px]:inline">
      <span className="@[150px]:hidden">{short}</span>
      <span className="hidden @[150px]:inline">{text}</span>
    </span>
  ) : text;
  const spring = { type: 'spring' as const, stiffness: 420, damping: 28 };
  const motionProps = {
    initial: { opacity: 0, scale: 0.92, y: 2 },
    animate: { opacity: 1, scale: 1, y: 0 },
    transition: spring,
  };

  const handleSendRequest = async () => {
    if (sendRequestMutation.isPending || relationship.status !== 'none') return;
    setOptimisticStatus('sent');
    try {
      await sendRequestMutation.mutateAsync(normalizedOpponentId);
      await invalidateSocialQueries();
    } catch (error) {
      if (isConflictError(error)) {
        // 409 covers "already sent", "they already sent you one", and "already
        // friends" — refetch and let the derived state pick the right button.
        await invalidateSocialQueries();
        setOptimisticStatus(null);
        return;
      }
      setOptimisticStatus(null);
      toast.error(t('results.friendRequestError'));
    }
  };

  const handleAcceptRequest = async () => {
    if (acceptRequestMutation.isPending || relationship.status !== 'received') return;
    try {
      await acceptRequestMutation.mutateAsync(relationship.requestId);
      setOptimisticStatus('friends');
      await invalidateSocialQueries();
    } catch (error) {
      await invalidateSocialQueries();
      // 409 = already accepted/withdrawn elsewhere — the refetch resolves the
      // button to the true state, no error to report.
      if (!isConflictError(error)) {
        toast.error(t('results.friendRequestError'));
      }
    }
  };

  return (
    <motion.div layout className="inline-flex max-w-full" aria-live="polite">
      {relationship.status === 'none' && (
        <motion.button
          key="add"
          type="button"
          aria-label={addAriaLabel}
          title={addAriaLabel}
          onClick={handleSendRequest}
          className={cn(BASE_CLASS, layout, 'bg-brand-green hover:bg-brand-green-deep')}
          {...motionProps}
        >
          <UserPlus className="size-3.5 sm:size-4" />
          {label(t('results.addFriend'), t('socialScreen.add'))}
        </motion.button>
      )}

      {relationship.status === 'sent' && (
        <motion.button
          key="sent"
          title={t('results.friendRequestSent')}
          aria-label={compact ? t('results.friendRequestSent') + ' ' + opponentLabel : undefined}
          type="button"
          disabled
          className={cn(BASE_CLASS, layout, 'bg-white/10 text-white/70 ring-1 ring-white/15')}
          {...motionProps}
        >
          <Check className="size-3.5 text-brand-green-light sm:size-4" />
          {label(t('results.friendRequestSent'), t('socialScreen.sent'))}
        </motion.button>
      )}

      {relationship.status === 'received' && (
        <motion.button
          key="accept"
          title={t('results.acceptFriendRequest')}
          aria-label={compact ? t('results.acceptFriendRequest') + ' ' + opponentLabel : undefined}
          type="button"
          onClick={handleAcceptRequest}
          disabled={acceptRequestMutation.isPending}
          className={cn(BASE_CLASS, layout, 'bg-brand-orange hover:bg-brand-orange-deep disabled:opacity-70')}
          {...motionProps}
        >
          {acceptRequestMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin sm:size-4" />
          ) : (
            <Check className="size-3.5 sm:size-4" />
          )}
          {label(t('results.acceptFriendRequest'), t('socialScreen.accept'))}
        </motion.button>
      )}

      {relationship.status === 'friends' && (
        <motion.span
          key="friends"
          title={t('results.friends')}
          aria-label={compact ? t('results.friends') + ' ' + opponentLabel : undefined}
          className={cn(BASE_CLASS, layout, 'bg-brand-blue text-white')}
          {...motionProps}
        >
          <Users className="size-3.5 sm:size-4" />
          {label(t('results.friends'), t('socialScreen.friends'))}
        </motion.span>
      )}
    </motion.div>
  );
}
