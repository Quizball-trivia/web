"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MINI_GAMES, MiniGameCard } from "@/features/mini-games/components/MiniGamesGrid";
import { useLocale } from "@/contexts/LocaleContext";

export default function MiniGamesPage() {
  const { t } = useLocale();
  return (
    <div className="min-h-screen font-fun">
      <div className="mx-auto max-w-[430px] px-4 py-6 md:max-w-6xl md:px-8 md:py-10">
        <div className="mb-5 md:mb-10">
          <div className="flex items-center gap-3 md:gap-4">
            <Link
              href="/play"
              aria-label={t("common.back")}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-line/50 text-white transition-colors hover:bg-line/80 md:size-11"
            >
              <ArrowLeft className="size-5 md:size-6" />
            </Link>
            <h1 className="font-poppins text-xl leading-[1.1] text-white md:text-4xl">
              {t("miniGames.hubTitle")}
            </h1>
          </div>
          <p className="mt-1.5 pl-12 text-xs font-black text-white/70 md:mt-2 md:pl-[60px] md:text-sm">
            {t("miniGames.hubSubtitle")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {MINI_GAMES.map((game, index) => (
            <MiniGameCard key={game.key} game={game} index={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
