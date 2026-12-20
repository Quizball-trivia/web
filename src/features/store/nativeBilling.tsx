'use client';

import { createContext, useContext, type ReactNode, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth.store';

export const nativeStore = process.env.NEXT_PUBLIC_NATIVE_APP === '1';
type Catalog = { products: { slug: string; price: string }[]; canRestore: boolean };
type Purchase = { purchaseId?: string };
type Host = { quizball?: { platform: string; send: (msg: unknown) => void } };
let sequence = 0;
function billing<T>(action: string, payload: object = {}): Promise<T> {
  const bridge = (window as Host).quizball;
  if (!nativeStore || !bridge) return Promise.reject(Error('Unavailable'));
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const finish = (result?: T) => {
      clearTimeout(timer);
      window.removeEventListener('quizball-billing', listener);
      if (result) resolve(result);
      else reject(Error('Store unavailable'));
    };
    const listener = (event: Event) => {
      const reply = (event as CustomEvent<{ id: number; data?: T }>).detail;
      if (reply?.id === id) finish(reply.data);
    };
    const timer = window.setTimeout(() => finish(), action === 'buy' ? 190000 : 45000);
    window.addEventListener('quizball-billing', listener);
    bridge.send({ ...payload, type: 'billing', id, action });
  });
}
const BillingContext = createContext<Catalog & { loading: boolean; retry?: () => void }>({
  products: [], canRestore: false, loading: false,
});
export function useDeviceStore() {
  const data = useContext(BillingContext);
  return {
    price: (slug?: string | null) => data.products.find((p) => p.slug === slug)?.price,
    canRestore: data.canRestore,
    loading: data.loading,
    retry: data.retry,
  };
}
function useCatalog() {
  const owner = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ['device-store', owner],
    queryFn: () => billing<Catalog>('catalog'),
    enabled: nativeStore && !!owner,
    staleTime: 300000,
    retry: false,
  });
}
export async function buyNative(slug: string, quoteHash?: string, choice?: string) {
  return billing<Purchase>('buy', { slug, quoteHash, choice });
}
export function DevicePurchases({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const owner = useAuthStore((s) => s.user?.id);
  const { data, isFetching, refetch } = useCatalog();
  const canRestore = data?.canRestore;
  useEffect(() => {
    if (!owner) return;
    // A delivered purchase refreshes balances even on a device that cannot restore.
    const refresh = () => {
      void cache.invalidateQueries({
        predicate: ({ queryKey: [group] }) =>
          ['store', 'season-road', 'rewards', 'streak', 'streaks', 'auction', 'auction-packs', 'zone-match', 'profile-items'].includes(
            String(group),
          ),
      });
    };
    window.addEventListener('quizball-purchase', refresh);
    return () => window.removeEventListener('quizball-purchase', refresh);
  }, [owner, cache]);
  useEffect(() => {
    if (!owner || !canRestore) return;
    let lastCheck = 0;
    const sync = () => {
      if (Date.now() - lastCheck < 60_000) return;
      lastCheck = Date.now();
      void billing('restore').catch(() => {});
    };
    sync();
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, [owner, canRestore]);
  return (
    <BillingContext.Provider value={{
      products: data?.products ?? [],
      canRestore: !!canRestore,
      loading: isFetching,
      retry: () => { void refetch(); },
    }}>
      {children}
    </BillingContext.Provider>
  );
}
