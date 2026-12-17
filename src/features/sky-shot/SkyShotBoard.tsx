import { useRouter } from "next/navigation";
import { profileHandle } from "@/lib/hooks/useProfileNavigation";
import { useLocale } from "@/contexts/LocaleContext";
import { BoardContext } from "@/features/leaderboard/components/BoardContext";
import { LeaderboardTable } from "@/features/leaderboard/components/LeaderboardTable";
import { UserRankStrip } from "@/features/leaderboard/components/UserRankStrip";
import { wordDailyCopy } from "@/features/wordgames/copy";
import { toEntry } from "@/features/wordgames/daily/wordBoardEntry";
import type { WordBoard } from "@/features/wordgames/daily/wordDaily.api";

interface Props {
  board: WordBoard | null;
  title: string;
  empty: string;
  players: (n: number) => string;
  fullWidth?: boolean;
  /** Another game's board on its game page: its own points unit and score text. */
  unit?: string;
  points?: (row: WordBoard["top"][number]) => string;
}

export function SkyShotBoard({ board, title, empty, players, fullWidth = false, unit: unitOverride, points }: Props) {
  const router = useRouter();
  const { locale } = useLocale();
  const unit = unitOverride ?? wordDailyCopy(locale).points;
  const me = board?.me;
  const entry = (row: WordBoard["top"][number]) => (points ? { ...toEntry(row, me?.userId), pointsText: points(row) } : toEntry(row, me?.userId));
  const entries = board?.top.slice(0, 10).map(entry) ?? [];
  const openProfile = (userId: string) => {
    const entry = entries.find(row => row.id === userId);
    if (entry?.id) router.push(`/profile/${profileHandle(entry.id, entry.username)}`);
  };
  const ahead = me && board?.top.find(row => row.rank === me.rank - 1);

  return (
    <section data-sky-shot-board aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between gap-3 pl-1">
        <h2 className="font-poppins text-[20px] font-bold tracking-[-0.01em] text-white md:text-[22px]">{title}</h2>
        {board && board.players > 0 && <span className="shrink-0 text-xs text-white/60">{players(board.players)}</span>}
      </div>
      {board && me && (
        <div className="mb-4 space-y-2" data-game-page-mine>
          <UserRankStrip userEntry={toEntry(me, me.userId)} pointsUnit={unit} hideTier />
          <BoardContext kind="global" value={null} pointsUnit={unit} standing={{
            rank: me.rank,
            total: board.players,
            nextTarget: ahead ? { rank: ahead.rank, username: ahead.username, gap: ahead.score - me.score + 1 } : null,
            topTenSlot: null,
            topTenGap: null,
          }} />
        </div>
      )}
      {board && (entries.length ? (
        <LeaderboardTable entries={entries} onEntryClick={openProfile} currentUserId={me?.userId} pointsLabel={unit} compact={!fullWidth} />
      ) : (
        <p className="rounded-[10px] border-2 border-white/10 px-4 py-8 text-center text-sm text-white/75">{empty}</p>
      ))}
    </section>
  );
}
