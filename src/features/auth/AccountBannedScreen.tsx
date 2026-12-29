'use client';

/**
 * Full-screen blocking state shown when a banned account attempts to use the app.
 *
 * Rendered at the app root when the auth store status is "banned" (set by the
 * bootstrap flow or a login attempt that hits a `reason: 'banned'` auth error).
 * Unlike the centered notice dialog, this takes over the whole viewport so the
 * ban is unmissable and there is no path back into the game.
 */

import { ShieldX } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { useAuthStore } from '@/stores/auth.store';

const SUPPORT_EMAIL = 'nika@quizball.io';

export function AccountBannedScreen() {
  const { t } = useLocale();
  const setAnonymous = useAuthStore((state) => state.setAnonymous);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-brand-blue px-6 text-center">
      <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-line/50">
        <ShieldX className="size-10 text-white" strokeWidth={2.25} aria-hidden="true" />
      </div>

      <h1 className="font-poppins text-3xl font-bold text-white sm:text-3xl">
        {t('accountBanned.title')}
      </h1>

      <p className="mt-4 max-w-sm font-poppins text-sm font-medium leading-relaxed text-white sm:text-base">
        {t('accountBanned.description')}
      </p>

      <p className="mt-3 max-w-sm font-poppins text-sm font-medium leading-relaxed text-white/70">
        {t('accountBanned.contact')}{' '}
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="font-semibold text-white underline underline-offset-2"
        >
          {SUPPORT_EMAIL}
        </a>
      </p>

      <button
        type="button"
        onClick={() => setAnonymous()}
        className="mt-8 h-11 rounded-xl bg-line/50 px-8 font-poppins text-xs font-semibold text-white transition-opacity hover:bg-line/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        {t('accountBanned.back')}
      </button>
    </div>
  );
}
