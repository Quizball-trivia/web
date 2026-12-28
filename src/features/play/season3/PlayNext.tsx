"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/contexts/LocaleContext";
import { trackPlayCardClicked } from "@/lib/analytics/game-events";
import { guestCardHref } from "@/lib/seo/public-game-links";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { ONLINE_HREF } from "./gamePage/gameActions";
import { GAME_TITLE_KEY, ranked, RANKED_POSTER } from "./redesign/art";

/** The three ranked games, one tap away: under a finished daily and on an empty Events tab. */
export function PlayNext({ title, className }: { title?: string; className?: string }) {
  const { t, locale } = useLocale();
  const member = useAuthStore((state) => state.status === "authenticated");
  return (
    <nav aria-label={title ?? t("playSeason3.playNext")} className={className} data-play-next>
      <p className="mb-2 text-start text-sm font-black text-white" style={{ fontFamily: "'Poppins', sans-serif" }}>{title ?? t("playSeason3.playNext")}</p>
      <ul className="grid grid-cols-3 gap-2">
        {ranked.map((game) => {
          const poster = RANKED_POSTER[game.slug];
          // A visitor lands on the game's own page, as from the Play page's cards.
          const href = member ? ONLINE_HREF[game.slug] : guestCardHref({ slug: game.slug }, locale) ?? `/${locale}`;
          return (
            <li key={game.slug}>
              <Link href={href} prefetch={false} data-play-next-game={game.slug}
                onClick={() => {
                  trackPlayCardClicked({ slug: game.slug, group: "other", destination: member ? "quick_play" : "public_page" });
                  storage.set(STORAGE_KEYS.LOCALE, locale);
                }}
                className={cn("block overflow-hidden rounded-2xl text-center transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-yellow")}
                style={{ backgroundColor: poster.paper, color: poster.ink }}>
                <Image unoptimized src={poster.src} width={192} height={128} alt="" className="aspect-[3/2] w-full object-cover" />
                <span className="block px-1 pb-2 pt-1 text-xs font-black uppercase leading-tight">{t(GAME_TITLE_KEY[game.slug as keyof typeof GAME_TITLE_KEY])}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
