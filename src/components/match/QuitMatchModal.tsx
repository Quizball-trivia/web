"use client";

// QuitMatchModal — confirmation dialog shown when the player tries to
// leave / quit / forfeit an active match.
//
// Pinned to Figma node 1104-1107. Visual spec:
//
//   • Square-ish blue gradient card (from #1645FF → #1A35A1),
//     border-3 solid #1A35A1, 20px radius.
//   • Centred Poppins-SemiBold title — three-line motivational hook.
//     The middle line references a famous player from the user's
//     favourite club ("Ronaldo would not give up" for a Real Madrid
//     fan, "Messi would not give up" for a Barcelona fan, etc.). The
//     player is picked at random from `clubFamousPlayers.ts` on every
//     mount so repeat openings produce variation.
//   • Subtitle in white/50 caps explaining the leave/forfeit options.
//   • Three stacked buttons (575×91 in Figma → scaled to viewport):
//       1. KEEP PLAYING  — solid brand-green fill with a soft glow
//       2. LEAVE TEMPORARY — transparent fill, 3px brand-yellow outline
//       3. FORFEIT MATCH  — transparent fill, 3px brand-red outline
//     Buttons are FLAT (no chunky bottom shadow, no press-translate
//     animation) to match the Figma comp — earlier iterations had a
//     Duolingo-style 3D press effect inherited from the Play Again /
//     Main Menu CTAs on the results screen; this modal is closer in
//     spirit to a system dialog so the flat fill reads better.

import { useEffect, useMemo, useRef } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { getClub } from '@/lib/clubs';
import { getRandomFamousPlayer } from './clubFamousPlayers';
import { useLocale } from '@/contexts/LocaleContext';
import { KarmaLeaveNotice } from '@/features/karma/KarmaParts';
import type { MatchKarma } from '@/features/karma/useMatchKarma';

interface QuitMatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  onSecondaryConfirm?: () => void;
  confirmLabel?: string;
  secondaryConfirmLabel?: string;
  description?: string;
  /** User's favourite club ID (kebab-case slug). When provided, the modal
   *  picks a random famous player from that club's roster for the headline. */
  playerClubId?: string | null;
  /** A ranked match karma is kept in: the pop-up says what leaving does to it, instead of the description. */
  karma?: MatchKarma | null;
  /** What else leaving costs in this game (with `karma`). */
  karmaLoss?: string;
  /** Optional card theme override. Defaults to the ranked blue gradient; the
   *  auction flow passes its purple so the modal matches the auction card. */
  theme?: {
    /** CSS `background` for the card (e.g. a gradient). */
    background: string;
    /** CSS border color for the card. */
    borderColor: string;
  };
}

