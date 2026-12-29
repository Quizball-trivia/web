'use client';

/**
 * Centered confirmation modal shown after an email sign-up attempt.
 *
 * Two variants:
 *  - "check-email"        — a new sign-up; tells the user to confirm via email.
 *  - "already-registered" — the email already has an account; nudges to sign in.
 *
 * Replaces the easy-to-miss inline notice at the bottom of the auth dialog so
 * the message is unmissable.
 */

import { CheckCircle2, MailCheck, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLocale } from '@/contexts/LocaleContext';

export type AuthNoticeVariant = 'check-email' | 'already-registered' | 'pending-deletion';

interface WelcomeAuthNoticeModalProps {
  open: boolean;
  variant: AuthNoticeVariant;
  onClose: () => void;
  /** Shown only for the already-registered variant: takes the user to sign-in. */
  onGoToSignIn: () => void;
  onRestorePendingDeletion?: () => void;
  restoreSubmitting?: boolean;
  restoreError?: string | null;
}

export function WelcomeAuthNoticeModal({
  open,
  variant,
  onClose,
  onGoToSignIn,
  onRestorePendingDeletion,
  restoreSubmitting = false,
  restoreError = null,
}: WelcomeAuthNoticeModalProps) {
  const { t } = useLocale();

  const isAlreadyRegistered = variant === 'already-registered';
  const isPendingDeletion = variant === 'pending-deletion';
  const title = isAlreadyRegistered
    ? t('welcome.alreadyRegisteredTitle')
    : isPendingDeletion
      ? t('welcome.restoreAccountTitle')
    : t('welcome.checkEmailTitle');
  const body = isAlreadyRegistered
    ? t('welcome.alreadyRegistered')
    : isPendingDeletion
      ? t('welcome.restoreAccountDescription')
      : t('welcome.checkEmail');
  const Icon = isAlreadyRegistered ? CheckCircle2 : isPendingDeletion ? RotateCcw : MailCheck;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-w-sm w-[90vw] rounded-xl border-0 bg-surface p-7 text-center sm:p-9 [&>button:last-child]:hidden focus:outline-none">
        <DialogHeader className="items-center text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-line/80">
            <Icon className="size-7 text-white" strokeWidth={2.25} aria-hidden="true" />
          </div>
          <DialogTitle className="text-center font-poppins text-xl font-bold text-white sm:text-xl">
            {title}
          </DialogTitle>
          <DialogDescription className="mt-2 text-center font-poppins text-sm font-medium leading-relaxed text-white sm:text-sm">
            {body}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 flex flex-col gap-2.5">
          {restoreError ? (
            <p className="rounded-xl bg-red-500/15 px-4 py-3 font-poppins text-xs font-semibold text-white">
              {restoreError}
            </p>
          ) : null}
          {isPendingDeletion ? (
            <>
              <button
                type="button"
                onClick={onRestorePendingDeletion}
                disabled={restoreSubmitting}
                className="h-12 w-full rounded-xl bg-brand-yellow font-poppins text-sm font-bold text-black transition-opacity hover:bg-brand-yellow-deep disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {restoreSubmitting ? t('welcome.restoringAccount') : t('welcome.restoreAccount')}
              </button>
              <button
                type="button"
                onClick={onGoToSignIn}
                disabled={restoreSubmitting}
                className="h-11 w-full rounded-xl bg-line/50 font-poppins text-xs font-semibold text-white transition-opacity hover:bg-line/80 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {t('welcome.backToLogin')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={isAlreadyRegistered ? onGoToSignIn : onClose}
              className="h-12 w-full rounded-xl bg-brand-yellow font-poppins text-sm font-bold text-play-ink transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isAlreadyRegistered ? t('welcome.goToSignIn') : t('welcome.gotIt')}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
