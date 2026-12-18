'use client';

import { createContext, useContext, type ReactNode, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from '@/contexts/LocaleContext';
import { useAuthStore } from '@/stores/auth.store';
import type { Membership } from './premiumBilling';

export const nativeStore = process.env.NEXT_PUBLIC_NATIVE_APP === '1';
type Catalog = { products: { slug: string; price: string }[]; canRestore: boolean };
type Purchase = { purchaseId?: string; premium?: Membership };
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
    if (!owner || !canRestore) return;
    const refresh = () => {
      void cache.invalidateQueries({
        predicate: ({ queryKey: [group] }) =>
          ['store', 'season-road', 'rewards', 'streak', 'streaks', 'auction', 'auction-packs', 'zone-match', 'profile-items'].includes(
            String(group),
          ),
      });
    };
    window.addEventListener('quizball-purchase', refresh);
    let lastCheck = 0;
    const sync = () => {
      if (Date.now() - lastCheck < 60_000) return;
      lastCheck = Date.now();
      void billing('restore').catch(() => {});
    };
    sync();
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('quizball-purchase', refresh);
      window.removeEventListener('focus', sync);
    };
  }, [owner, cache, canRestore]);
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
export function DevicePremium({ membership }: { membership?: Membership }) {
  const { t, locale } = useLocale();
  const store = useDeviceStore();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const cache = useQueryClient();
  const provider = membership?.provider;
  async function run(action: string) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      if (action === 'restore') {
        const result = await billing<{ count: number }>('restore');
        setNotice(t(result.count ? 'deviceStore.restored' : 'deviceStore.none'));
      } else if (action === 'manage') await billing('manage');
      else await buyNative(action);
      await cache.invalidateQueries({ queryKey: ['store'] });
    } catch {
      setNotice(t('deviceStore.retry'));
    } finally {
      setBusy(false);
    }
  }
  const active = membership?.active;
  const canManage = active && provider === (window as Host).quizball?.platform;
  const plans = (['month', 'year'] as const).filter((period) => store.price('premium_' + period));
  if (!active && !plans.length && !store.canRestore) return null;
  return (
    <section className="mb-3 rounded-[20px] bg-brand-blue p-4 font-poppins text-white">
      <h3 className="text-xl font-extrabold">Quizball Premium</h3>
      {active ? (
        <>
          <p className="my-2 text-sm">
            {t('deviceStore.until', {
              date: membership.paidUntil ? new Date(membership.paidUntil).toLocaleDateString(locale) : '—',
            })}
          </p>
          {canManage ? (
            <button
              type="button"
              disabled={busy}
              className="min-h-11 font-bold underline"
              onClick={() => void run('manage')}
            >
              {t('deviceStore.manage')}
            </button>
          ) : (
            <p className="text-sm">{t('deviceStore.original')}</p>
          )}
        </>
      ) : plans.length > 0 ? (
        <>
          <p className="mt-1 text-sm">{t('modeConfirm.unlimited')}</p>
          {plans.map((period) => (
            <button
              type="button"
              key={period}
              disabled={busy}
              onClick={() => void run('premium_' + period)}
              className="mt-2 flex min-h-12 w-full flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-yellow px-3 py-2 text-sm font-bold text-black"
            >
              <span>{t(period === 'month' ? 'deviceStore.month' : 'deviceStore.year')}</span>
              <span>{store.price('premium_' + period)}</span>
            </button>
          ))}
          <p className="mt-2 text-xs">{t('deviceStore.renew')}</p>
        </>
      ) : null}
      {store.canRestore && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void run('restore')}
          className="min-h-11 text-sm font-semibold underline"
        >
          {t('deviceStore.restore')}
        </button>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </section>
  );
}
