"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";

import { AvatarPreview } from "@/components/AvatarPreview";
import { useLocale } from "@/contexts/LocaleContext";
import { AvatarFullBody } from "@/features/zone-match/AvatarFullBody";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { CelebrationFigure } from "@/features/play-redesign/cosmetics/CosmeticsShop";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { playSfx, preloadSfx, type SoundName } from "@/lib/sounds/gameSounds";
import { LineIcon, TIER_COLOR, useLineText } from "./ChestContents";
import { useBuyer } from "./LinePreview";
import { usePackLook } from "./packLook";
import { ToxicFinale } from "@/features/store/toxic/ToxicFinale";
import { PackScene } from "./openings/PackRip";
import { Band, OwnedChip, ROOM, ballOf, highlights, shirtOf, slugOf } from "./openings/shared";
import type { ChestTier, ItemLine } from "./realMoney";
import { CollectButton, Shards, type RevealEntry } from "./Reveal";

const SOUNDS: SoundName[] = ["openingPackShake", "openingPackRip", "openingCardsBurst", "openingImpact", "openingRush", "openingCardFlip", "openingCoins", "openingDrumroll", "openingStar", "openingCrowdRoar", "openingFinale"];

/** A paid bundle, opened: one tap, then it plays by itself; at the end the buyer's player wears and uses what was bought. */
export function ChestOpening({ tier, name, entries, onClose }: { tier: ChestTier; name: string; entries: RevealEntry[]; onClose: () => void }) {
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;
  // The show turns over a handful of cards; the end has everything.
  const cards = useMemo(() => highlights(entries), [entries]);
  const slugs = useMemo(() => new Set(entries.map(({ line }) => slugOf(line))), [entries]);
  const [phase, setPhase] = useState<"sealed" | "playing" | "done">("sealed");
  const [tapped, setTapped] = useState(false);
  const finish = useCallback(() => setPhase("done"), []);
  const pictures = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog);

  // A buyer back from the payment page has nothing cached: the show starts once its pictures are here (4 s at most).
  useEffect(() => {
    if (!tapped || phase !== "sealed") return;
    const since = performance.now();
    const check = () => {
      const all = [...(pictures.current?.querySelectorAll("img") ?? [])];
      if (all.every((img) => img.complete) || performance.now() - since > 4000) setPhase("playing");
    };
    check();
    const timer = window.setInterval(check, 60);
    return () => window.clearInterval(timer);
  }, [tapped, phase]);

  useEffect(() => preloadSfx(...SOUNDS), []);

  return createPortal(
    <motion.div ref={dialog} tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={name}
      className="fixed inset-0 z-[100] overflow-x-hidden overflow-y-auto font-poppins text-white" style={{ backgroundColor: ROOM }}
      data-real-money-reveal={phase === "done" ? "chest-open" : phase === "playing" ? "chest-opening" : "chest-sealed"}>
      {phase === "done" ? tier === "toxic_cards" ? <ToxicFinale name={name} slugs={slugs} onClose={onClose} /> : <Finale tier={tier} name={name} entries={entries} reduce={reduce} onClose={onClose} /> : (
        <>
          <PackScene tier={tier} name={name} entries={cards} started={phase === "playing"} still={reduce} onDone={finish} />
          {phase === "sealed" && <Pictures ref={pictures} entries={cards} />}
          {phase === "sealed" ? (
            <button type="button" autoFocus onClick={() => (reduce ? setPhase("done") : setTapped(true))} className="absolute inset-0 z-[400] focus-visible:outline-none" data-chest-seal>
              <span className="sr-only">{name}</span>
              <span className="absolute inset-x-0 bottom-[6dvh] flex justify-center">
                <motion.span className="rounded-[14px] bg-brand-yellow px-7 py-3.5 text-[16px] font-bold text-black" animate={reduce ? {} : tapped ? { opacity: 0 } : { scale: [1, 1.05, 1] }} transition={tapped ? { duration: 0.15 } : { duration: 1.2, repeat: Infinity }}>{t("store.rm.tapToOpen")}</motion.span>
              </span>
            </button>
          ) : (
            <button type="button" autoFocus onClick={finish} className="absolute end-3 top-3 z-[400] h-11 rounded-[14px] bg-black/45 px-4 text-[14px] font-semibold hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60" data-reveal-skip>{t("crates.skip")}</button>
          )}
        </>
      )}
    </motion.div>,
    document.body,
  );
}

