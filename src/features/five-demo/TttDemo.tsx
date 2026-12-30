'use client';

/** Dev: Tic Tac Toe's goal wall against a scripted rival (the lab's rules and invented footballers), no server. */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { FOOTBALL_GRID_COPY, FootballGridTurnPanel, GridHud, GridResultHero, MatchBoard, completionTitle, type GridEvent, type GridVerdict } from '@/features/football-grid/FootballGridFlowScreen';
import { GRID_FEEDBACK_COPY, fillFeedback } from '@/features/football-grid/gridFeedback.copy';
import { GRID_WALL_WIN_HOLD_MS } from '@/features/football-grid/stage/gridWall';
import { GridWallStage, type GridMiss } from '@/features/football-grid/stage/GridWallStage';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { claimedPlayerName } from '@/lib/football-grid/playerName';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import type { StageTierChoice } from '@/features/stage/stageTier';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { useStageLab } from '@/features/stage/lab/stageLab';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { useDevMoments } from '@/features/zone-match/dark-arts/devMoments';
import { TTT_LOOKS, TTT_RIVAL, footballerFace } from '@/features/ttt-3d/ttt3d.fixtures';
import { SELF_ID, RIVAL_INFO, gridSeries, gridState, rosterOf, userOf } from '@/features/ttt-3d/ttt3d.grid';
import type { SceneEvent } from '@/features/ttt-3d/ttt3d.game';
import { useTttGame, type TttDemo as Autopilot } from '@/features/ttt-3d/useTttGame';

const TIMING = { introMs: 2_600, claimLockMs: KICK_LAND_MS + 400, missLockMs: KICK_LAND_MS + 500, nextBoardMs: 1_600 };

