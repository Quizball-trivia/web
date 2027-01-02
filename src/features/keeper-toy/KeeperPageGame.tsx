"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { NextGame } from "@/features/browser-toys/NextGame";
import { ToyPoster } from "@/features/browser-toys/ToyPoster";
import { KEEPER_TOY } from "@/lib/seo/browser-toys";
import { quizBonus } from "@/features/browser-toys/bonus";
import { KEEPER_TR } from "./keeperCopy";

/** Fetched only when somebody presses Play. */
const KeeperToy = dynamic(() => import("./KeeperToy").then((m) => m.KeeperToy), { ssr: false });
/** The big clubs' own quizzes stay out: no fan wants to be asked about the rival. */
const TOPICS = { "super-lig": "Süper Lig", "turkey-national-team": "Türkiye Millî Takımı" }, SPARE = { "la-liga": "La Liga" };

export interface MatchLink { guest: string | null; member: string }
/** The goalkeeper game on its public page. */
export function KeeperPageGame({ match }: { match: MatchLink }) {
  const [bonus] = useState(() => quizBonus(TOPICS, SPARE, KEEPER_TOY.locale));
  return (
    <ToyPoster modeId={KEEPER_TOY.modeId} locale={KEEPER_TOY.locale} art="/assets/keeper-toy/poster.webp" play="Oyna" note="45 saniye · Ücretsiz · Hesap gerekmez" close="Oyundan çık">
      <KeeperToy copy={KEEPER_TR} bonus={bonus} next={<KeeperNext match={match} />} />
    </ToyPoster>
  );
}
export function KeeperNext({ match }: { match: MatchLink }) {
  return <NextGame line="Peki futbol bilgin nasıl?" button="1v1 maça çık" note={match.guest ? "Hesap gerekmez, hemen başlar" : "Ücretsiz hesapla oyna"} modeId={KEEPER_TOY.modeId} locale={KEEPER_TOY.locale} to={{ match }} />;
}
