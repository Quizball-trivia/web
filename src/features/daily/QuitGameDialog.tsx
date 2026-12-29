"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";

interface QuitGameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onQuit: () => void;
  title?: string;
  description?: string;
}

export function QuitGameDialog({
  open,
  onOpenChange,
  title,
  description,
  onQuit,
}: QuitGameDialogProps) {
  const { t } = useLocale();
  const resolvedTitle = title ?? t("dailyQuit.title");
  const resolvedDescription = description ?? t("dailyQuit.description");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className="w-[min(92vw,440px)] max-w-[440px] p-8 sm:p-10 text-center rounded-xl border-[3px] font-poppins shadow-none"
        style={{
          background: "var(--color-surface)",
          borderColor: "transparent",
        }}
      >
        <AlertDialogTitle className="text-white font-bold text-2xl sm:text-3xl">
          {resolvedTitle}
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-3 text-white/70 text-sm sm:text-base font-medium">
          {resolvedDescription}
        </AlertDialogDescription>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={cn(
              "w-full h-14 rounded-xl font-poppins font-bold text-play-ink text-base transition-colors",
              "bg-brand-yellow hover:bg-brand-yellow-deep",
            )}
          >
            {t("dailyQuit.keepPlaying")}
          </button>
          <button
            type="button"
            onClick={onQuit}
            className={cn(
              "w-full h-14 rounded-xl font-poppins font-bold text-brand-red text-base transition-colors",
              "bg-raised hover:bg-line",
            )}
          >
            {t("dailyQuit.quitGame")}
          </button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
