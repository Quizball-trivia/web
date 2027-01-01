"use client";

import dynamic from "next/dynamic";
import { NextGame } from "@/features/browser-toys/NextGame";
import { ToyPoster } from "@/features/browser-toys/ToyPoster";
import { CAREER_WHEEL } from "@/lib/seo/browser-toys";
import { WHEEL_COPY_TR, WHEEL_TR } from "./wheel.tr";
import { WheelPoster } from "./WheelPoster";

const CareerWheel = dynamic(() => import("./CareerWheel").then((m) => m.CareerWheel), { ssr: false });

export function WheelPageGame({ quiz }: { quiz: string }) {
  return (
    <ToyPoster modeId={CAREER_WHEEL.modeId} locale={CAREER_WHEEL.locale} art={<WheelPoster />} play="Çevir" note="8 çevirme · Ücretsiz · Hesap gerekmez" close="Oyundan çık" bar={CAREER_WHEEL.name}>
      <CareerWheel set={WHEEL_TR} copy={WHEEL_COPY_TR} next={<WheelNext quiz={quiz} />} />
    </ToyPoster>
  );
}
export function WheelNext({ quiz }: { quiz: string }) {
  return <NextGame line="Gerçek kariyerleri bilir misin?" button="Kariyerinden bul" note="10 soru, hesap gerekmez" modeId={CAREER_WHEEL.modeId} locale={CAREER_WHEEL.locale} to={{ page: quiz }} />;
}
