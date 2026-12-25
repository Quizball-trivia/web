'use client';

/**
 * Dev: the states in which Tic Tac Toe says something back to the player, each on the real goal wall with the game's
 * own HUD, board and answer sheet. No server: the board and its footballers are a fixture, and what happens (the
 * rival's miss, a refusal) is played once a moment after the stage is up. "Replay" in the workshop plays it again.
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import { TTT_LOOKS, TTT_RIVAL } from '@/features/ttt-3d/ttt3d.fixtures';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { prepareGridPlayers, type GridTypeaheadPlayer } from '@/lib/football-grid/typeahead';
import type { FootballGridCompletedPayload, FootballGridCriterionView, FootballGridSeriesInfo, FootballGridState, OpponentInfo } from '@/lib/realtime/socket.types';
import {
  FOOTBALL_GRID_COPY,
  FootballGridNoticeScreen,
  FootballGridTurnPanel,
  GridHud,
  GridRefusedAnswers,
  MatchBoard,
  PhaseOverlay,
  completionNote,
  gridErrorText,
  gridOpenAnswers,
  type GridEvent,
  type GridVerdict,
} from '../FootballGridFlowScreen';
import { GRID_FEEDBACK_COPY, fillFeedback } from '../gridFeedback.copy';
import { MatchEmotes } from '@/features/emotes/MatchEmotes';
import { GridWallStage, type GridMiss } from '../stage/GridWallStage';

export type FeedbackScenarioId =
  | 'fb-suggestions' | 'fb-ambiguous' | 'fb-unknown' | 'fb-no-fit' | 'fb-used' | 'fb-times-up' | 'fb-times-up-closed'
  | 'fb-idle' | 'fb-rival-miss' | 'fb-rival-skip' | 'fb-rival-timeout' | 'fb-skip' | 'fb-you-start' | 'fb-rival-starts'
  | 'fb-paused' | 'fb-challenge' | 'fb-between-win' | 'fb-between-draw' | 'fb-expired' | 'fb-no-opponent' | 'fb-emotes';

export const FEEDBACK_SCENARIOS: Array<{ id: FeedbackScenarioId; label: string; hint: string }> = [
  { id: 'fb-suggestions', label: 'Suggestions with faces', hint: 'Type in the box. A tap on a name answers at once. Two footballers called "Gabriel" each have a line.' },
  { id: 'fb-ambiguous', label: 'Be more specific (in the sheet)', hint: 'The message sits under the field and the name is still in it.' },
  { id: 'fb-unknown', label: 'Refused: unknown name', hint: 'Shown once the ball is back out. "Report missing answer" is right there.' },
  { id: 'fb-no-fit', label: 'Refused: does not fit', hint: 'A footballer the game knows who does not match both clues.' },
  { id: 'fb-used', label: 'Refused: already used (where)', hint: 'Says which square he is in; the wall rings it.' },
  { id: 'fb-times-up', label: 'Time’s up (sheet open)', hint: 'What was typed stays. Tap the same square again to find it.' },
  { id: 'fb-times-up-closed', label: 'Time’s up (no square picked)', hint: 'Said under the board.' },
  { id: 'fb-idle', label: 'Idle warning (2 missed turns)', hint: 'Stays until the player does something.' },
  { id: 'fb-rival-miss', label: 'Rival’s miss: name struck through', hint: 'About 2 s on the square once the ball bounces off, and a line under the board.' },
  { id: 'fb-rival-skip', label: 'Rival skipped', hint: 'A line under the board.' },
  { id: 'fb-rival-timeout', label: 'Rival ran out of time', hint: 'A line under the board.' },
  { id: 'fb-skip', label: 'Skip confirmation', hint: 'Tap "Skip turn" (left, under the clock). It asks the first time only.' },
  { id: 'fb-you-start', label: 'Board reveal: you start', hint: 'Banner, turn pill and the line under the board all say who starts.' },
  { id: 'fb-rival-starts', label: 'Board reveal: rival starts', hint: 'Same, for the rival.' },
  { id: 'fb-paused', label: 'Turn label: paused', hint: 'No more "Opponent is thinking" over "Opponent disconnected".' },
  { id: 'fb-challenge', label: 'Turn label: challenge', hint: 'The label only: the quiz itself is not drawn in this preview.' },
  { id: 'fb-between-win', label: 'Between boards: answers (win)', hint: 'Open squares show who would have counted. The score line shows the draw.' },
  { id: 'fb-between-draw', label: 'Between boards: drawn board', hint: 'Says which kind of draw it was.' },
  { id: 'fb-emotes', label: 'Dark Arts emotes', hint: 'The smiley under the way out opens them. The rival gives back whatever you send.' },
  { id: 'fb-expired', label: 'Search expired', hint: 'Shown instead of a silent return to Play.' },
  { id: 'fb-no-opponent', label: 'No opponent (localized)', hint: 'Switch the language: it is no longer English everywhere.' },
];

const SELF = 'preview-self';
const RIVAL = 'preview-rival';
const IMG = 'https://nsdfiprfmhdqhbfxfwpv.supabase.co/storage/v1/object/public/imgs';

const criterion = (id: string, family: FootballGridCriterionView['family'], labelEn: string, labelKa: string, assetKey: string): FootballGridCriterionView =>
  ({ id, key: id, family, labelEn, labelKa, assetKey, difficulty: 'normal' });

interface Footballer extends GridTypeaheadPlayer { cells: number[] }
const footballer = (id: string, nameEn: string, nameKa: string, born: number, nat: string, pos: GridTypeaheadPlayer['pos'], cells: number[], img?: string, twin = false): Footballer =>
  ({ id, nameEn, nameKa, born, nat, pos, cells, ...(img ? { img: `${IMG}/${img}` } : {}), ...(twin ? { twin: true } : {}) });

/** Rows Arsenal, Barcelona, Real Madrid; columns France, Brazil, Spain. The Arsenal row has real photos. */
const FOOTBALLERS: Footballer[] = [
  footballer('662e7c41-0436-4be0-a5dc-8b3fabe93ecf', 'Thierry Henry', 'ტიერი ანრი', 1977, 'France', 'FWD', [0, 3], 'player-images/662e7c41-0436-4be0-a5dc-8b3fabe93ecf.webp'),
  footballer('70dc16b3-f5c1-4c31-b386-34c6999cd837', 'Patrick Vieira', 'პატრიკ ვიეირა', 1976, 'France', 'MID', [0], 'football-grid/v1/players/70dc16b3-f5c1-4c31-b386-34c6999cd837.webp'),
  footballer('2ee9513d-f64a-47f0-b43b-dc934bfacf6e', 'Olivier Giroud', 'ოლივიე ჟირუ', 1986, 'France', 'FWD', [0], 'football-grid/v1/players/2ee9513d-f64a-47f0-b43b-dc934bfacf6e.webp'),
  footballer('a40f8645-200d-4a4b-9c3b-08e70e642e29', 'Gabriel Jesus', 'გაბრიელ ჟეზუსი', 1997, 'Brazil', 'FWD', [1], 'football-grid/v1/players/a40f8645-200d-4a4b-9c3b-08e70e642e29.webp'),
  footballer('76ad088d-765f-4f1d-a35c-e7effbae230e', 'Gabriel Martinelli', 'გაბრიელ მარტინელი', 2001, 'Brazil', 'FWD', [1], 'football-grid/v1/players/76ad088d-765f-4f1d-a35c-e7effbae230e.webp'),
  footballer('0d41d451-deba-4fc3-999c-381bd55d566f', 'Gilberto Silva', 'ჟილბერტო სილვა', 1976, 'Brazil', 'MID', [1], 'player-images/0d41d451-deba-4fc3-999c-381bd55d566f.webp'),
  // Two Arsenal centre-backs both known simply as "Gabriel": only what stands beside the name tells them apart.
  footballer('preview-gabriel-magalhaes', 'Gabriel', 'გაბრიელი', 1997, 'Brazil', 'DEF', [1], undefined, true),
  footballer('preview-gabriel-paulista', 'Gabriel', 'გაბრიელი', 1990, 'Brazil', 'DEF', [1], undefined, true),
  footballer('9c90e944-d94b-4c0c-99bc-40401f3cb3fe', 'Cesc Fàbregas', 'სესკ ფაბრეგასი', 1987, 'Spain', 'MID', [2, 5], 'football-grid/v1/players/9c90e944-d94b-4c0c-99bc-40401f3cb3fe.webp'),
  footballer('764741cd-3e44-46d7-8e94-b9f182069b3a', 'Mikel Arteta', 'მიკელ არტეტა', 1982, 'Spain', 'MID', [2], 'football-grid/v1/players/764741cd-3e44-46d7-8e94-b9f182069b3a.webp'),
  footballer('91f8aaa1-ffec-441b-ae1c-4d724ae98da8', 'Santi Cazorla', 'სანტი კასორლა', 1984, 'Spain', 'MID', [2], 'football-grid/v1/players/91f8aaa1-ffec-441b-ae1c-4d724ae98da8.webp'),
  footballer('preview-dembele', 'Ousmane Dembélé', 'უსმან დემბელე', 1997, 'France', 'FWD', [3]),
  footballer('preview-griezmann', 'Antoine Griezmann', 'ანტუან გრიზმანი', 1991, 'France', 'FWD', [3]),
  footballer('preview-neymar', 'Neymar', 'ნეიმარი', 1992, 'Brazil', 'FWD', [4]),
  footballer('preview-ronaldinho', 'Ronaldinho', 'რონალდინიო', 1980, 'Brazil', 'MID', [4]),
  footballer('preview-xavi', 'Xavi', 'ჩავი', 1980, 'Spain', 'MID', [5]),
  footballer('preview-iniesta', 'Andrés Iniesta', 'ანდრეს ინიესტა', 1984, 'Spain', 'MID', [5]),
  footballer('preview-benzema', 'Karim Benzema', 'კარიმ ბენზემა', 1987, 'France', 'FWD', [6]),
  footballer('preview-zidane', 'Zinedine Zidane', 'ზინედინ ზიდანი', 1972, 'France', 'MID', [6]),
  footballer('preview-varane', 'Raphaël Varane', 'რაფაელ ვარანი', 1993, 'France', 'DEF', [6]),
  footballer('preview-vinicius', 'Vinícius Júnior', 'ვინისიუს ჟუნიორი', 2000, 'Brazil', 'FWD', [7]),
  footballer('preview-marcelo', 'Marcelo', 'მარსელო', 1988, 'Brazil', 'DEF', [7]),
  footballer('preview-roberto-carlos', 'Roberto Carlos', 'რობერტო კარლოსი', 1973, 'Brazil', 'DEF', [7]),
  footballer('preview-ramos', 'Sergio Ramos', 'სერხიო რამოსი', 1986, 'Spain', 'DEF', [8]),
  footballer('preview-casillas', 'Iker Casillas', 'იკერ კასილასი', 1981, 'Spain', 'GK', [8]),
];
const byName = (name: string) => FOOTBALLERS.find((entry) => entry.nameEn === name)!;
const ROSTER = prepareGridPlayers(FOOTBALLERS);
const SAMPLES: FootballGridCompletedPayload['samples'] = Array.from({ length: 9 }, (_, cellIndex) => ({
  cellIndex,
  players: FOOTBALLERS.filter((entry) => entry.cells.includes(cellIndex)).map((entry) => ({ playerId: entry.id, name: entry.nameEn, nameKa: entry.nameKa, imageUrl: entry.img ?? null, imageAssetKey: null })),
}));

