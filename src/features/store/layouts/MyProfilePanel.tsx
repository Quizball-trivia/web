"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { FigureItemIcon } from "@/components/AvatarFigure";
import { CountryFlag } from "@/components/CountryFlag";
import { useLocale } from "@/contexts/LocaleContext";
import { useIdentityLoadout } from "@/features/flair/api";
import { useFlairCopy } from "@/features/flair/copy";
import { titleView } from "@/features/flair/display";
import { PlayerRank } from "@/features/flair/PlayerRank";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import { countryLabel } from "@/features/leaderboard/boards";
import { ClubMark } from "@/features/profile/season3/ClubMark";
import { useOwnBestRankState } from "@/features/profile/season3/useOwnBestRank";
import { RoadLevelLine } from "@/features/season-road/RoadLevelLine";
import { useHomeStadium } from "@/features/stadiums/ProfileStadiumBackdrop";
import { StadiumPhoto } from "@/features/stadiums/StadiumPhoto";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { LineIcon } from "@/features/store/coins/ChestContents";
import { lineEntry } from "@/features/store/coins/LinePreview";
import { isToxicLine } from "@/features/store/coins/realMoney";
import { useZoneLocker } from "@/features/zone-match/api/zoneItems";
import { useMatchBallImage } from "@/features/zone-match/zoneMatch.ballSkin";
import { useTierLabel } from "@/hooks/useTierLabel";
import { DEFAULT_KIT, KIT_PARTS, KIT_SLOTS, kitColors } from "@/lib/avatars/kit";
import { getAvatarPart, partOnSkin } from "@/lib/avatars/parts";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { DressingRoomPlayer } from "./DressingRoomPlayer";

interface Props {
  customization: AvatarCustomization;
  present: ReadonlySet<string>;
  titleOf: (id: string) => string;
  onSelect: (id: string) => void;
}

const Picture = ({ src }: { src: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a small static picture.
  <img src={src} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
);

const celebrationLine = (id: string) => ({ kind: "cosmetic", slot: "celebration", slug: `worn_${id}`, itemId: id, rarity: "common" }) as const;

/** The celebration on the player's own figure, small enough for its jumps; a Toxic Cards one is its still from the game. */
function Celebration({ id, owner }: { id: string; owner: AvatarCustomization }) {
  const line = celebrationLine(id);
  if (isToxicLine(line)) return <LineIcon line={line} size={56} />;
  return <span className="absolute inset-0 scale-[0.68]"><ItemThumb entry={lineEntry(line)} owner={owner} still /></span>;
}

/** Worn on the head and arms, each in a Store section of its own name: most players wear only some of them. */
const EXTRAS = ["facialHair", "glasses", "headwear", "earwear", "armwear", "wristwear", "facePaint"] as const;

/** What the player has on, one picture per slot; a slot with nothing in it is left out. */
function useWorn(look: AvatarCustomization, frame: string | null): { id: string; art: ReactNode; full?: boolean }[] {
  const ball = useMatchBallImage();
  const stadium = useHomeStadium(true, null) ?? "local";
  const { locker } = useZoneLocker();
  const celebration = locker?.enabled ? locker.equipped.celebration : null;
  const part = (id: string, worn: string | undefined) => {
    const asset = partOnSkin(getAvatarPart(worn), look.skin)?.asset;
    return asset ? [{ id, art: <Picture src={asset} /> }] : [];
  };
  return [
    ...part("hair", look.hair),
    ...EXTRAS.flatMap((slot) => part(slot, look[slot])),
    ...part("jerseys", look.jersey),
    ...KIT_SLOTS.map((slot) => ({
      id: slot,
      art: <FigureItemIcon garment={slot} colors={kitColors(slot, look[slot], look.jersey)} art={(KIT_PARTS.find((p) => p.id === look[slot]) ?? DEFAULT_KIT[slot]).art} className="size-full" />,
    })),
    ...(frame ? [{ id: "frames", full: true, art: <ItemThumb entry={lineEntry({ kind: "frame", slug: `worn_${frame}`, itemId: frame, rarity: "common" })} owner={look} still /> }] : []),
    { id: "balls", art: <Picture src={ball} /> },
    ...(celebration ? [{ id: isToxicLine(celebrationLine(celebration)) ? "toxic-celebrations" : "celebrations", full: true, art: <Celebration id={celebration} owner={look} /> }] : []),
    { id: "stadiums", full: true, art: <StadiumPhoto id={stadium} /> },
  ];
}

/**
 * The player's own profile beside the items (owner 12-31: it must read as "this is me now", not as one more card for
 * sale): who they are, themselves on their home stadium, their rank and level, and everything they have on. The head
 * opens the profile; each thing worn opens its section.
 */
export function MyProfilePanel({ customization, present, titleOf, onSelect }: Props) {
  const { t, locale } = useLocale();
  const tierLabel = useTierLabel();
  const { copy, locale: copyLocale } = useFlairCopy();
  const user = useAuthStore((s) => s.user);
  const { best, known } = useOwnBestRankState();
  const { loadout } = useIdentityLoadout();
  const title = loadout?.title.equipped;
  const worn = useWorn(customization, loadout?.frame.equipped?.item ?? null);
  return (
    <section aria-label={t("playProfile.label")} className="overflow-hidden rounded-xl bg-raised font-poppins text-white" data-store-profile>
      <Link href="/profile" className="block px-4 pb-3 pt-3.5 transition-colors hover:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white" data-store-profile-link>
        <span className="flex items-center justify-between text-xs font-semibold text-white/70">{t("playProfile.label")}<ChevronRight aria-hidden className="size-4 rtl:rotate-180" /></span>
        {user?.nickname && <span className="block truncate text-xl font-bold leading-tight">{user.nickname}</span>}
        {title && <span className="mt-1 block"><PlayerTitle title={titleView(title, copy, copyLocale)} size="md" /></span>}
        {(user?.country || user?.favorite_club) && (
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-white/70">
            {user.country && <span className="inline-flex items-center gap-1.5"><CountryFlag code={user.country} className="h-3 w-[18px] overflow-hidden rounded-[2px]" />{countryLabel(user.country, locale)}</span>}
            {user.favorite_club && <ClubMark club={user.favorite_club} />}
          </span>
        )}
      </Link>
      <DressingRoomPlayer customization={customization} present={present} titleOf={titleOf} onSelect={onSelect} />
      <div className="space-y-3 p-4 pt-3">
        {best ? <PlayerRank tier={best.tier} label={tierLabel(best.tier)} rp={`${best.rp.toLocaleString(locale)} ${t("leaderboard.colRP")}`} /> : known && user && <p className="text-sm font-bold text-white/70">{t("profileScreen.unranked")}</p>}
        <RoadLevelLine />
        <div>
          <h2 className="mb-2 text-xs font-semibold text-white/70">{t("store.dressingRoom.wearing")}</h2>
          <ul className={`grid gap-1.5 ${worn.length > 8 ? "grid-cols-5" : "grid-cols-4"}`}>
            {worn.map(({ id, art, full }) => (
              <li key={id}>
                {/* A light tile, so dark hair and boots read on it. */}
                <button type="button" disabled={!present.has(id)} onClick={() => onSelect(id)} aria-label={titleOf(id)} title={titleOf(id)} data-worn={id}
                  className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${full ? "" : "p-1.5"}`} style={{ background: "#c9d6ea" }}>
                  {art}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
