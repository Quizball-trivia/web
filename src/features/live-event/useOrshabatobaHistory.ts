import { useQuery } from '@tanstack/react-query';
import { getOrshabatobaHistory } from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/queries/queryKeys';

export function useOrshabatobaHistory({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.weekendLeague.orshabatobaHistory(),
    queryFn: getOrshabatobaHistory,
    enabled,
    staleTime: 60_000,
    // The page can stay open across a show night: the finished episode must move into history on its own.
    refetchInterval: 60_000,
  });
}