export function TttDemo({ auto, tier, reduced, rivalName = TTT_RIVAL.name }: { auto: Autopilot; tier: StageTierChoice; reduced: boolean; rivalName?: string }) {
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale] ?? FOOTBALL_GRID_COPY.en;
  const mine = useMyLoadout(TTT_LOOKS[0].look);
  const moments = useDevMoments();
  const labRival = useStageLab()?.rival;
  const { state, act, live } = useTttGame(auto, TIMING, false, false);
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  // eslint-disable-next-line react-hooks/purity -- dev page: the mock match is read at the moment it changes
  const grid = useMemo(() => ({ ...gridState(state, live ? Math.max(performance.now(), state.lockedUntil) : performance.now()), matchId: `demo-${state.round}` }), [state, live]);
  const left = live ? gridState(state, Math.max(now, state.lockedUntil)).turnRemainingMs ?? 0 : grid.settings?.turnMs ?? 0;
  const fb = GRID_FEEDBACK_COPY[locale] ?? GRID_FEEDBACK_COPY.en;
  const missed = [...(state.events as SceneEvent[])].reverse().find((e) => e.kind === 'miss') as { id: number; by: 'you' | 'rival'; cell?: number; name?: string | null; typed?: string } | undefined;
  const missId = missed?.id ?? null;
  const missBy = missed?.by;
  const missCell = missed?.cell ?? null;
  // The rival's miss names the footballer the game knows; your own shows what you typed.
  const missName = missed ? (missed.by === 'you' ? missed.typed ?? null : missed.name ?? null) : null;
  // A refused footballer who is already on the board: the wall says so and, for your own answer, rings his square.
  const usedNote = state.note?.code === 'used' && state.note.by === missBy ? state.note : null;
  const usedAt = usedNote ? (usedNote.by === 'you' ? state.cells.findIndex((c) => !!c && usedNote.text.startsWith(c.name)) : -1) : null;
  const miss = useMemo<GridMiss | null>(
    // The key starts with the board's id, as a live match's does: the wall drops a struck-through name with its board.
    () => (missId !== null && missBy ? { key: `demo-${state.round}:${missId}`, userId: userOf(missBy), cell: missCell, ...(usedAt !== null ? { used: { cell: usedAt >= 0 ? usedAt : null } } : { name: missName }) } : null),
    [missId, missBy, missCell, usedAt, missName, state.round],
  );
  const [picked, setPicked] = useState<{ cell: number; turn: number } | null>(null);
  // What is typed stays with its square for the board, as in a live match.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draftKey = picked ? `${state.round}:${picked.cell}` : null;
  const answer = draftKey ? drafts[draftKey] ?? '' : '';
  const setAnswer = (text: string) => { if (draftKey) setDrafts((current) => ({ ...current, [draftKey]: text })); };
  const [closedVerdict, setClosedVerdict] = useState<string | null>(null);
  const mineToPlay = live && state.turn === 'you' && !auto;
  const selected = mineToPlay && picked?.turn === state.turnNumber && !state.cells[picked.cell] ? picked.cell : null;
  const roster = useMemo(() => rosterOf(), []);
  const over = state.status === 'won' || state.status === 'drawn';
  const [result, setResult] = useState(false);
  useEffect(() => {
    setResult(false);
    if (!over) return;
    const id = window.setTimeout(() => setResult(true), GRID_WALL_WIN_HOLD_MS + 1_500);
    return () => window.clearTimeout(id);
  }, [over, state.round]);
  useEffect(() => {
    if (!auto || !result) return;
    const id = window.setTimeout(() => act({ type: 'next' }), 3_000);
    return () => window.clearTimeout(id);
  }, [auto, result, act]);
  const send = (name: string) => {
    if (selected === null || !name.trim()) return;
    act({ type: 'answer', cell: selected, name });
    setPicked(null);
    if (draftKey) setDrafts((current) => ({ ...current, [draftKey]: '' }));
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send(answer); };
  // Your own refusal, said in the sheet; the rival's skip, timeout or miss, said in a line under the board.
  const note = state.note;
  const ownNote = note && note.by === 'you' && state.turn === 'rival' && ['unknown', 'wrong', 'used', 'timeout'].includes(note.code) ? note : null;
  const verdict: GridVerdict | null = ownNote && closedVerdict !== `${state.round}:${ownNote.at}` ? {
    key: `${state.round}:${ownNote.at}`,
    kind: ownNote.code === 'unknown' ? 'unknown_name' : ownNote.code === 'wrong' ? 'no_fit' : ownNote.code === 'used' ? 'already_used' : 'timeout',
    cell: missCell,
    text: ownNote.code === 'timeout' ? (missCell === null ? '' : drafts[`${state.round}:${missCell}`] ?? '') : missed?.typed ?? '',
    usedName: claimedPlayerName(grid.claims, usedAt, locale),
    usedCell: usedAt !== null && usedAt >= 0 ? usedAt : null,
  } : null;
  const rivalNote = note && note.by === 'rival' && state.turn === 'you' ? note : null;
  const event: GridEvent | null = rivalNote && ['skip', 'timeout', 'unknown', 'wrong', 'used'].includes(rivalNote.code) ? {
    key: `${state.round}:${rivalNote.at}`,
    tone: rivalNote.code === 'skip' || rivalNote.code === 'timeout' ? 'info' : 'bad',
    text: rivalNote.code === 'skip' ? fillFeedback(fb.rivalSkipped, { name: rivalName })
      : rivalNote.code === 'timeout' ? fillFeedback(fb.rivalTimedOut, { name: rivalName })
        : missName ? fillFeedback(fb.rivalTried, { name: rivalName, player: missName }) : fillFeedback(fb.rivalMissed, { name: rivalName }),
  } : null;
  const starts = { text: state.opener === 'you' ? fb.youStart : fillFeedback(fb.rivalStarts, { name: rivalName }), mine: state.opener === 'you' };
  const won = state.winner === 'you';
  const count = (by: 'you' | 'rival') => state.cells.filter((c) => c?.by === by).length;
  return (
    <GridWallStage
      state={grid}
      selfUserId={SELF_ID}
      locale={locale}
      tier={tier}
      reduced={reduced}
      theme={mine.theme}
      seats={[
        { name: copy.you, look: mine.look, items: { celebration: mine.celebration, ball: mine.ball, tifo: mine.tifo, moments } },
        { name: rivalName, look: TTT_RIVAL.look, items: { celebration: labRival?.celebration ?? 'samba', ball: (labRival?.ball ?? 'classicred') as BallStyle, tifo: labRival?.tifo ?? 'torch-wave', moments } },
      ]}
      selectedCell={selected}
      miss={miss}
      tense={live && left > 0 && left <= 5_000}
      header={
        <div className="mx-auto w-full max-w-[28rem] px-2">
          <GridHud state={grid} series={gridSeries(state)} selfUserId={SELF_ID} selfName={copy.you} selfCustomization={mine.look} opponent={{ ...RIVAL_INFO, username: rivalName }} remaining={left} isMyTurn={grid.currentPlayerUserId === SELF_ID} copy={copy}
            pendingCommand={false} myOfferPending={state.draw.pending === 'you'} onSkip={() => act({ type: 'skip' })} onOfferDraw={() => act({ type: 'requestDraw' })}
            skipConfirmKey={auto ? null : 'ttt-demo'} />
        </div>
      }
      board={(shown) => (
        <MatchBoard key={state.round} state={shown} selfUserId={SELF_ID} locale={locale} selectedCell={selected} selectableCells={mineToPlay ? null : []}
          onSelect={(cell) => setPicked({ cell, turn: state.turnNumber })}
          renderPortrait={(c) => <AvatarDisplay customization={footballerFace(c.displayName ?? c.footballPlayerId)} size="sm" className="size-12 bg-white/15 ring-2 ring-white/60" />} />
      )}
      foot={!over && <FootballGridTurnPanel state={grid} locale={locale} isMyTurn={mineToPlay} selectedCell={selected} answer={answer} onAnswerChange={setAnswer} onSubmit={submit} onCancel={() => setPicked(null)} roster={roster}
        onPick={(text) => send(text)}
        renderSuggestionPortrait={(player) => <AvatarDisplay customization={footballerFace(player.nameEn)} size="sm" className="size-10 shrink-0 bg-white/15 ring-2 ring-white/40" />}
        verdict={verdict} onVerdictClose={() => setClosedVerdict(verdict?.key ?? null)}
        waiting={grid.phase === 'countdown' ? starts : null}
        event={event} />}
      overlay={result && over && (
        <div className="fixed inset-x-0 bottom-0 z-[60] mx-auto w-full max-w-[28rem] px-4 pb-6 pt-12 text-center" style={{ background: 'linear-gradient(to top, rgba(5,11,18,0.97) 72%, rgba(5,11,18,0))' }}>
          <GridResultHero copy={copy} title={completionTitle(grid.completionReason, won, state.status === 'drawn', copy, gridSeries(state), SELF_ID)} tone={state.status === 'drawn' ? 'draw' : won ? 'win' : 'loss'}
            selfName={copy.you} selfCustomization={mine.look} opponentName={rivalName} opponentCustomization={TTT_RIVAL.look} note={null} myScore={count('you')} theirScore={count('rival')} />
          <button type="button" onClick={() => act({ type: 'next' })} className="mt-4 h-12 w-full rounded-2xl bg-brand-green text-sm font-black uppercase text-white">{copy.rematch}</button>
        </div>
      )}
    />
  );
}
