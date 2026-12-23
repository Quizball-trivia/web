"use client";

/** Dev: the Daily Grid on an invented board, replayable (the real one can be played once a day). */

import { useMemo } from "react";
import { GridDailyGame } from "@/features/grid-daily/GridDailyGame";
import { DEMO_DAY, demoGridDaily } from "./gridDaily.demo";
import { useLocale } from "@/contexts/LocaleContext";
import { CONCEPT_GAME } from "@/lib/concept";
import type { StageTierChoice } from "@/features/stage/stageTier";
import type { Locale } from "@/lib/i18n/messages";

export function GridDailyDemo({ locale, tier }: { locale?: Locale; tier?: StageTierChoice }) {
  const { locale: mine } = useLocale();
  const api = useMemo(() => demoGridDaily(), []);
  return <GridDailyGame locale={locale ?? mine} initialDay={DEMO_DAY} api={api} tier={tier} onExit={() => (CONCEPT_GAME ? window.location.assign("/concept") : window.location.reload())} />;
}
