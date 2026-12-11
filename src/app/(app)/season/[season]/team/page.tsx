"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useSeasonTeam } from "@/lib/queries/seasonRecap.queries";
import { useAuthStore } from "@/stores/auth.store";
import { TotsPitch } from "@/features/awards/season2/Season2Lab";
import { packFromTeam } from "@/features/awards/season2/fromApi";
import { useSeasonText } from "@/features/awards/season2/copy";

/** Team of the Season (signed-in players): every game a place on the pitch, the bench and the manager. */
export default function SeasonTeamPage({ params }: { params: Promise<{ season: string }> }) {
  const { season: raw } = use(params);
  const season = Number(raw);
  const me = useAuthStore((s) => (s.status === "authenticated" ? s.user?.nickname ?? null : null));
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const { data, isLoading, isError } = useSeasonTeam(Number.isInteger(season) ? season : 0);
  const T = useSeasonText();
  const pack = data ? packFromTeam(data, T) : null;
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-4 font-poppins text-white">
      <Link href="/leaderboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-white/60 hover:text-white">
        <ArrowLeft className="size-4" /> {T.c.team.back}
      </Link>
      <h1 className="text-2xl font-black">{T.f(T.c.team.title, { season: raw })}</h1>
      <p className="mt-1 max-w-xl text-sm text-white/60">{T.c.team.intro}</p>
      <div className="mt-6 flex justify-center">
        {!signedIn ? (
          <p className="text-sm text-white/60">{T.c.team.signIn}</p>
        ) : isLoading ? (
          <Loader2 className="size-6 animate-spin text-white/50" />
        ) : isError || !pack ? (
          <p className="text-sm text-white/60">{T.c.team.notOut}</p>
        ) : (
          <TotsPitch pack={pack} you={me ?? undefined} />
        )}
      </div>
    </div>
  );
}
