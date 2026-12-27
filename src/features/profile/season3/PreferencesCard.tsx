"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";

import { CountryFlag } from "@/components/CountryFlag";
import { InPlaceLanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useLocale } from "@/contexts/LocaleContext";
import { CardAnimationControl } from "@/features/card-animations/CardAnimationControl";
import ClubSelect from "@/features/onboarding/ClubSelect";
import { countryLabel } from "@/features/leaderboard/boards";
import { useClubNames } from "@/hooks/useClubNames";
import { isSupportedLocale } from "@/lib/i18n/locale-config";
import { cn } from "@/lib/utils";
import { card, FoldSection } from "./sections";

/** Own profile: country (read-only), favourite club, language and the card animation. */
export function PreferencesCard({
  country,
  favoriteClub,
  preferredLanguage,
  onClubChange,
  onLanguageChange,
  isUpdating,
}: {
  country: string | null;
  favoriteClub: string | null;
  preferredLanguage: string | null;
  /** Null: no club any more. */
  onClubChange?: (club: string | null) => Promise<void> | void;
  onLanguageChange?: (language: string) => Promise<void> | void;
  isUpdating: boolean;
}) {
  const { t, locale } = useLocale();
  const [editingClub, setEditingClub] = useState(false);
  const pencil = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  // The picker's own field leaves the page with it: the keyboard goes back to the pencil that opened it.
  useEffect(() => {
    if (wasEditing.current && !editingClub) pencil.current?.focus({ preventScroll: true });
    wasEditing.current = editingClub;
  }, [editingClub]);
  const nameOf = useClubNames(favoriteClub);
  const changeClub = async (club: string | null) => {
    if (club === (favoriteClub || null)) return;
    try {
      await onClubChange?.(club);
    } catch {
      toast.error(t("profile.failedToUpdateClub"));
    }
  };
  return (
    <FoldSection title={t("profileScreen.preferences")} data-profile-preferences>
      <div className={cn(card, "divide-y divide-white/10 px-4")}>
        {country && (
          <div className="flex items-center justify-between gap-3 py-3">
            <span className="font-poppins text-[12px] font-semibold uppercase text-white/50">{t("profileScreen.country")}</span>
            <span className="inline-flex min-w-0 items-center gap-2 font-poppins text-[12px] font-semibold uppercase text-white">
              <CountryFlag code={country} className="shrink-0 overflow-hidden rounded-sm text-sm" />
              <span className="truncate">{countryLabel(country, locale)}</span>
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="shrink-0 font-poppins text-[12px] font-semibold uppercase text-white/50">{t("profileScreen.club")}</span>
          <div className={cn("flex items-center gap-2", editingClub && "min-w-0 flex-1")}>
            {editingClub ? (
              <div className="w-full min-w-0">
                <ClubSelect
                  startOpen
                  onClose={() => setEditingClub(false)}
                  value={favoriteClub ?? ""}
                  onChange={changeClub}
                  onClear={() => changeClub(null)}
                />
              </div>
            ) : (
              <>
                <span className="max-w-[150px] truncate font-poppins text-[12px] font-semibold uppercase text-white">{favoriteClub ? nameOf(favoriteClub) : t("profile.notSet")}</span>
                <button
                  ref={pencil}
                  type="button"
                  onClick={() => { if (!isUpdating) setEditingClub(true); }}
                  // Not `disabled`: while the new club is saved it would lose the focus again.
                  aria-disabled={isUpdating}
                  aria-label={t("profileScreen.editFavoriteClub")}
                  className="group -m-2 flex size-8 items-center justify-center text-white/40 transition-colors hover:text-white focus-visible:outline-none aria-disabled:opacity-50"
                >
                  <Pencil className="size-3.5 rounded-[2px] outline-offset-2 outline-white group-focus-visible:outline-2" />
                </button>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 py-3" data-profile-language>
          <span className="shrink-0 font-poppins text-[12px] font-semibold uppercase text-white/50">{t("profileScreen.language")}</span>
          <InPlaceLanguageSwitcher
            variant="field"
            locale={isSupportedLocale(preferredLanguage) ? preferredLanguage : locale}
            disabled={isUpdating}
            onSelect={async (code) => {
              try {
                await onLanguageChange?.(code);
              } catch {
                toast.error(t("profile.failedToUpdateLanguage"));
              }
            }}
          />
        </div>
        <CardAnimationControl />
      </div>
    </FoldSection>
  );
}
