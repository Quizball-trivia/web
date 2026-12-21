"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";

/** The red "something new" dot (owner 12-21: instead of the unlock moment). */
export function NewDot({ className }: { className?: string }) {
  const { t } = useLocale();
  return (
    <span className={cn("pointer-events-none size-2.5 rounded-full bg-red-500 ring-2 ring-background", className)} data-new-dot>
      <span className="sr-only">{t("profileCollection.collection.newItems")}</span>
    </span>
  );
}

/** "New" on a Collection entry the member just earned. */
export function NewTag({ className, "aria-hidden": hidden }: { className?: string; "aria-hidden"?: boolean }) {
  const { t } = useLocale();
  return (
    <span aria-hidden={hidden || undefined} className={cn("pointer-events-none rounded-full bg-red-500 px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase leading-none tracking-wide text-white", className)} data-new-tag>
      {t("profileCollection.collection.isNew")}
    </span>
  );
}
