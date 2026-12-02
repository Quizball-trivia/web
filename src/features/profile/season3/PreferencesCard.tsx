"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";

import { CountryFlag } from "@/components/CountryFlag";
import { InPlaceLanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useLocale } from "@/contexts/LocaleContext";
import { CardAnimationControl } from "@/features/card-animations/CardAnimationControl";
import ClubSelect from "@/features/onboarding/ClubSelect";
import { countryLabel } from "@/features/leaderboard/boards";
import { isSupportedLocale } from "@/lib/i18n/locale-config";
import { cn } from "@/lib/utils";
import { card, Label } from "./sections";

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
  onClubChange?: (club: string) => Promise<void> | void;
  onLanguageChange?: (language: string) => Promise<void> | void;
  isUpdating: boolean;
}) {
  const { t, locale } = useLocale();
  const [editingClub, setEditingClub] = useState(false);
  return (
    <section data-profile-preferences>
      <Label>{t("profileScreen.preferences")}</Label>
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
                  value={favoriteClub ?? ""}
                  onChange={async (value) => {
                    // Cleared or unchanged: keep the current club (the backend requires one).
                    if (!value || value === (favoriteClub ?? "")) {
                      setEditingClub(false);
                      return;
                    }
                    try {
                      await onClubChange?.(value);
                      setEditingClub(false);
                    } catch {
                      toast.error(t("profile.failedToUpdateClub"));
                    }
                  }}
                />
              </div>
            ) : (
              <>
                <span className="max-w-[150px] truncate font-poppins text-[12px] font-semibold uppercase text-white">{favoriteClub || t("profile.notSet")}</span>
                <button
                  type="button"
                  onClick={() => setEditingClub(true)}
                  disabled={isUpdating}
                  aria-label={t("profileScreen.editFavoriteClub")}
                  className="-m-2 flex size-8 items-center justify-center text-white/40 transition-colors hover:text-white disabled:opacity-50"
                >
                  <Pencil className="size-3.5" />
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
    </section>
  );
}
