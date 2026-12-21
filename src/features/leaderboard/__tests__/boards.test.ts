import { describe, expect, it } from 'vitest';
import { LEADERBOARD_GAMES, boardSearch, leaderboardGame, parseBoardParams, parseGameParam, rankLayerBoardOf, slugOfRankKey } from '../boards';

describe('board URLs', () => {
  it('round-trips a shared club standings link', () => {
    const parsed = parseBoardParams(new URLSearchParams('mode=auction&board=club&club=fc-barcelona&view=standings'));
    expect(parsed).toEqual({ mode: 'auction', scope: { kind: 'club', club: 'fc-barcelona' }, view: 'standings' });
    expect(boardSearch(parsed)).toBe('?mode=auction&board=club&club=fc-barcelona&view=standings');
  });

  it('keeps the world board and ranked mode out of the URL', () => {
    expect(boardSearch({ mode: 'ranked', scope: { kind: 'global' }, view: 'players' })).toBe('');
  });

  it('normalizes the country code and ignores unknown boards', () => {
    expect(parseBoardParams(new URLSearchParams('board=country&country=ar')).scope).toEqual({ kind: 'country', country: 'AR' });
    expect(parseBoardParams(new URLSearchParams('board=club&club=not-a-club')).scope).toBeNull();
    expect(parseBoardParams(new URLSearchParams('board=club&club=zlatan-fc')).scope).toBeNull();
    // A hidden duplicate opens the real club's board.
    expect(parseBoardParams(new URLSearchParams('board=club&club=wl-lyon')).scope).toEqual({ kind: 'club', club: 'olympique-lyonnais' });
    expect(parseBoardParams(new URLSearchParams('mode=poker&view=standings')).view).toBe('players');
  });

  it('names the Season 3 game in the link, and reads older mode links as their game', () => {
    expect(parseGameParam(new URLSearchParams('game=tenable'))).toBe('tenable');
    expect(parseGameParam(new URLSearchParams('mode=ticTacToe&board=country&country=GE'))).toBe('mini-football-grid');
    expect(parseGameParam(new URLSearchParams('game=mini-football-grid&mode=auction'))).toBe('mini-football-grid');
    expect(parseGameParam(new URLSearchParams('game=poker'))).toBeNull();
    expect(parseGameParam(new URLSearchParams(''))).toBeNull();
    expect(boardSearch({ mode: 'auction', scope: { kind: 'club', club: 'fc-barcelona' }, view: 'players' }, 'auction')).toBe('?game=auction&board=club&club=fc-barcelona');
  });

  it('orders the selector Kick Off first and Auction last, with today\'s three tables', () => {
    expect(LEADERBOARD_GAMES[0]).toEqual({ slug: 'match', board: 'ranked', rankLayer: 'zone_match' });
    expect(LEADERBOARD_GAMES.at(-1)).toEqual({ slug: 'auction', board: 'auction', rankLayer: 'auction' });
    expect(LEADERBOARD_GAMES.filter((game) => game.board && !game.rankKey).map((game) => game.slug)).toEqual(['match', 'mini-football-grid', 'auction']);
    // Rank-layer tables (Season 3 ranked games): drawn only while the backend lists the game's ranked queue.
    expect(LEADERBOARD_GAMES.filter((game) => game.rankKey).map((game) => game.slug).sort()).toEqual(['buscaminas', 'conexiones-futboleras', 'daily-careerPath', 'daily-countdown', 'daily-statSniper', 'dato-falso-futbolero', 'football-darts-501', 'football-draft', 'football-horserace', 'minuto', 'name-chain', 'pistas', 'shared-player', 'tenable', 'ultimo']);
    expect(new Set(LEADERBOARD_GAMES.map((game) => game.slug)).size).toBe(LEADERBOARD_GAMES.length);
  });
});

describe('rank-layer tables replacing Kick Off, Tic Tac Toe and Auction', () => {
  const match = leaderboardGame('match');
  const grid = leaderboardGame('mini-football-grid');

  it('only the three legacy tables can be replaced, each by its own rank-layer game', () => {
    expect(LEADERBOARD_GAMES.filter((game) => game.rankLayer).map((game) => [game.slug, game.board, game.rankLayer])).toEqual([
      ['match', 'ranked', 'zone_match'],
      ['mini-football-grid', 'ticTacToe', 'football_grid'],
      ['auction', 'auction', 'auction'],
    ]);
  });

  it('active (listed by the rank state): the rank-layer table', () => {
    expect(rankLayerBoardOf(match, ['tenable', 'zone_match'], false, true)).toBe('zone_match');
    expect(rankLayerBoardOf(grid, ['football_grid'], false, true)).toBe('football_grid');
  });

  it('not listed, state unknown, a finished season, another game: the legacy table', () => {
    expect(rankLayerBoardOf(match, ['tenable', 'football_grid'], false, true)).toBeNull();
    expect(rankLayerBoardOf(match, [], false, true)).toBeNull();
    expect(rankLayerBoardOf(match, null, false, true)).toBeNull();
    expect(rankLayerBoardOf(match, ['zone_match'], true, true)).toBeNull();
    expect(rankLayerBoardOf(leaderboardGame('auction'), ['zone_match', 'football_grid'], false, true)).toBeNull();
    expect(rankLayerBoardOf(null, ['zone_match'], false, true)).toBeNull();
  });

  it('Season 3 flag off: always the legacy table', () => {
    expect(rankLayerBoardOf(match, ['zone_match'], false, false)).toBeNull();
    expect(rankLayerBoardOf(grid, ['football_grid'], false, false)).toBeNull();
  });

  it('maps rank-layer keys to play slugs (room games and the replacing tables); unknown keys to null', () => {
    expect(slugOfRankKey('zone_match')).toBe('match');
    expect(slugOfRankKey('football_grid')).toBe('mini-football-grid');
    expect(slugOfRankKey('aproximado')).toBe('daily-statSniper');
    expect(slugOfRankKey('tenable')).toBe('tenable');
    expect(slugOfRankKey('ranked')).toBeNull();
    expect(slugOfRankKey('not_a_game')).toBeNull();
  });
});
