"use client";

import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { card, Label } from "../sections";
import { isProfileOff, useProfileSettings, useSaveProfileSettings, type Visibility } from "./api";

const OPTIONS: ReadonlyArray<{ value: Visibility; key: MessageKey }> = [
  { value: "everyone", key: "profileCollection.privacy.everyone" },
  { value: "friends", key: "profileCollection.privacy.friends" },
  { value: "only_me", key: "profileCollection.privacy.onlyMe" },
];

/**
 * Own profile: who sees the Collection (with the Showcase) and the play-time Stats. Everyone is the default; the
 * server enforces the choice on every read. Hidden when the server has the Season 3 profile off.
 */
export function PrivacyCard() {
  const { t } = useLocale();
  const settings = useProfileSettings(true);
  const save = useSaveProfileSettings();
  if (settings.isError && isProfileOff(settings.error)) return null;
  const data = settings.data;
  const set = async (field: "collectionVisibility" | "statsVisibility", value: Visibility) => {
    if (!data || data[field] === value) return;
    try {
      await save.mutateAsync({ [field]: value });
      toast.success(t("profileCollection.privacy.saved"));
    } catch {
      toast.error(t("profileCollection.privacy.failed"));
    }
  };
  const row = (field: "collectionVisibility" | "statsVisibility", label: MessageKey) => (
    <div className="py-3" data-privacy={field}>
      <div className="mb-2 font-poppins text-[12px] font-semibold uppercase text-white/50" id={`privacy-${field}`}>{t(label)}</div>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.06] p-1" role="radiogroup" aria-labelledby={`privacy-${field}`}>
        {OPTIONS.map((o, i) => {
          const on = data?.[field] === o.value;
          const busy = !data || save.isPending;
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} aria-disabled={busy || undefined} tabIndex={on || (!data?.[field] && i === 0) ? 0 : -1}
              onClick={() => { if (!busy) void set(field, o.value); }}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!step || busy) return;
                e.preventDefault();
                const next = OPTIONS[(i + step + OPTIONS.length) % OPTIONS.length];
                void set(field, next.value);
                (e.currentTarget.parentElement?.children[OPTIONS.indexOf(next)] as HTMLElement | undefined)?.focus();
              }}
              data-privacy-option={o.value}
              className={cn("h-8 truncate rounded-full px-2 font-poppins text-[11px] font-bold uppercase transition-colors aria-disabled:cursor-default",
                on ? "bg-white text-surface-page" : "text-white/70 hover:text-white")}>
              {t(o.key)}
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <section data-profile-privacy>
      <Label>{t("profileCollection.privacy.title")}</Label>
      <div className={cn(card, "divide-y divide-white/10 px-4")}>
        {row("collectionVisibility", "profileCollection.privacy.collection")}
        {row("statsVisibility", "profileCollection.privacy.stats")}
        <p className="py-3 font-poppins text-[11px] leading-snug text-white/45">{t("profileCollection.privacy.note")}</p>
      </div>
    </section>
  );
}
