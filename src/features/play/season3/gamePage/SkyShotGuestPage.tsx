import Link from "next/link";
import { ChevronRight, Play } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { HowToPlay } from "@/features/marketing/public/HowToPlay";
import { PublicPageFrame } from "@/features/marketing/public/PublicCards";
import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { skyShotCopy } from "@/features/sky-shot/skyShot.copy";
import { KICKS_PER_DAY, KICK_SECONDS } from "@/features/sky-shot/skyShot.game";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { GameDetailPreview } from "../GameplayPreview";
import type { Season3Card } from "../season3Cards";
import { SkyShotDailyBoard } from "./SkyShotDailyBoard";

export function SkyShotGuestPage({ card }: { card: Season3Card }) {
  const { locale, t } = useLocale();
  const copy = skyShotCopy(locale);
  // The final rule describes a saved streak, available only to members.
  const guestRules = copy.lines(KICKS_PER_DAY, KICK_SECONDS).slice(0, -1);
  return (
    <PublicPageFrame>
      <div data-game-page={card.slug} className="pb-24 md:pb-8">
        <nav aria-label={t("playSeason3.gamePage.back")} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-white/55">
          <Link href={`/${locale}`} data-game-page-back className="hover:text-white">{t("home.statGames")}</Link>
          <ChevronRight aria-hidden className="size-3" />
          <span aria-current="page" className="text-white/85">{card.title}</span>
        </nav>
        <section data-game-page-hero className="mt-4 grid items-start gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:grid-rows-[auto_1fr]">
          <div>
            <h1 className="text-3xl font-black uppercase leading-tight md:text-5xl">{card.title}</h1>
            <p className="mt-4 text-base leading-relaxed text-white/80 md:text-lg">{card.description}</p>
            <p className="mt-3 text-sm font-semibold text-brand-yellow">{t("playSeason3.dailyChallenge")}</p>
            <Link href="/sky-shot" onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} className="mt-6 inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand-green px-8 text-base font-bold uppercase tracking-wide text-white hover:bg-brand-green-deep">
              <Play aria-hidden className="size-5" />{t("playSeason3.gamePage.daily")}
            </Link>
            <p className="mt-3 text-sm text-white/75">{t("playSeason3.gamePage.freePlay")}</p>
          </div>
          <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
            <GameDetailPreview slug={card.slug} />
            <section className="mt-6 rounded-2xl bg-brand-blue p-5">
              <h2 className="text-lg font-bold uppercase">{t("playSeason3.gamePage.board")}</h2>
              <p className="mt-2 text-sm text-white/85">{copy.guestPrompt}</p>
              <SignInLink placement="skyShot_detail" modeId="skyShot" returnTo="/sky-shot" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-brand-yellow px-6 text-sm font-bold uppercase tracking-wide text-black hover:bg-brand-yellow-deep">
                {t("welcome.signUpTab")}
              </SignInLink>
            </section>
            <SkyShotDailyBoard />
          </div>
          <div className="md:col-start-1 md:row-start-2">
            <HowToPlay title={t("playSeason3.gamePage.howTo")} steps={guestRules} />
          </div>
        </section>
      </div>
    </PublicPageFrame>
  );
}
