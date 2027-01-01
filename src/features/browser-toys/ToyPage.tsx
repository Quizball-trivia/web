import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { HowToPlay } from "@/features/marketing/public/HowToPlay";
import { PublicCardGrid, PublicPageFrame } from "@/features/marketing/public/PublicCards";
import { JsonLd } from "@/features/marketing/publicGamePage";
import { buildLocalizedMetadata } from "@/lib/i18n/metadata";
import { BROWSER_TOYS, type BrowserToy } from "@/lib/seo/browser-toys";
import { findPublicGameByModeId } from "@/lib/seo/public-games";
import { SITE_URL } from "@/lib/seo/site";
import { buildPublicGameStructuredData } from "@/lib/seo/structured-data";
import { ToyCards } from "./ToyCards";

export interface ToyPageText { title: string; description: string; h1: string; intro: string; steps: readonly string[]; about: { title: string; text: readonly string[] } }

export function toyMetadata(toy: BrowserToy, text: ToyPageText, image: string): Metadata {
  const suffix = toy.path.slice(`/${toy.locale}`.length);
  // One language only: no hreflang to pages that do not exist.
  const base = buildLocalizedMetadata({ locale: toy.locale, path: suffix, paths: { [toy.locale]: suffix }, title: text.title, description: text.description });
  const images = [{ url: `${SITE_URL}${image}`, width: 1200, height: 630, alt: text.h1 }];
  return { ...base, openGraph: { ...base.openGraph, alternateLocale: [], images }, twitter: { ...base.twitter, images } };
}

/** The public page of a small game: the game first, then how it goes, then the way to our other games. */
export function ToyPage({ toy, text, game, next, related }: { toy: BrowserToy; text: ToyPageText; game: ReactNode; next: ReactNode; related: readonly string[] }) {
  const others = BROWSER_TOYS.filter((one) => one !== toy && one.locale === toy.locale);
  return (
    <PublicPageFrame>
      <JsonLd data={buildPublicGameStructuredData({ locale: toy.locale, path: toy.path, name: text.h1, description: text.description, homeLabel: "Futbol Oyunları", free: true, genre: ["Arcade", "Sports"] })} />
      <nav aria-label="Sayfa yolu" className="text-xs font-semibold text-white/70">
        <ol className="flex items-center gap-1">
          <li><Link href={`/${toy.locale}`} className="hover:text-white">Futbol Oyunları</Link></li>
          <li aria-hidden><ChevronRight className="size-3" /></li>
          <li className="text-white" aria-current="page">{toy.name}</li>
        </ol>
      </nav>
      <section className="mt-3 grid items-start gap-6 md:grid-cols-[1fr_1.1fr] md:grid-rows-[auto_1fr] md:gap-x-10">
        <div>
          <h1 className="text-balance text-3xl font-black leading-tight md:text-5xl">{text.h1}</h1>
          <p className="mt-3 text-base leading-relaxed text-white/70 md:text-lg">{text.intro}</p>
        </div>
        <div className="md:col-start-2 md:row-span-2 md:row-start-1">{game}</div>
        <div className="md:mt-2"><HowToPlay title="Nasıl oynanır?" steps={text.steps} /></div>
      </section>
      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-bold md:text-2xl">{text.about.title}</h2>
        {text.about.text.map((one) => <p key={one} className="mt-3 text-sm leading-relaxed text-white/70 md:text-base">{one}</p>)}
      </section>
      <div className="mt-8 max-w-md">{next}</div>
      <section className="mt-12">
        <h2 className="mb-4 text-xl font-bold md:text-2xl">Benzer oyunlar</h2>
        <ToyCards toys={others} />
        <div className="mt-4"><PublicCardGrid games={related.flatMap((id) => findPublicGameByModeId(id) ?? [])} locale={toy.locale} surface="public_game" /></div>
      </section>
    </PublicPageFrame>
  );
}