const claim = (cellIndex: number, name: string, claimantUserId: string, turnNumber: number) => {
  const who = byName(name);
  return { cellIndex, footballPlayerId: who.id, displayName: who.nameEn, nameKa: who.nameKa ?? undefined, imageUrl: who.img ?? null, claimantUserId, turnNumber };
};

const BOARD: FootballGridState['board'] = {
  boardId: 'preview-board', boardVersion: 1, checksum: 'preview',
  columns: [criterion('france', 'country', 'France', 'საფრანგეთი', 'fr'), criterion('brazil', 'country', 'Brazil', 'ბრაზილია', 'br'), criterion('spain', 'country', 'Spain', 'ესპანეთი', 'es')],
  rows: [criterion('arsenal', 'club', 'Arsenal', 'არსენალი', 'arsenal'), criterion('fc-barcelona', 'club', 'FC Barcelona', 'ბარსელონა', 'fc-barcelona'), criterion('real-madrid-cf', 'club', 'Real Madrid', 'რეალ მადრიდი', 'real-madrid-cf')],
};

function wallState(overrides: Partial<FootballGridState> = {}): FootballGridState {
  return {
    matchId: 'preview-match', status: 'active', phase: 'turn', board: BOARD,
    players: [
      { userId: SELF, seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
      { userId: RIVAL, seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
    ],
    openerUserId: SELF, currentPlayerUserId: SELF, winnerUserId: null, turnNumber: 4, stateVersion: 8,
    claims: [claim(0, 'Thierry Henry', SELF, 1), claim(4, 'Neymar', RIVAL, 2)],
    phaseDeadlineAt: null, turnDeadlineAt: null, turnRemainingMs: 31_000, pausedAt: null, pausedFromPhase: null, reconnectDeadlineAt: null,
    completionReason: null, drawOffer: null, settings: { turnMs: 40_000, answerMode: 'type', boardDifficulty: null },
    ...overrides,
  };
}

const OPPONENT: OpponentInfo = { id: RIVAL, username: 'Giorgi 10', avatarUrl: null, avatarCustomization: TTT_RIVAL.look };
const series = (overrides: Partial<FootballGridSeriesInfo> = {}): FootballGridSeriesInfo =>
  ({ seriesId: 'preview-series', format: 'bo3', gameIndex: 2, targetWins: 2, wins: { [SELF]: 1, [RIVAL]: 0 }, draws: 0, winnerUserId: null, finished: false, ...overrides });

export function FeedbackScenario({ scenario, run = 0 }: { scenario: FeedbackScenarioId; run?: number }) {
  if (scenario === 'fb-expired' || scenario === 'fb-no-opponent') return <NoticeScenario scenario={scenario} />;
  return <Scenario key={`${scenario}:${run}`} scenario={scenario} />;
}

function NoticeScenario({ scenario }: { scenario: 'fb-expired' | 'fb-no-opponent' }) {
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale];
  const fb = GRID_FEEDBACK_COPY[locale];
  const body = scenario === 'fb-expired' ? fb.expiredBody : gridErrorText({ code: 'GRID_BOT_UNAVAILABLE' }, locale) ?? undefined;
  return <FootballGridNoticeScreen kind="unavailable" title={fb.expiredTitle} body={body} actionLabel={copy.retry} onAction={() => undefined} secondaryLabel={copy.backToPlay} onSecondary={() => undefined} />;
}

function Scenario({ scenario }: { scenario: FeedbackScenarioId }) {
  const { locale } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale];
  const fb = GRID_FEEDBACK_COPY[locale];
  const mine = useMyLoadout(TTT_LOOKS[0].look);
  const [shooting, setShooting] = useState(false);
  // 0: the stage comes up; 1: the thing happens; 2: its ball has landed.
  const [step, setStep] = useState(0);
  useEffect(() => {
    const happen = window.setTimeout(() => setStep(1), 2_600);
    return () => window.clearTimeout(happen);
  }, []);
  useEffect(() => {
    if (step !== 1) return;
    const land = window.setTimeout(() => setStep(2), shooting ? KICK_LAND_MS + 100 : 0);
    return () => window.clearTimeout(land);
  }, [step, shooting]);

  const sheet = scenario === 'fb-suggestions' || scenario === 'fb-ambiguous';
  const [picked, setPicked] = useState<number | null>(sheet ? 1 : null);
  const [answer, setAnswer] = useState(scenario === 'fb-suggestions' ? 'gab' : scenario === 'fb-ambiguous' ? 'Gabriel' : '');
  const [sentNote, setSentNote] = useState<string | null>(null);
  const [verdictClosed, setVerdictClosed] = useState(false);
  const [reported, setReported] = useState<string[]>([]);
  // A fresh key each time the scenario is opened, so "Skip turn" asks again.
  const [skipKey] = useState(() => `preview-skip-${Math.random()}`);
  const [skipped, setSkipped] = useState(false);


  const rivalMoved = scenario === 'fb-rival-miss' || scenario === 'fb-rival-skip' || scenario === 'fb-rival-timeout';
  const ownRefusal = scenario === 'fb-unknown' || scenario === 'fb-no-fit' || scenario === 'fb-used' || scenario === 'fb-times-up' || scenario === 'fb-times-up-closed';
  const between = scenario === 'fb-between-win' || scenario === 'fb-between-draw';
  const reveal = scenario === 'fb-you-start' || scenario === 'fb-rival-starts';
  const happened = step >= 1;

  const state = useMemo(() => (between
    ? wallState({
      status: 'completed', phase: 'terminal', currentPlayerUserId: null, turnRemainingMs: null,
      ...(scenario === 'fb-between-win'
        ? { winnerUserId: SELF, completionReason: 'line', claims: [claim(0, 'Thierry Henry', SELF, 1), claim(4, 'Neymar', RIVAL, 2), claim(1, 'Gabriel Jesus', SELF, 3), claim(8, 'Sergio Ramos', RIVAL, 4), claim(2, 'Cesc Fàbregas', SELF, 5)] }
        : { winnerUserId: null, completionReason: 'turn_limit', claims: [claim(0, 'Thierry Henry', SELF, 1), claim(4, 'Neymar', RIVAL, 2), claim(8, 'Sergio Ramos', SELF, 3), claim(2, 'Mikel Arteta', RIVAL, 4), claim(6, 'Karim Benzema', RIVAL, 5)] }),
    })
    : reveal ? wallState({ status: 'countdown', phase: 'countdown', claims: [], currentPlayerUserId: null, openerUserId: scenario === 'fb-you-start' ? SELF : RIVAL, turnNumber: 0 })
      : scenario === 'fb-paused' ? wallState({ status: 'paused', phase: 'paused', pausedFromPhase: 'turn', currentPlayerUserId: RIVAL })
        : scenario === 'fb-challenge' ? wallState({ currentPlayerUserId: SELF, challenge: { status: 'quiz', byUserId: SELF, targetUserId: RIVAL, cellIndex: 4, playerName: 'Neymar', pendingWin: false, questions: [] } })
          : rivalMoved ? wallState(happened ? { currentPlayerUserId: SELF, turnNumber: 5, stateVersion: 9 } : { currentPlayerUserId: RIVAL })
            : ownRefusal ? wallState(happened ? { currentPlayerUserId: RIVAL, turnNumber: 5, stateVersion: 9 } : { currentPlayerUserId: SELF })
              : scenario === 'fb-idle' ? wallState({ players: [{ ...wallState().players[0], noActionTimeouts: 2 }, wallState().players[1]] })
                : skipped ? wallState({ currentPlayerUserId: RIVAL, turnNumber: 5, stateVersion: 9 }) : wallState()
  ), [between, reveal, rivalMoved, ownRefusal, happened, skipped, scenario]);
  const isMyTurn = state.phase === 'turn' && state.currentPlayerUserId === SELF && scenario !== 'fb-challenge';
  const opener = state.openerUserId === SELF;
  const starts = { text: opener ? fb.youStart : fillFeedback(fb.rivalStarts, { name: OPPONENT.username }), mine: opener };
  const waiting = state.phase === 'countdown' ? starts : state.phase === 'paused' ? { text: copy.paused } : scenario === 'fb-challenge' ? { text: fb.challengeRunning } : null;

  // What the player "typed" before the refusal, and the square it was for.
  const refusalCell = scenario === 'fb-times-up-closed' ? null : 2;
  const typedText = scenario === 'fb-unknown' ? 'Zidanne' : scenario === 'fb-no-fit' ? 'Neymar' : scenario === 'fb-used' ? 'Henry' : scenario === 'fb-times-up' ? 'Santi Caz' : '';
  const verdict: GridVerdict | null = ownRefusal && step >= (scenario.startsWith('fb-times-up') ? 1 : 2) && !verdictClosed ? {
    key: scenario,
    kind: scenario === 'fb-unknown' ? 'unknown_name' : scenario === 'fb-no-fit' ? 'no_fit' : scenario === 'fb-used' ? 'already_used' : 'timeout',
    cell: refusalCell, text: typedText,
    ...(scenario === 'fb-used' ? { usedName: locale === 'ka' ? byName('Thierry Henry').nameKa : 'Thierry Henry', usedCell: 0 } : {}),
    attemptId: 'preview-attempt',
  } : null;
  const rivalEvent: GridEvent | null = rivalMoved && step >= (scenario === 'fb-rival-miss' ? 2 : 1) ? {
    key: scenario, tone: scenario === 'fb-rival-miss' ? 'bad' : 'info',
    text: scenario === 'fb-rival-miss' ? fillFeedback(fb.rivalTried, { name: OPPONENT.username, player: locale === 'ka' ? byName('Karim Benzema').nameKa! : 'Karim Benzema' })
      : fillFeedback(scenario === 'fb-rival-skip' ? fb.rivalSkipped : fb.rivalTimedOut, { name: OPPONENT.username }),
  } : skipped ? { key: 'skipped', tone: 'info', text: fb.youSkipped } : null;
  const miss: GridMiss | null = !happened ? null
    : scenario === 'fb-rival-miss' ? { key: `${state.matchId}:rival-miss`, userId: RIVAL, cell: 2, name: locale === 'ka' ? byName('Karim Benzema').nameKa : 'Karim Benzema' }
      : scenario === 'fb-rival-timeout' ? { key: `${state.matchId}:rival-timeout`, userId: RIVAL, cell: null }
        : scenario === 'fb-unknown' || scenario === 'fb-no-fit' ? { key: `${state.matchId}:own-miss`, userId: SELF, cell: 2, name: typedText }
          : scenario === 'fb-used' ? { key: `${state.matchId}:own-used`, userId: SELF, cell: 2, used: { cell: 0 } }
            : scenario.startsWith('fb-times-up') ? { key: `${state.matchId}:own-timeout`, userId: SELF, cell: null } : null;

  const boardSeries = between ? series(scenario === 'fb-between-win' ? { gameIndex: 2, wins: { [SELF]: 1, [RIVAL]: 0 }, draws: 1 } : { gameIndex: 2, wins: { [SELF]: 1, [RIVAL]: 0 }, draws: 1 }) : series(scenario === 'fb-idle' ? { draws: 1 } : {});
  const won = state.winnerUserId === SELF;
  const drawn = between && !state.winnerUserId;
  const result = between ? {
    title: (drawn ? copy.gameDrawn : won ? copy.gameWon : copy.gameLost).replace('{n}', String(boardSeries.gameIndex)),
    note: completionNote(state.completionReason, won, drawn, copy),
    next: [fillFeedback(fb.rivalStarts, { name: OPPONENT.username }), fillFeedback(fb.nextBoardIn, { n: 2 })].join(' · '),
    tone: drawn ? 'draw' as const : won ? 'win' as const : 'loss' as const,
  } : null;
  const openAnswers = useMemo(() => (between ? { byCell: gridOpenAnswers(state, SAMPLES), delayMs: 600 } : null), [between, state]);
  const selected = isMyTurn && picked !== null && !state.claims.some((entry) => entry.cellIndex === picked) ? picked : null;
  const remaining = state.phase === 'countdown' ? 3_000 : state.phase === 'paused' ? 20_000 : 31_000;
  const submit = (event: FormEvent) => { event.preventDefault(); if (answer.trim()) { setSentNote(answer.trim()); setPicked(null); } };

  return (
    <GridWallStage
      state={state}
      selfUserId={SELF}
      locale={locale}
      theme={mine.theme}
      seats={[
        { name: copy.you, look: mine.look, items: { celebration: mine.celebration, ball: mine.ball, tifo: mine.tifo } },
        { name: OPPONENT.username, look: TTT_RIVAL.look, items: { celebration: TTT_RIVAL.celebration, ball: TTT_RIVAL.ball as BallStyle, tifo: TTT_RIVAL.tifo } },
      ]}
      selectedCell={selected}
      miss={miss}
      tense={false}
      onShooting={setShooting}
      header={
        <div className="mx-auto w-full max-w-[28rem] px-2">
          <GridHud state={state} series={boardSeries} selfUserId={SELF} selfName={copy.you} selfCustomization={mine.look} opponent={OPPONENT} remaining={remaining}
            isMyTurn={isMyTurn} copy={copy} pendingCommand={false} myOfferPending={false} onSkip={() => setSkipped(true)} onOfferDraw={() => undefined}
            skipConfirmKey={skipKey} result={result} />
        </div>
      }
      board={(shown) => (
        <MatchBoard state={shown} selfUserId={SELF} locale={locale} selectedCell={selected} openAnswers={openAnswers}
          onSelect={(cell) => { setPicked(cell); setSentNote(null); if (scenario === 'fb-times-up' && cell === 2) setAnswer((current) => current || typedText); }} />
      )}
      foot={
        <>
          {state.phase !== 'terminal' && (
            <FootballGridTurnPanel
              state={state} locale={locale} isMyTurn={isMyTurn} selectedCell={selected} roster={ROSTER}
              answer={answer} onAnswerChange={setAnswer} onSubmit={submit} onCancel={() => setPicked(null)}
              onPick={(text) => { setSentNote(text); setPicked(null); }}
              feedback={scenario === 'fb-ambiguous' ? 'ambiguous' : undefined}
              verdict={verdict} onVerdictClose={() => setVerdictClosed(true)}
              reportedAttemptIds={reported} onReport={(attemptId) => setReported((current) => [...current, attemptId])}
              waiting={waiting} event={rivalEvent}
              warning={scenario === 'fb-idle' ? fb.idleWarning : null}
            />
          )}
          {sentNote && <p className="mt-2 text-center font-poppins text-[11px] font-bold text-white/50">Preview: “{sentNote}” would be sent now.</p>}
          {between && openAnswers && openAnswers.byCell.size > 0 && (
            <p className="mt-3 text-center font-poppins text-[11px] font-bold uppercase tracking-wide text-white/60">{fb.wouldHaveCounted}</p>
          )}
          {(scenario === 'fb-unknown' || scenario === 'fb-no-fit') && verdictClosed && (
            <GridRefusedAnswers refused={[{ attemptId: 'preview-attempt', text: typedText }]} reportedAttemptIds={reported} locale={locale} onReport={(attemptId) => setReported((current) => [...current, attemptId])} />
          )}
        </>
      }
      overlay={<>
        <PhaseOverlay state={state} remaining={remaining} copy={copy} starts={starts} />
        {scenario === 'fb-emotes' && <MatchEmotes source="grid" place={isMyTurn ? 'gridMyTurn' : 'gridTheirTurn'} matchId={state.matchId} selfUserId={SELF} />}
      </>}
    />
  );
}
