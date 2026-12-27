"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { clubOf } from "@/features/leaderboard/boards";
import { clubNamesNow, loadClubNames, nameOfClub, onClubNames } from "@/lib/clubNames";
import { getClub } from "@/lib/clubs";

/**
 * Names clubs (a stored name or an id) in the player's language. The names of that one language are fetched on first
 * use; until then, and for a club we do not know, the stored name shows.
 */
export function useClubNames(wanted = true): (club: string) => string {
  const { locale } = useLocale();
  const names = useSyncExternalStore(onClubNames, () => clubNamesNow(locale), () => null);
  useEffect(() => {
    if (wanted && !names) void loadClubNames(locale);
  }, [wanted, names, locale]);
  return useCallback((value: string) => {
    const club = clubOf(value) ?? getClub(value);
    return club ? nameOfClub(club, names) : value;
  }, [names]);
}
