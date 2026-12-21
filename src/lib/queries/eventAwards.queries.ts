import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as eventAwardsRepo from '@/lib/repositories/eventAwards.repo';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useAuthStore } from '@/stores/auth.store';

export function useMyEventAwards() {
  const viewerId = useAuthStore((state) => (state.status === 'authenticated' ? state.user?.id ?? null : null));
  const isAuthenticated = viewerId !== null;
  return useQuery({
    // Keyed by account: after an account switch the previous account's awards are never shown.
    queryKey: [...queryKeys.eventAwards.mine(), viewerId],
    queryFn: async () => {
      const { data, error } = await eventAwardsRepo.getMyEventAwards();
      if (error) throw new Error('Failed to fetch event awards');
      return data;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Another player's awards as the signed-in viewer may see them (Collection privacy is decided per viewer), so the
 * cache is keyed by viewer + target: after an account switch nothing cached for the previous viewer is shown.
 */
export function useUserEventAwards(userId: string | undefined) {
  const viewerId = useAuthStore((state) => (state.status === 'authenticated' ? state.user?.id ?? null : null));
  const isAuthenticated = viewerId !== null;
  return useQuery({
    queryKey: [...queryKeys.eventAwards.user(userId ?? ''), viewerId],
    queryFn: async () => {
      const { data, error } = await eventAwardsRepo.getUserEventAwards(userId!);
      if (error) throw new Error('Failed to fetch event awards');
      return data;
    },
    enabled: isAuthenticated && !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAckEventAward() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (awardId: string) => eventAwardsRepo.ackEventAward(awardId),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.eventAwards.mine() });
    },
  });
}
