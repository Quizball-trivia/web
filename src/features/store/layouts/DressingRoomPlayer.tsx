import Image from "next/image";
import { AvatarPreview } from "@/components/AvatarPreview";
import { useMatchTimeOfDay } from "@/features/stadium/timeOfDay";
import { useHomeStadium } from "@/features/stadiums/ProfileStadiumBackdrop";
import { StadiumPicture } from "@/features/stadiums/StadiumPicture";
import { useMatchBallImage } from "@/features/zone-match/zoneMatch.ballSkin";
import type { AvatarCustomization } from "@/types/game";
import css from "./dressingRoom.module.css";

interface Props {
  customization: AvatarCustomization;
  present: ReadonlySet<string>;
  titleOf: (id: string) => string;
  onSelect: (id: string) => void;
}

// Bounds follow AvatarFigure's 744 × 1520 canvas, including the space above the head.
const targets = [
  ["hair", "12% 22% 64%"],
  ["jerseys", "36% 11% 40%"],
  ["shorts", "60% 23% 26%"],
  ["socks", "74% 23% 13%"],
  ["boots", "87% 19% 0"],
  ["balls", "81% -18% -2% 81%"],
] as const;

export function DressingRoomPlayer({ customization, present, titleOf, onSelect }: Props) {
  const stadium = useHomeStadium(true, null) ?? "local";
  const ball = useMatchBallImage();
  const night = useMatchTimeOfDay() !== "day";
  const shortcut = (id: string, inset: string) => present.has(id) && (
    <button key={id} type="button" className={css.shortcut} style={{ inset }}
      aria-label={titleOf(id)} title={titleOf(id)} data-player-section={id} onClick={() => onSelect(id)} />
  );
  return (
    <div className={css.ground} data-store-ground={stadium}>
      <StadiumPicture id={stadium} night={night} />
      <div className={css.pitch} />
      {shortcut("stadiums", "0")}
      <div className={css.player}>
        <AvatarPreview customization={customization} width="100%" fullBody />
        <Image unoptimized src={ball} alt="" width={40} height={40} className={css.ball} />
        {targets.map(([id, inset]) => shortcut(id, inset))}
      </div>
    </div>
  );
}
