"use client";

import { memo, useDeferredValue, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { CrestDisc } from "@/components/shared/CrestDisc";
import { useLocale } from "@/contexts/LocaleContext";
import fanClubNames from "@/data/fan-club-names.json";
import { useGrowingList } from "@/hooks/useGrowingList";
import { selectableClubs, type Club } from "@/lib/clubs";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { clubCountryName, clubName, groupClubs, indexClubs, searchClubs, type ClubNames } from "./clubSearch";
import { useHomeCountry } from "./useHomeCountry";

const NAMES = fanClubNames as unknown as ClubNames;

type Row = { key: string; club: Club } | { key: string; heading: string; flag?: string };

export default function ClubPickerList({ value, onPick }: { value: string; onPick: (club: Club) => void }) {
  const { t, locale } = useLocale();
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const home = useHomeCountry();
  const [query, setQuery] = useState("");
  const wanted = useDeferredValue(query).trim();

  const clubs = useMemo(() => selectableClubs(userId), [userId]);
  const grouped = useMemo<Row[]>(() => groupClubs(clubs, NAMES, home, locale).flatMap(({ key, country, clubs: list }) => [
    { key, heading: country === null ? t("onboarding.bigEuropeanClubs") : country ? clubCountryName(country, locale) : list[0].country, flag: country || undefined },
    ...list.map((club) => ({ key: `${key}:${club.id}`, club })),
  ]), [clubs, home, locale, t]);
  const searching = wanted !== "";
  const index = useMemo(() => (searching ? indexClubs(clubs, NAMES, home, locale) : []), [searching, clubs, home, locale]);
  const rows = useMemo<Row[]>(() => (searching ? searchClubs(index, wanted).map((club) => ({ key: club.id, club })) : grouped), [searching, index, wanted, grouped]);
  const { count, more, scroller, end } = useGrowingList(rows.length, wanted);

  return (
    <>
      <label className="mx-4 mb-3 flex h-12 shrink-0 items-center gap-2.5 rounded-xl bg-surface-input px-3.5 focus-within:ring-2 focus-within:ring-white/60">
        <Search className="size-[18px] shrink-0 text-white/45" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("leaderboard.pickerSearchClub")}
          aria-label={t("leaderboard.pickerSearchClub")}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          data-club-search
          className="min-w-0 flex-1 bg-transparent font-poppins text-base font-medium text-white placeholder:text-white/45 focus:outline-none"
        />
      </label>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]" data-club-list>
        {rows.length === 0 && (
          <p role="status" className="px-4 py-10 text-center font-poppins text-sm font-medium text-white/60">{t("leaderboard.pickerEmpty")}</p>
        )}
        {rows.slice(0, count).map((row) => {
          if (!("club" in row)) {
            return (
              <h3 key={row.key} className="flex items-center gap-2 px-3 pb-1.5 pt-4 font-poppins text-[13px] font-semibold text-white/60 first:pt-1">
                {row.flag && <CountryFlag code={row.flag} className="shrink-0 overflow-hidden rounded-[2px] text-[14px]" />}
                {row.heading}
              </h3>
            );
          }
          return <ClubRow key={row.key} club={row.club} name={clubName(row.club, NAMES, locale)} country={searching && row.club.countryCode ? clubCountryName(row.club.countryCode, locale) : null} picked={row.club.value === value} onPick={onPick} />;
        })}
        {more && <div ref={end} className="h-px" />}
      </div>
    </>
  );
}

interface ClubRowProps {
  club: Club;
  name: string;
  /** Written for screen readers beside the flag: clubs of several countries share a name. */
  country: string | null;
  picked: boolean;
  onPick: (club: Club) => void;
}

/** Kept as drawn while the list grows. */
const ClubRow = memo(function ClubRow({ club, name, country, picked, onPick }: ClubRowProps) {
  return (
    <button
      type="button"
      onClick={() => onPick(club)}
      aria-pressed={picked}
      data-club={club.id}
      className={cn(
        "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70",
        picked ? "bg-brand-blue" : "hover:bg-white/[0.06] active:bg-white/10",
      )}
    >
      <CrestDisc src={club.logo} className="size-8" loading="lazy" />
      <bdi className="min-w-0 flex-1 truncate font-poppins text-[15px] font-medium text-white">{name}</bdi>
      {country && (
        <>
          <span className="sr-only">{country}</span>
          <CountryFlag code={club.countryCode!} className="shrink-0 overflow-hidden rounded-[2px] text-[14px]" />
        </>
      )}
      {picked && <Check className="size-5 shrink-0 text-white" aria-hidden />}
    </button>
  );
});

/** The picked club's name in the player's language, once this file is here. */
export const pickedClubName = (club: Club, locale: Parameters<typeof clubName>[2]) => clubName(club, NAMES, locale);