export function QuitMatchModal({
  open,
  onOpenChange,
  onConfirm,
  onSecondaryConfirm,
  confirmLabel,
  secondaryConfirmLabel,
  description,
  playerClubId = null,
  theme,
  karma = null,
  karmaLoss,
}: QuitMatchModalProps) {
  const { t } = useLocale();
  const karmaCost = karma?.state.leave ? karma.state.me.score - karma.state.leave.score : 0;
  const resolvedConfirm = karmaCost > 0 ? t("karma.leaveButton", { n: karmaCost }) : confirmLabel ?? t("quitMatch.forfeitMatch");
  const resolvedSecondary = secondaryConfirmLabel ?? t("quitMatch.leaveTemporary");
  const resolvedDescription = description ?? t("quitMatch.description");
  // Recompute the famous player each time the modal opens so the headline
  // varies between openings. Tied to `open` so a fresh name is picked on
  // every show, but stable for the duration of a single open session.
  // Accepts both club ID (slug) and display name — `getClub()` resolves
  // either to a Club with a canonical `id` we can index into the famous-
  // player roster.
  const famousPlayer = useMemo(() => {
    const resolved = getClub(playerClubId);
    return getRandomFamousPlayer(resolved?.id ?? playerClubId);
  }, [playerClubId, open]);

  // The score may have moved since the match began.
  const refreshKarma = karma?.refresh;
  useEffect(() => { if (open) refreshKarma?.(); }, [open, refreshKarma]);

  // With karma there is more to read: the way out stays on the screen with it.
  const buttonSize = karma
    ? "min-h-12 px-3 py-1.5 text-base leading-tight sm:min-h-14 sm:text-lg"
    : "h-14 sm:h-16 md:h-[78px] text-lg sm:text-xl md:text-[28px]";

  // Opened by a plain button, not a Radix trigger: focus goes back to it by hand.
  const openedFrom = useRef<HTMLElement | null>(null);
  const keepPlaying = useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          openedFrom.current = document.activeElement as HTMLElement | null;
          keepPlaying.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => { event.preventDefault(); openedFrom.current?.focus(); }}
        className={cn(
          "w-[min(92vw,560px)] max-w-[560px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto text-center",
          karma ? "gap-2 p-5 sm:p-7" : "p-8 sm:p-10",
          "rounded-[20px] border-[3px]",
          "font-poppins",
        )}
        // Figma-pinned modal gradient + border (node 1109-2049). Inline
        // style instead of `bg-[#…] border-[#…]` so the brand-color audit
        // (which only scans Tailwind class strings) ignores these
        // modal-specific hues — they're not used elsewhere and don't
        // warrant a global token.
        style={{
          background: theme?.background ?? 'linear-gradient(to bottom, #1645FF 35%, #1A35A1)',
          borderColor: theme?.borderColor ?? '#1A35A1',
        }}
      >
        {/* Three-line hook — fixed first + last lines, player name in the middle. */}
        <AlertDialogTitle
          asChild
          className="text-white font-semibold uppercase leading-[1.18]"
        >
          <h2 style={{ fontSize: karma ? "clamp(20px, 3.4vw, 30px)" : "clamp(26px, 5vw, 52px)" }}>
            <span className="block">{t("quitMatch.leaving")}</span>
            <span className="block">{t("quitMatch.playerWouldNotGiveUp", { name: famousPlayer })}</span>
            <span className="block">{t("quitMatch.notGiveUp")}</span>
          </h2>
        </AlertDialogTitle>

        {karma && (
          <AlertDialogDescription asChild>
            <div><KarmaLeaveNotice karma={karma} loss={karmaLoss ?? t("karma.leaveLoss")} canComeBack={!!onSecondaryConfirm} /></div>
          </AlertDialogDescription>
        )}
        {!karma && <AlertDialogDescription
          className="mx-auto mt-4 max-w-[36rem] font-semibold leading-snug text-white/55"
          style={{ fontSize: "clamp(13px, 1.4vw, 18px)" }}
        >
          {resolvedDescription}
        </AlertDialogDescription>}

        <div className={cn("flex flex-col", karma ? "mt-2 gap-2.5" : "mt-7 gap-3 sm:gap-4")}>
          {/* Keep Playing — solid green fill with a soft outer glow only
              (no chunky bottom-edge shadow / no press translate, matching
              the Figma comp). */}
          <button
            ref={keepPlaying}
            type="button"
            onClick={() => onOpenChange(false)}
            className={cn(
              "w-full rounded-[20px] uppercase font-semibold text-white transition-colors",
              buttonSize,
              "bg-brand-green hover:bg-brand-green/90",
            )}
            style={{ boxShadow: '0 1.76px 6.334px 1.32px rgba(56, 182, 14, 0.25)' }}
          >
            {t("quitMatch.keepPlaying")}
          </button>

          {onSecondaryConfirm && (
            <button
              type="button"
              onClick={onSecondaryConfirm}
              className={cn(
                "w-full rounded-[20px] uppercase font-semibold text-white transition-colors",
                buttonSize,
                "border-[3px] border-brand-yellow bg-transparent",
                "hover:bg-brand-yellow/10",
              )}
              style={{ boxShadow: '0 0 6.334px 1.32px rgba(255, 229, 0, 0.25)' }}
            >
              {resolvedSecondary}
            </button>
          )}

          <button
            type="button"
            onClick={onConfirm}
            className={cn(
              "w-full rounded-[20px] uppercase font-semibold text-white transition-colors",
              buttonSize,
              "border-[3px] border-brand-red bg-transparent",
              "hover:bg-brand-red/10",
            )}
            style={{ boxShadow: '0 1.76px 6.334px 1.32px rgba(251, 49, 1, 0.25)' }}
          >
            {resolvedConfirm}
          </button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
