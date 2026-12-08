'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { API_BASE_URL } from '@/lib/config';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';

interface Credit {
  name: string;
  sourceUrl: string;
  author: string | null;
  licence: string;
  licenceUrl: string | null;
}

/**
 * Who took each footballer's picture, and under which licence. The pictures
 * come from Wikimedia Commons and were cropped to one framing; their licences
 * ask for exactly this page.
 */
export default function AuctionPhotoCreditsPage() {
  const { t } = useLocale();
  const [credits, setCredits] = useState<Credit[] | null>(null);
  // A failed request is not an empty list: say so, and offer another go.
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    fetch(`${API_BASE_URL}/api/v1/auction/photo-credits`)
      .then((response) => { if (!response.ok) throw new Error(String(response.status)); return response.json(); })
      .then((body: { credits?: Credit[] }) => { if (live) { setCredits(body.credits ?? []); setFailed(false); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);

  return (
    <main className="min-h-dvh bg-surface-page px-4 py-6 text-white" style={poppins}>
      <div className="mx-auto max-w-3xl">
        <Link href="/auction" className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-white">
          <ChevronLeft className="size-4" aria-hidden="true" />{t('auction2.title')}
        </Link>
        <h1 className="mt-3 text-2xl uppercase tracking-wide">{t('auction2.photoCredits')}</h1>
        <p className="mt-2 text-sm text-white/60">{t('auction2.photoCreditsHint')}</p>
        {failed && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm" role="alert">
            <span className="text-white/80">{t('auction2.photoCreditsError')}</span>
            <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="rounded-lg bg-brand-yellow px-3 py-1 font-semibold text-black">{t('common.tryAgain')}</button>
          </div>
        )}
        <ul className="mt-5 divide-y divide-white/10 text-sm">
          {(credits ?? []).map((credit) => (
            <li key={credit.sourceUrl + credit.name} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2">
              <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline-offset-2 hover:underline">{credit.name}</a>
              <span className="min-w-0 flex-1 truncate text-white/60">{credit.author ?? '—'}</span>
              {credit.licenceUrl
                ? <a href={credit.licenceUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-brand-yellow underline-offset-2 hover:underline">{credit.licence}</a>
                : <span className="shrink-0 text-white/70">{credit.licence}</span>}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
