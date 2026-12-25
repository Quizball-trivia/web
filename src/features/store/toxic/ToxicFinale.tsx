"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { useQuizMatchItems } from "@/features/play-redesign/cosmetics/quizMatchItems";
import { CollectButton } from "@/features/store/coins/Reveal";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { FREE_DEFAULTS } from "@/features/zone-match/api/zoneItems";
import { playSfx } from "@/lib/sounds/gameSounds";
import { TOXIC, TOXIC_ITEMS, TOXIC_REEL, type ToxicItem } from "./catalog";
import { ToxicContents, useToxicText } from "./ToxicContents";
import { ToxicStage } from "./ToxicStage";

/**
 * The end of a Toxic Cards opening: everything it gave, playing on the buyer's own player. A goal celebration is the
 * only thing left to choose, so it is chosen right here: the first one is on already (a player who had picked one of his
 * own keeps it until he taps another), the rest plays by itself.
 */
export function ToxicFinale({ name, slugs, onClose }: { name: string; slugs: ReadonlySet<string>; onClose: () => void }) {
  const { t } = useLocale();
  const buyer = useBuyer();
  const text = useToxicText();
  const { my, equip, ready, signedIn } = useQuizMatchItems();
  const given = useMemo(() => {
    const mine = TOXIC_ITEMS.filter((item) => slugs.has(item.slug));
    const best = (item: ToxicItem) => { const at = TOXIC_REEL.findIndex(({ art }) => art === item.id); return at < 0 ? TOXIC_REEL.length : at; };
    return [...mine].sort((a, b) => best(a) - best(b));
  }, [slugs]);
  const firstGoal = given.find((item) => item.kind === "goal");
  const [shown, setShown] = useState<ToxicItem | undefined>(firstGoal ?? given[0]);
  const [worn, setWorn] = useState<string | null>(null);
  const wear = async (item: ToxicItem) => { if (item.kind === "goal" && await equip("celebration", item.id)) setWorn(item.id); };
  const started = useRef(false);
  const dress = useEffectEvent(() => {
    if (started.current || !firstGoal || !ready || !signedIn) return;
    started.current = true;
    if (my.celebration === FREE_DEFAULTS.celebration) void wear(firstGoal);
  });
  useEffect(() => { dress(); }, [ready, signedIn]);
  useEffect(() => playSfx("openingFinale"), []);
  const on = given.find((item) => item.kind === "goal" && item.id === (worn ?? my.celebration));
  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 px-4 pb-28 pt-5" data-reveal-finale>
      <h2 className="text-center text-[26px] font-extrabold uppercase leading-tight md:text-[34px]" style={{ color: TOXIC.main }}>{name}</h2>
      {shown && (
        <div className="overflow-hidden rounded-[20px] border-[3px]" style={{ borderColor: TOXIC.main }}>
          <div className="h-[min(38dvh,360px)] w-full"><ToxicStage show={shown.kind === "emotes" ? { kind: "emotes", id: shown.id } : { kind: "art", id: shown.id }} customization={buyer} /></div>
          <p className="flex flex-wrap items-baseline gap-x-2 px-4 py-2.5 text-[16px] font-bold leading-tight">{text(shown).name}<span className="text-[13px] font-medium text-white/70">{text(shown).when}</span></p>
        </div>
      )}
      {firstGoal && (
        <p className="text-center text-[14px] font-semibold leading-snug text-white/90" role="status" data-toxic-equipped={on?.id ?? ""}>
          {on ? t("store.toxic.equippedNote", { name: text(on).name }) : t("store.toxic.choose")}
        </p>
      )}
      <ToxicContents slugs={slugs} shown={shown?.slug} picked={on?.slug} onPick={(item) => { setShown(item); void wear(item); }} />
      <div className="fixed inset-x-0 bottom-0 z-10 flex justify-center bg-gradient-to-t from-black via-black/90 to-transparent pb-[max(1rem,env(safe-area-inset-bottom))] pt-8"><CollectButton onClose={onClose} delay={0} /></div>
    </div>
  );
}
