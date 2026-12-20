"use client";

import Image from "next/image";
import Link from "next/link";
import { Flame, Shirt, ShoppingBag, Trophy } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { useLocale } from "@/contexts/LocaleContext";
import { CountryFlag } from "@/components/CountryFlag";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { useCardFrame } from "@/features/flair/useCardFrame";
import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { useRoad } from "@/features/season-road/useRoad";
import { useRewardsState } from "@/features/rewards/useRewards";
import { useRankGames } from "@/features/leaderboard/rankLayerBoards";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { usePublicProfile } from "@/lib/queries/users.queries";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useAuthStore } from "@/stores/auth.store";
import { isCardMoveId } from "@/features/card-animations/catalog";
import { ART, ranked } from "./art";
import { useModeRank } from "./useModeRank";
import s from "./PlayProfile.module.css";

function RankBadge({ slug, title, color, userId, games }: {
  slug: string; title: string; color: string; userId: string; games: readonly string[] | null;
}) {
  const { t, locale } = useLocale();
  const { rank, points } = useModeRank(slug, userId, games);
  const unit = slug === "auction" ? t("leaderboard.colAP") : t("leaderboard.colRP");
  return (
    <Link href={`/leaderboard?game=${slug}`} className={s.rank} style={{ "--c": color } as React.CSSProperties} data-profile-rank={slug}>
      <span className={s.cup} aria-hidden><Trophy size={14} strokeWidth={2.6} /></span>
      <span className={s.rankText}>
        <b>{rank ? "#" + (rank >= 10_000 ? new Intl.NumberFormat(locale, { notation: "compact" }).format(rank) : rank.toLocaleString(locale)) : "–"}</b>
        <small>{title}</small>
        {points != null && <em>{points.toLocaleString(locale)} {unit}</em>}
      </span>
    </Link>
  );
}

function LevelRing({ level, fraction }: { level: number; fraction: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <span className={s.ring}>
      <svg viewBox="0 0 52 52" width="52" height="52" aria-hidden>
        <circle cx="26" cy="26" r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="5" />
        <circle cx="26" cy="26" r={r} fill="none" stroke="#FFE500" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - fraction)} transform="rotate(-90 26 26)" />
      </svg>
      <b>{level}</b>
    </span>
  );
}

/**
 * The member's own card at the top of Play (owner 12-20, design "B2 compact centre stage"): the player in the centre on a
 * lit spot, ranks on the left, level, coins and streak on the right, Customise and Store in the corners.
 */
export function PlayProfile() {
  const { t, locale } = useLocale();
  const userId = useAuthStore((state) => state.user?.id);
  const country = useAuthStore((state) => state.user?.country);
  const { player } = usePlayer();
  const { data: rankedProfile } = useRankedProfile();
  const { data: profile } = usePublicProfile(userId);
  const ballId = useOwnedBall();
  const { road, progress } = useRoad();
  const { data: wallet } = useStoreWallet();
  const streak = useRewardsState()?.streak;
  const games = useRankGames();
  const tierLabel = useTierLabel();
  const tier = rankedProfile?.tier ?? "Academy";
  const customization = player.avatarCustomization || { base: player.avatar };
  const frame = useCardFrame({ customization, flairFrame: profile?.flair ? profile.flair.frame : undefined, tier });
  const move = profile?.cardAnimation;
  if (!userId) return null;
  const level = road?.level ?? player.level;
  const coins = wallet?.coins ?? 0;
  // Max level: a full ring; no Road data yet: an empty one.
  const fraction = !progress ? 0 : progress.nextLevel ? Math.max(0, Math.min(1, progress.nextLevel.fraction)) : 1;
  const ranks = ranked.map((game) => (
    <RankBadge key={game.slug} slug={game.slug} title={game.title} color={game.color} userId={userId} games={games} />
  ));
  return (
    <section className={s.stage} aria-label={t("playProfile.label")} data-play-profile>
      <span className={s.pitch} aria-hidden />
      <div className={s.ranks}>{ranks}</div>
      <Link href="/profile" className={s.player} aria-label={t("playProfile.openProfile", { name: player.username })}>
        <span className={s.spot} aria-hidden />
        <RankFrameCard
          tier={tier}
          portrait
          ballId={ballId}
          tierLabel={tierLabel(tier)}
          rewardFrame
          flairFrame={frame}
          customization={customization}
          animation={move && isCardMoveId(move) ? move : null}
          className={s.card}
          sizes="(min-width: 768px) 150px, 112px"
        />
        <span className={s.name}>{country && <CountryFlag code={country} className={s.flag} />}{player.username}</span>
      </Link>
      <div className={s.stats}>
        <Link href="/store/road" className={s.level} data-profile-level={level}>
          <LevelRing level={level} fraction={fraction} />
          <span>
            <small>{t("playProfile.level")}</small>
            {progress?.nextLevel && <em>{t("playProfile.xpLeft", { n: progress.nextLevel.xpLeft.toLocaleString(locale) })}</em>}
          </span>
        </Link>
        <Link href="/store#coins" className={s.coins}>
          <Image unoptimized width={20} height={20} src={ART + "coin.png"} alt="" />
          <b>{coins >= 100_000 ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(coins) : coins.toLocaleString(locale)}</b>
        </Link>
        {!!streak?.days && (
          <span className={s.streak} title={t("playSeason3.streak", { count: streak.days })}>
            <Flame size={15} fill="currentColor" aria-hidden />
            <span aria-hidden>{streak.days}</span>
            <span className="sr-only">{t("playSeason3.streak", { count: streak.days })}</span>
          </span>
        )}
      </div>
      <Link href="/profile" className={s.customise}><Shirt size={16} aria-hidden /><span>{t("playProfile.customise")}</span></Link>
      <Link href="/store" className={s.store}><ShoppingBag size={16} aria-hidden /><span>{t("playProfile.store")}</span></Link>
    </section>
  );
}