/** Everything the show will draw, loading unseen while it waits for the tap. */
function Pictures({ ref, entries }: { ref: React.Ref<HTMLDivElement>; entries: RevealEntry[] }) {
  const buyer = useBuyer();
  const shirt = shirtOf(entries.map((entry) => entry.line));
  return (
    <div ref={ref} className="pointer-events-none absolute left-0 top-0 h-40 overflow-hidden opacity-0" aria-hidden>
      <CoinIcon size={56} />
      {entries.map(({ line }) => <LineIcon key={slugOf(line)} line={line} size={56} />)}
      <AvatarFullBody customization={buyer} style={{ width: 60 }} />
      {shirt && <AvatarFullBody customization={{ ...buyer, jersey: shirt.itemId }} style={{ width: 60 }} />}
    </div>
  );
}

function Finale({ tier, name, entries, reduce, onClose }: { tier: ChestTier; name: string; entries: RevealEntry[]; reduce: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const text = useLineText();
  const buyer = useBuyer();
  const pack = usePackLook(tier);
  const { main } = pack ?? TIER_COLOR[tier];
  const lines = entries.map((entry) => entry.line);
  const shirt = shirtOf(lines);
  const ball = ballOf(lines);
  const celebration = lines.find((l) => l.kind === "cosmetic" && l.slot === "celebration") as ItemLine | undefined;
  const look = shirt ? { ...buyer, jersey: shirt.itemId } : buyer;
  useEffect(() => playSfx("openingFinale"), []);
  return (
    <div className="relative flex min-h-full flex-col items-center justify-center gap-5 overflow-hidden px-4 py-6" data-reveal-finale>
      <h2 className="relative text-center text-[26px] font-extrabold uppercase leading-tight md:text-[36px]">{name}</h2>
      <div className="relative h-[min(40dvh,360px)] w-full">
        {/* A club's shirt would vanish on its own colour. */}
        <Band color={pack ? pack.deep : main} edge={pack?.main} reduce={reduce} className="bottom-[8%] top-[26%]" />
        {!reduce && <Shards color={main} delay={0.35} />}
        <motion.div className="absolute inset-0 flex items-end justify-center [container-type:size]" style={{ originY: 1 }} initial={reduce ? false : { y: "40%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 16, delay: 0.15 }}>
          {celebration
            ? <CelebrationFigure id={celebration.itemId} playing={!reduce} customization={look} className="h-[88%]" />
            : <AvatarPreview customization={look} fullBody width="44cqh" />}
          {ball && (
            <motion.img src={ballImage(ball.itemId as BallStyle)} alt="" draggable={false} className="absolute bottom-[3%] left-[calc(50%+22cqh)] w-[17cqh]" initial={reduce ? false : { x: "60vw", rotate: 720 }} animate={{ x: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.35, ease: [0.2, 0.8, 0.2, 1] }} />
          )}
        </motion.div>
      </div>
      <ul className="relative flex max-w-3xl flex-wrap justify-center gap-2 sm:gap-3">
        {entries.map(({ line, convertedTo }, i) => (
          <motion.li key={slugOf(line)} initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 + i * 0.07, type: "spring", stiffness: 300, damping: 20 }}
            className="flex w-[106px] flex-col items-center gap-1.5 rounded-[14px] bg-white/[0.07] px-1 py-2 sm:w-[128px] sm:p-3" data-reveal-item={slugOf(line)}>
            <LineIcon line={line} size={56} />
            <span className="line-clamp-2 text-center text-[11px] font-semibold leading-tight sm:text-[12px]">{text(line).name}</span>
            {convertedTo !== undefined && <OwnedChip text={t("store.rm.owned", { count: convertedTo.toLocaleString() })} />}
          </motion.li>
        ))}
      </ul>
      <div className="relative"><CollectButton onClose={onClose} delay={reduce ? 0 : 0.6} /></div>
    </div>
  );
}
