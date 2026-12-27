"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { clubOf } from "@/features/leaderboard/boards";
import { clubNamesNow, loadClubNames, nameOfClub, onClubNames } from "@/lib/clubNames";
import { getClub } from "@/lib/clubs";
import { useFanClubs } from "./useClub";

/**
 * Names clubs (a stored name or an id) in the player's language. The names of that one language are fetched on first
 * use; until then, and for a club we do not know, the stored name shows. `wanted`: the club to name, or whether there is
 * one at all (its page then has the clubs without a crest already).
 */
export function useClubNames(wanted: string | boolean | null | undefined = true): (club: string) => string {
  const { locale } = useLocale();
  const fans = useFanClubs(typeof wanted === "string" ? wanted : null);
  const names = useSyncExternalStore(onClubNames, () => clubNamesNow(locale), () => null);
  useEffect(() => {
    if (wanted && !names) void loadClubNames(locale);
  }, [wanted, names, locale]);
  return useCallback((value: string) => {
    const club = clubOf(value) ?? getClub(value);
    return club ? nameOfClub(club, names) : value;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clubOf knows more clubs once `fans` is here
  }, [names, fans]);
}
