import type { StageCue } from '@/features/stage/stageCue';
import type { FootballGridState } from '@/lib/realtime/socket.types';

type Snapshot = Pick<FootballGridState, 'phase' | 'turnNumber' | 'claims' | 'currentPlayerUserId' | 'winnerUserId'>;

// Each match mounts a fresh stage. Only animate consecutive server turns, never replay a resumed board.
export function gridStageCues(
  prev: Snapshot | null,
  next: Snapshot,
  me: string,
  cue: StageCue,
  targetFor: (cell: number) => { x: number; y: number } | null,
) {
  const seat = (id: string | null) => id === null ? null : id === me ? 0 : 1;
  if (!prev && !next.claims.length) cue.onIntro();
  cue.onTurn(next.phase === 'turn' ? seat(next.currentPlayerUserId) : null);
  if (next.phase === 'terminal') {
    // The result opens before a full kick would land. Celebrate on the winning line instead.
    if (prev && prev.phase !== 'terminal') cue.onWin(seat(next.winnerUserId));
    return;
  }
  if (prev?.phase !== 'turn' || next.phase !== 'turn' || next.turnNumber !== prev.turnNumber + 1) return;
  const actor = seat(prev.currentPlayerUserId);
  if (actor === null) return;
  if (next.claims.length === prev.claims.length) {
    cue.onMiss(actor);
    return;
  }
  const claim = next.claims.find((c) => c.claimantUserId === prev.currentPlayerUserId &&
    !prev.claims.some((old) => old.cellIndex === c.cellIndex));
  if (!claim) return;
  const target = targetFor(claim.cellIndex);
  if (target) cue.onKick(actor, target);
  else cue.onCorrect(actor);
}
