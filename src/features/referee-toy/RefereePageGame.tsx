"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { quizBonus } from "@/features/browser-toys/bonus";
import { NextGame } from "@/features/browser-toys/NextGame";
import { ToyPoster } from "@/features/browser-toys/ToyPoster";
import type { MatchLink } from "@/features/keeper-toy/KeeperPageGame";
import { REFEREE_TOY } from "@/lib/seo/browser-toys";
import { REFEREE_TR } from "./refereeCopy";

/** Fetched only when somebody presses Play. */
const RefereeToy = dynamic(() => import("./RefereeToy").then((m) => m.RefereeToy), { ssr: false });
const TOPICS = { "super-lig": "Süper Lig", "turkey-national-team": "Türkiye Millî Takımı" }, SPARE = { "la-liga": "La Liga" };

/** The referee game on its public page. */
export function RefereePageGame({ match }: { match: MatchLink }) {
  const [bonus] = useState(() => quizBonus(TOPICS, SPARE, REFEREE_TOY.locale));
  return (
    <ToyPoster modeId={REFEREE_TOY.modeId} locale={REFEREE_TOY.locale} art="/assets/referee-toy/poster.webp" play="Oyna" note="10 pozisyon · Ücretsiz · Hesap gerekmez" close="Oyundan çık" bar="Hakem Oyunu" wide>
      <RefereeToy copy={REFEREE_TR} bonus={bonus} next={<RefereeNext match={match} />} />
    </ToyPoster>
  );
}
export function RefereeNext({ match }: { match: MatchLink }) {
  return <NextGame line="Peki futbol bilgin nasıl?" button="1v1 maça çık" note={match.guest ? "Hesap gerekmez, hemen başlar" : "Ücretsiz hesapla oyna"} modeId={REFEREE_TOY.modeId} locale={REFEREE_TOY.locale} to={{ match }} />;
}
