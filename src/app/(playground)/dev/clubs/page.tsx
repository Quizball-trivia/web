"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";

import { ClubShield } from "@/components/shared/ClubShield";
import { useLocale } from "@/contexts/LocaleContext";
import ClubSelect from "@/features/onboarding/ClubSelect";
import { OnboardingFlow } from "@/features/onboarding/OnboardingFlow";
import { StandingsBoard } from "@/features/leaderboard/components/StandingsBoard";
import { PreferencesCard } from "@/features/profile/season3/PreferencesCard";
import { selectableClubs } from "@/lib/fanClubs";
import { LOCALES, type Locale } from "@/lib/i18n/locale-config";
import { clubCountryName } from "@/features/onboarding/clubSearch";

/**
 * /dev/clubs: the sign-up. With ?geo=TR as a player in that country, and one of:
 * ?list=1 only the club list, ?profile=1 the profile's club row and a fan table, ?shields=1 every shield we draw.
 */
export default function ClubsPlaygroundPage() {
  return <Suspense><ClubsPlayground /></Suspense>;
}

function ClubsPlayground() {
  const params = useSearchParams();
  const [club, setClub] = useState("");
  const [done, setDone] = useState<string | null>(null);
  if (params.has("profile")) return <ProfileAndTable geo={params.get("geo") ?? "TR"} />;
  if (params.has("shields")) return <Shields only={params.get("geo")} />;
  if (params.has("list")) {
    return (
      <div className="mx-auto min-h-dvh w-full max-w-lg bg-background p-5 text-white">
        <ClubSelect value={club} onChange={setClub} onClear={() => setClub("")} />
      </div>
    );
  }
  if (done) return <pre className="min-h-dvh whitespace-pre-wrap bg-black p-6 text-white">{done}</pre>;
  return <OnboardingFlow onComplete={(data) => setDone(JSON.stringify(data, null, 2))} />;
}

function Languages() {
  const { locale, setLocale } = useLocale();
  return (
    <div className="flex flex-wrap gap-1.5 pb-4">
      {LOCALES.map(({ code }) => (
        <button key={code} type="button" data-lang={code} onClick={() => setLocale(code as Locale)} className={`rounded-md px-2.5 py-1 font-poppins text-xs font-semibold uppercase ${code === locale ? "bg-white text-black" : "bg-white/10 text-white"}`}>{code}</button>
      ))}
    </div>
  );
}

/** Invented numbers and players; nothing is saved. */
function ProfileAndTable({ geo }: { geo: string }) {
  const clubs = useMemo(() => selectableClubs(null).filter((row) => row.countryCode === geo).slice(0, 12), [geo]);
  const [club, setClub] = useState<string | null>(clubs.at(-1)?.value ?? null);
  const mine = clubs.find((row) => row.value === club)?.id ?? null;
  const standings = clubs.map((row, i) => ({ key: row.id, rank: i + 1, score: 9400 - i * 610, players: 40 - i, topPlayer: { userId: `demo-${i}`, username: `ZORVIK_${i + 1}`, points: 1900 - i * 90 } }));
  return (
    <main className="mx-auto min-h-dvh w-full max-w-lg bg-background p-5 text-white">
      <Languages />
      <PreferencesCard country={geo.slice(0, 2)} favoriteClub={club} preferredLanguage={null} onClubChange={setClub} isUpdating={false} />
      <div className="pt-6 font-fun">
        <StandingsBoard kind="club" standings={standings as never} mine={mine} myStanding={null} myPoints={null} pointsUnit="RP" onOpenGroup={() => {}} />
      </div>
    </main>
  );
}

function Shields({ only }: { only: string | null }) {
  const { locale } = useLocale();
  const drawn = selectableClubs(null).filter((row) => row.shield && (!only || row.countryCode === only));
  const countries = [...new Set(drawn.map((row) => row.countryCode!))];
  return (
    <main className="min-h-dvh bg-background p-5 text-white">
      {countries.map((code) => (
        <section key={code} className="pb-5">
          <h2 className="pb-2 font-poppins text-sm font-semibold text-white/70">{clubCountryName(code, locale)}</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-x-2 gap-y-3">
            {drawn.filter((row) => row.countryCode === code).map((row) => (
              <li key={row.id} className="flex flex-col items-center gap-1 text-center font-poppins text-[11px] font-medium leading-tight text-white/80">
                <ClubShield {...row.shield!} className="size-8" />
                {row.value}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
