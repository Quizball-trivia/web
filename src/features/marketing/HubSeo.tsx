import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { campaignPublicSlug } from "@/features/campaign-quiz/campaignQuiz.routes";
import type { Locale } from "@/lib/i18n/locale";
import { HOME_COPY } from "@/lib/seo/home-copy";
import { campaignLocaleOf, dailyCollectionPath, quizHubHref } from "@/lib/seo/public-games";
import { ToyCards } from "@/features/browser-toys/ToyCards";
import { BROWSER_TOYS } from "@/lib/seo/browser-toys";
import { isSeoPageLocale } from "@/lib/seo/game-pages";
import { SignInLink } from "./public/PublicLinks";
import { DOWNLOAD_COPY, GOOGLE_PLAY_URL, downloadPath } from "@/lib/seo/app-download";

const h2 = "font-poppins text-balance text-lg font-bold md:text-xl";
const pill = "inline-block rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-white";

/** Server-rendered heading block above the ranked hero on the guest hub (the page's only H1). */
export function HubIntro({ locale }: { locale: Locale }) {
  const copy = HOME_COPY[locale];
  return (
    <section className="max-w-5xl pt-8 text-left font-poppins text-white md:pt-12">
      <h1 className="text-balance text-2xl font-black leading-tight md:text-3xl">{copy.h1}</h1>
      <p className="mt-3 max-w-3xl text-pretty text-sm leading-relaxed text-white/70 md:text-base">{copy.intro}</p>
      <p className="mt-2 max-w-3xl text-pretty text-xs font-semibold text-brand-yellow md:text-sm">{copy.accessLine}</p>
    </section>
  );
}

/** Server-rendered body under the game cards: daily link, why an account, quiz links, about, FAQ. */
export function HubBody({ locale }: { locale: Locale }) {
  const copy = HOME_COPY[locale];
  const quizLocale = campaignLocaleOf(locale);
  const toys = BROWSER_TOYS.filter((toy) => toy.locale === locale);
  return (
    <div className="max-w-3xl space-y-8 pt-8 text-left font-poppins text-white md:space-y-10 md:pt-10">
      <section>
        <h2 className={h2}>{copy.sections.daily}</h2>
        <p className="mt-1 text-pretty text-sm text-white/70">{copy.sections.dailyHint}</p>
        <Link href={dailyCollectionPath(isSeoPageLocale(locale) ? locale : "en")} prefetch={false} className="mt-2 inline-block text-sm font-bold text-brand-yellow hover:underline">{copy.sections.dailyAll}</Link>
      </section>

      {toys.length > 0 && (
        <section>
          <h2 className={`${h2} mb-3`}>Kısa oyunlar</h2>
          <ToyCards toys={toys} />
        </section>
      )}

      <section>
        <h2 className={h2}>{copy.sections.whyAccount}</h2>
        {copy.whyAccount.map((p) => <p key={p} className="mt-3 text-pretty text-sm leading-relaxed text-white/70 md:text-base">{p}</p>)}
        <SignInLink placement="home_why_account" className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand-yellow px-6 text-sm font-bold text-black hover:bg-brand-yellow-deep">{copy.nav.signIn}</SignInLink>
      </section>

      <section>
        <h2 className={h2}>{copy.sections.quizzes}</h2>
        <ul className="mt-3 flex flex-wrap gap-3">
          <li><Link href={quizHubHref(locale)} prefetch={false} className={pill}>{copy.quizLinks.hub}</Link></li>
          <li><Link href={`${quizHubHref(locale)}/${campaignPublicSlug("guess-the-player", quizLocale)}`} prefetch={false} className={pill}>{copy.quizLinks.guessPlayer}</Link></li>
          <li><Link href={`${quizHubHref(locale)}/${campaignPublicSlug("career-path", quizLocale)}`} prefetch={false} className={pill}>{copy.quizLinks.careerPath}</Link></li>
        </ul>
      </section>

      <section>
        <h2 className={h2}>{copy.about.title}</h2>
        <p className="mt-3 text-pretty text-sm leading-relaxed text-white/70 md:text-base">{copy.about.text}</p>
      </section>

      <section>
        <h2 className={h2}><Link href={downloadPath(locale)} prefetch={false} className="hover:text-brand-yellow">{DOWNLOAD_COPY[locale].homeCta}</Link></h2>
        <p className="mt-3 text-pretty text-sm leading-relaxed text-white/70">{DOWNLOAD_COPY[locale].description}</p>
        <p className="mt-2 text-sm text-white/70">{DOWNLOAD_COPY[locale].free}</p>
        <a href={GOOGLE_PLAY_URL} className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-brand-yellow px-5 py-2 text-sm font-bold text-black hover:bg-brand-yellow-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-yellow">{DOWNLOAD_COPY[locale].storeCta} →</a>
      </section>

      <section>
        <h2 className={h2}>{copy.sections.faq}</h2>
        {/* Native disclosure: answers stay in the server HTML (crawlable) and open without JavaScript. */}
        <div className="mt-4 divide-y divide-line">
          {copy.faq.map((item) => (
            <details key={item.q} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <ChevronDown className="size-4 shrink-0 text-white/70 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-white/70">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
