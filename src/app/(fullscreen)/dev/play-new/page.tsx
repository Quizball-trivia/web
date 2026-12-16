"use client";

import { notFound, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { FixedLocaleProvider } from "@/contexts/LocaleContext";
import { isSupportedLocale } from "@/lib/i18n/locale-config";

import { GAMES } from "@/features/play-redesign/fixtures";
import { FavContext, useFavState } from "@/features/play-redesign/InkFinder";
import { OpenGameContext } from "@/features/play-redesign/parts";
import { TablesView } from "@/features/play-redesign/TablesAndProfile";
import { CurrentProfile } from "@/features/play-redesign/v2/CurrentProfile";
import { GamePage } from "@/features/play-redesign/v2/GamePage";
import { PlayPage } from "@/features/play-redesign/v2/PlayPage";
import { BadgesPage } from "@/features/play-redesign/v2/Badges";
import { PROFILE_VERSIONS, ProfileNew } from "@/features/play-redesign/v2/ProfileNew";
import { SocialHub } from "@/features/play-redesign/v2/SocialHub";
import { Shell, type Page } from "@/features/play-redesign/v2/Shell";

const PAGES: Page[] = ["play", "game", "tables", "events", "social", "store", "profile"];

export default function PlayNewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Suspense><Prototype /></Suspense>;
}

function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 text-center lg:py-24">
      <h1 className="text-2xl uppercase text-white md:text-4xl" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600 }}>{title}</h1>
      <p className="mt-2 font-poppins text-sm text-white/50">Not part of this prototype. Same page as today.</p>
    </div>
  );
}

function Prototype() {
  const params = useSearchParams();
  const router = useRouter();
  const favState = useFavState();
  const raw = params.get("p") as Page | null;
  const page: Page = raw && PAGES.includes(raw) ? raw : "play";
  const lang = params.get("lang");
  const pv = params.get("pv") ?? "a";
  const game = GAMES.find((g) => g.slug === params.get("g")) ?? GAMES[0];

  const languageQuery = isSupportedLocale(lang) ? `&lang=${lang}` : "";
  const nav = (p: Page, slug?: string) => router.push(`/dev/play-new?p=${p}${slug ? `&g=${slug}` : ""}${languageQuery}`);
  const openGame = (slug: string) => nav("game", slug);

  const body =
    page === "game" ? <GamePage game={game} onBack={() => nav("play")} onTable={() => nav("tables", game.slug)} />
    : page === "tables" ? <div className="mx-auto max-w-5xl lg:px-2 lg:pt-4"><TablesView key={params.get("g") ?? "first"} switcher="strip" initialSlug={params.get("g") ?? undefined} /></div>
    : page === "profile" && params.get("tab") === "badges" ? <BadgesPage onBack={() => router.push(`/dev/play-new?p=profile&pv=${pv}`)} />
    : page === "profile" ? (
      <>
        <div className="mx-auto flex max-w-6xl flex-wrap gap-1.5 px-4 pt-2 md:px-6 lg:pt-4">
          {PROFILE_VERSIONS.map((v) => (
            <button key={v.id} type="button" onClick={() => router.replace(`/dev/play-new?p=profile&pv=${v.id}`)}
              className={`h-8 rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide ${pv === v.id ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/60"}`}>{v.label}</button>
          ))}
        </div>
        {pv === "now" ? <CurrentProfile /> : <ProfileNew version={pv} onBadges={() => router.push(`/dev/play-new?p=profile&pv=${pv}&tab=badges`)} />}
      </>
    )
    : page === "events" ? <Placeholder title="Events" />
    : page === "social" ? <SocialHub key="social" />
    : page === "store" ? <Placeholder title="Store" />
    : <SocialHub><PlayPage /></SocialHub>;

  return (
    <FavContext.Provider value={favState}>
      <OpenGameContext.Provider value={openGame}>
        <Shell page={page} go={(p) => nav(p)}>
          {isSupportedLocale(lang) ? <FixedLocaleProvider locale={lang}>{body}</FixedLocaleProvider> : body}
        </Shell>
      </OpenGameContext.Provider>
    </FavContext.Provider>
  );
}
