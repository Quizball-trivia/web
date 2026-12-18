"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/LocaleContext";
import { findUnreadLetter, isLetterNotification, parseLetterBody } from "@/lib/notifications/letter";
import { useMarkNotificationRead, useNotifications } from "@/lib/queries/notifications.queries";
import { getI18nText } from "@/lib/utils/i18n";
import { useLetterPromptStore } from "@/stores/letterPrompt.store";

/**
 * A personal note from the team, shown once as a pop-up to the one player it
 * was sent to (see `lib/notifications/letter`). Closing it marks it read; it
 * stays in the bell, where tapping it opens it again.
 */
export function LetterPrompt({ paused }: { paused: boolean }) {
  const { t, locale } = useLocale();
  const { data } = useNotifications();
  const markRead = useMarkNotificationRead();
  const reopenId = useLetterPromptStore((state) => state.reopenId);
  const clearReopen = useLetterPromptStore((state) => state.clear);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());

  const items = data?.items ?? [];
  const reopened = reopenId ? items.find((item) => item.id === reopenId && isLetterNotification(item)) : null;
  const letter = reopened ?? findUnreadLetter(items, dismissedIds);
  // A game on screen is never interrupted; the letter waits for the next menu.
  if (!letter || (paused && !reopened)) return null;

  const letterData = (letter.data ?? {}) as Record<string, unknown>;
  const eyebrow = typeof letterData.eyebrow === "string" ? letterData.eyebrow : null;
  const paragraphs = parseLetterBody(getI18nText(letter.body, locale), letterData.highlight);

  const close = () => {
    setDismissedIds((previous) => new Set(previous).add(letter.id));
    clearReopen();
    if (!letter.readAt) markRead.mutate(letter.id);
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent
        // A stray click beside the letter must not lose it: only Close, the X or Escape dismiss.
        onInteractOutside={(event) => event.preventDefault()}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-3xl border border-white/10 border-b-[6px] border-b-surface-card-deep bg-surface-card p-0 sm:max-w-[660px]"
      >
        <div className="flex shrink-0 items-center gap-4 bg-brand-blue px-6 py-5 pr-12 sm:px-9">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-surface-page/35">
            <Mail className="size-6 text-brand-yellow" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            {eyebrow && (
              <p className="font-poppins text-xs font-bold uppercase tracking-[0.12em] text-brand-yellow">{eyebrow}</p>
            )}
            <DialogTitle className="font-poppins text-xl font-extrabold uppercase leading-tight text-white sm:text-2xl">
              {getI18nText(letter.title, locale)}
            </DialogTitle>
          </div>
        </div>
        <DialogDescription asChild>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pt-7 pb-2 font-poppins text-[15px] leading-relaxed text-white/90 sm:px-9">
            {paragraphs.map((paragraph, index) => {
              if (paragraph.kind === "highlight") {
                return (
                  <p key={index} className="whitespace-pre-line rounded-2xl bg-surface-card-deep px-[18px] py-4 text-white">
                    {paragraph.text}
                  </p>
                );
              }
              if (paragraph.kind === "postscript") {
                return (
                  <p key={index} className="whitespace-pre-line border-t border-white/10 pt-4 text-white/80">
                    <span className="font-bold text-brand-yellow">P.S.</span> {paragraph.text}
                  </p>
                );
              }
              return (
                <p key={index} className="whitespace-pre-line">
                  {paragraph.text}
                </p>
              );
            })}
          </div>
        </DialogDescription>
        <div className="shrink-0 px-6 pt-5 pb-7 sm:px-9">
          <button
            type="button"
            onClick={close}
            className="w-full rounded-2xl bg-brand-green px-7 py-3.5 font-poppins text-[15px] font-bold uppercase tracking-wide text-white shadow-[0_5px_0_hsl(var(--brand-green-deep))] transition-colors hover:bg-brand-green-deep"
          >
            {t("common.close")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
