"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { quizBonus } from "@/features/browser-toys/bonus";
import { NextGame } from "@/features/browser-toys/NextGame";
import { ToyPoster } from "@/features/browser-toys/ToyPoster";
import type { MatchLink } from "@/features/keeper-toy/KeeperPageGame";
import { HEAD_TOY } from "@/lib/seo/browser-toys";
import { HEAD_TR } from "./headCopy";

/** Fetched only when somebody presses Play. */
const HeadToy = dynamic(() => import("./HeadToy").then((m) => m.HeadToy), { ssr: false });
const TOPICS = { "super-lig": "Süper Lig", "turkey-national-team": "Türkiye Millî Takımı" }, SPARE = { "la-liga": "La Liga" };

/** Head football on its public page. */
export function HeadPageGame({ match }: { match: MatchLink }) {
  const [bonus] = useState(() => quizBonus(TOPICS, SPARE, HEAD_TOY.locale));
  return (
    <ToyPoster modeId={HEAD_TOY.modeId} locale={HEAD_TOY.locale} art="/assets/head-toy/poster.webp" play="Oyna" note="1 veya 2 kişi · Ücretsiz · Hesap gerekmez" close="Oyundan çık" bar="Kafa Futbolu" wide>
      <HeadToy copy={HEAD_TR} bonus={bonus} next={<HeadNext match={match} />} />
    </ToyPoster>
  );
}
export function HeadNext({ match }: { match: MatchLink }) {
  return <NextGame line="Kafan futbola da çalışıyor mu?" button="1v1 maça çık" note={match.guest ? "Hesap gerekmez, hemen başlar" : "Ücretsiz hesapla oyna"} modeId={HEAD_TOY.modeId} locale={HEAD_TOY.locale} to={{ match }} />;
}
