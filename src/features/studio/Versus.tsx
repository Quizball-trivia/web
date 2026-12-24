"use client";

import { DuelStakes } from "@/features/showdown/useDuelStakes";
import { ShowdownV2 } from "@/features/showdown/ShowdownV2";
import { useSeatLoadout } from "@/features/showdown/seatLoadout";
import type { AvatarCustomization } from "@/types/game";
import { tierFromRp } from "@/utils/rankedTier";

const YOU: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };
const RIVAL: AvatarCustomization = { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_boy_basic" };
const nothing = () => undefined;

/** The versus screen of a ranked match (showdown/MatchShowdown), with the ranks that a server would send. */
export function Versus({ game, you = "Tano Nube", rival = "Rival Inventado" }: { game: string; you?: string; rival?: string }) {
  const [yourTier, rivalTier] = [tierFromRp(1240), tierFromRp(1185)];
  const yours = useSeatLoadout({ customization: YOU, tier: yourTier });
  const theirs = useSeatLoadout({ customization: RIVAL, tier: rivalTier });
  return (
    <ShowdownV2 design="f" matchType="ranked" gameMode={game} onComplete={nothing} stakes={<DuelStakes deltas={{ win: 15, draw: 1, loss: -13 }} />}
      playerUsername={you} playerAvatar="avatar-1" playerLoadout={yours}
      playerInfo={{ username: you, avatar: "avatar-1", avatarCustomization: YOU, rankPoints: 1240, tier: yourTier, countryCode: "ge", favoriteClub: "arsenal", recentForm: ["W", "W", "L"], pingMs: 42 }}
      opponentUsername={rival} opponentAvatar="avatar-1" opponentLoadout={theirs}
      opponentInfo={{ username: rival, avatar: "avatar-1", avatarCustomization: RIVAL, rankPoints: 1185, tier: rivalTier, countryCode: "es", favoriteClub: "liverpool", recentForm: ["L", "W", "D"], pingMs: 57 }} />
  );
}
