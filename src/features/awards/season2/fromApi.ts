/**
 * The season awards API (GET /users/me/season-recap, /users/:id/season-honours, /seasons/:n/team) → the shapes the
 * Season 2 screens draw (S2Pack, S2Player, S2Win). The screens were built on a pack; the API gives one member's season,
 * so the pack holds that member (+ their rival or the team). Award keys map to the catalog's ids ('cup' + 'tenable' →
 * 's2-cup-tenable'); the reason line under each award is written here from the award's numbers (real numbers only,
 * thin ones as "Top scorer over N days").
 */
import type { components } from '@/types/api.generated';
import { seasonText, type SeasonText } from './copy';
import type { AvatarCustomization } from '@/types/game';
import type { Tier } from '@/features/flair/catalog';
import type { TotsSlot } from './catalog';
import type { S2Pack, S2Player, S2Win, S2Wrapped } from './pack';

export type SeasonRecap = NonNullable<components['schemas']['SeasonRecapResponse']['recap']>;
export type SeasonHonours = components['schemas']['SeasonHonoursResponse'];
export type SeasonTeam = components['schemas']['SeasonTeamResponse'];
type Award = SeasonRecap['awards'][number];
type Player = SeasonTeam['spots'][number]['player'];
type Params = Record<string, string | number>;

const n = (v: unknown) => Number(v ?? 0);

/** The game each Team of the Season place stands for (the backend's TOTS_SLOTS). */
export const SLOT_GAME: Record<string, string> = {
  gk: 'minesweeper', lb: 'played_for_both', cb1: 'tic_tac_toe', cb2: 'dato_falso', rb: 'tenable', dm: 'football_draft', cm: 'auction',
  cam: 'codenames', lw: 'darts_501', st: 'quiz_match', rw: 'what_minute', s1: 'closest_wins', s2: 'name_chain', s3: 'clues',
  s4: 'connections', s5: 'horserace', s6: 'ultimo', s7: 'guess_the_goal', mgr: 'daily_classics',
};

/** A catalog id back to its API award (key + scope): 's2-cup-tic-tac-toe' → cup · tic_tac_toe. */
export function awardKeyOf(id: string): { award: string; scope: string } {
  if (id.startsWith('s2-cup-')) return { award: 'cup', scope: id.slice(7).replace(/-/g, '_') };
  const fixed: Record<string, string> = { 's2-badge': 'member', 's2-frame': 'frame', 's2-frame-live': 'regular', 's2-tier-frame': 'tier_frame' };
  return { award: fixed[id] ?? id.replace(/^s2-/, '').replace(/-/g, '_'), scope: '' };
}

/** The catalog id of an API award. */
export function catalogId(award: string, scope: string): string {
  if (award === 'cup') return `s2-cup-${scope.replace(/_/g, '-')}`;
  if (award === 'member') return 's2-badge';
  if (award === 'frame') return 's2-frame';
  if (award === 'regular') return 's2-frame-live';
  return `s2-${award.replace(/_/g, '-')}`;
}

const WIN_GAMES = new Set(['tic_tac_toe', 'auction', 'closest_wins']);
/** A game's result in one line (cups, Team of the Season), in the player's language. */
export function gameStat(game: string, p: Params, T: SeasonText = seasonText('en')): string | undefined {
  const S = T.c.stats;
  // A missing number is left out, never shown as 0.
  if (p.value == null || p.value === '') return undefined;
  const value = n(p.value);
  const days = p.days ? T.num(n(p.days)) : null;
  if (game === 'quiz_match') return T.f(S.goals, { n: T.num(value) });
  if (WIN_GAMES.has(game)) return p.played ? T.f(S.winsOf, { n: T.num(value), of: T.num(n(p.played)) }) : T.f(S.wins, { n: T.num(value) });
  if (game === 'daily_classics') return days ? T.f(S.dailies, { n: T.num(value), days }) : T.f(S.points, { n: T.num(value) });
  if (value < 1000) return days ? T.f(S.topScorerOver, { days }) : S.topScorer;
  return days ? T.f(S.pointsOver, { n: T.num(value), days }) : T.f(S.points, { n: T.num(value) });
}

const tierName = (t: unknown) => (t === 'Starting11' ? 'Starting 11' : String(t ?? ''));
const pctOf = (a: unknown, b: unknown) => (n(b) ? Math.round((100 * n(a)) / n(b)) : 0);

/** The reason line under an award, from its numbers, in the player's language. */
export function awardStat(a: Pick<Award, 'award' | 'scope' | 'params'>, ctx: { days?: number; seasonDays?: number; season?: number } = {}, T: SeasonText = seasonText('en')): string | undefined {
  const p = a.params as Params;
  const S = T.c.stats;
  const N = (v: unknown) => T.num(n(v));
  // The line is left out when a number it needs is missing (never an invented 0).
  const needs: Record<string, string[]> = {
    champion: ['rp'], silver: ['rp', 'place'], bronze: ['rp', 'place'], peoples: ['wins'], invincible: ['pct', 'matches'], record: ['goals'],
    breakthrough: ['joined', 'rank'], ever_present: ['days'], lightning: ['ms'], encyclopedia: ['correct'], explorer: ['games'], daily_hero: ['runs'],
    all_round: ['games'], room_king: ['games'], night_owl: ['matches'], early_bird: ['matches'], old_guard: ['since'],
  };
  if ((needs[a.award] ?? []).some((k) => p[k] == null || p[k] === '')) return undefined;
  switch (a.award) {
    case 'member': return T.f(S.playedIn, { season: ctx.season ?? 2 });
    case 'frame':
    case 'regular': return p.days ? T.f(S.playedDays, { n: N(p.days), total: N(ctx.seasonDays ?? 143) }) : undefined;
    case 'champion': return p.wins && p.matches ? T.f(S.champion, { rp: N(p.rp), wins: N(p.wins), pct: pctOf(p.wins, p.matches) }) : T.f(S.championShort, { rp: N(p.rp) });
    case 'silver':
    case 'bronze': return T.f(S.place, { place: N(p.place), rp: N(p.rp) });
    case 'peoples': return p.matches ? T.f(S.peoples, { wins: N(p.wins), pct: pctOf(p.wins, p.matches) }) : T.f(S.wins, { n: N(p.wins) });
    case 'invincible': return T.f(S.invincible, { pct: N(p.pct), n: N(p.matches) });
    case 'record': return T.f(S.record, { n: N(p.goals) });
    case 'breakthrough': return T.f(S.breakthrough, { date: T.day(String(p.joined)), tier: tierName(p.tier), rank: N(p.rank) });
    case 'cup': return gameStat(a.scope, p, T);
    case 'ever_present': return T.f(S.everPresent, { n: N(p.days) });
    case 'lightning': return T.f(S.lightning, { s: (n(p.ms) / 1000).toLocaleString(T.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });
    case 'encyclopedia': return T.f(S.encyclopedia, { n: N(p.correct) });
    case 'explorer': return T.f(S.explorer, { n: N(p.games) });
    case 'daily_hero': return T.f(S.dailyHero, { n: N(p.runs) });
    case 'all_round': return T.f(S.allRound, { n: N(p.games) });
    case 'room_king': return T.f(S.roomKing, { n: N(p.games) });
    case 'night_owl': return T.f(S.nightOwl, { n: N(p.matches) });
    case 'early_bird': return T.f(S.earlyBird, { n: N(p.matches) });
    case 'old_guard': return T.f(S.oldGuard, { month: T.monthYear(String(p.since)) });
    case 'ambassador': return T.f(S.ambassador, { country: T.country(a.scope) });
    default: return undefined;
  }
}

/** An API award's name and rule in the player's language (cups name their game). */
export function awardWords(award: string, scope: string, T: SeasonText, season = 2): { name: string; how: string } {
  const key = (award === 'tier_frame' ? 'tierFrame' : award) as keyof SeasonText['c']['awards'];
  const w = T.c.awards[key];
  if (!w) return { name: award, how: '' };
  const params = { season, game: award === 'cup' ? T.game(scope) : '' };
  return { name: T.f(w.name, params), how: T.f(w.how, params) };
}

/** Activity modes → the names the story shows (and the emblems are keyed by). */
const GAME_NAMES: Record<string, string> = {
  quiz_match: 'Kick Off', tic_tac_toe: 'Tic Tac Toe', auction: 'Auction', party_quiz: 'Party Quiz', weekend_league: 'Weekend League',
  buscaminas: 'Minesweeper', minuto: 'What Minute?', guess_the_goal: 'Guess the Goal', tenable: 'Tenable', shared_player: 'Played for Both',
  ultimo: 'Último', pistas: 'Who Am I?', name_chain: 'Name Chain', football_race: 'Horserace', codenames: 'Codenames', dato_falso: 'Dato falso',
  conexiones: 'Connections', darts501: 'Darts 501', grid_daily: 'Tic Tac Toe daily', road_to_goal: 'Road to Goal', aproximado: 'Closest Wins',
  football_draft: 'Football Draft', draft: 'Football Draft',
};
export function gameName(key: string): string {
  if (GAME_NAMES[key]) return GAME_NAMES[key];
  const daily = /^daily:(.+)$/.exec(key);
  const base = (daily ? daily[1]! : key).replace(/[_-]+/g, ' ');
  return base.charAt(0).toUpperCase() + base.slice(1);
}

const isoDay = (from: string, index: number) => {
  // Day 0 is the Georgia date the season started on.
  const start = new Date(new Date(from).getTime() + 4 * 3_600_000);
  start.setUTCHours(12, 0, 0, 0);
  return new Date(start.getTime() + index * 86_400_000).toISOString().slice(0, 10);
};

function playerOf(nick: string, p: { country?: string | null; avatar?: unknown; tier?: string | null; rp?: number | null; days?: number; plays?: number }): S2Player {
  return {
    nick, country: p.country ?? null, club: null, look: (p.avatar as AvatarCustomization | null | undefined) ?? null,
    tier: (p.tier as Tier | null | undefined) ?? null, rp: p.rp ?? null, days: p.days ?? null, plays: p.plays ?? null,
  };
}

/**
 * The signed-in member's season as a pack: `me` (their nickname, look, country, club) plus the recap. The rival joins
 * the pack as a player (a private one keeps no name or look).
 */
export function packFromRecap(recap: SeasonRecap, me: { nick: string; look: AvatarCustomization | null; country: string | null; club: string | null }, T: SeasonText = seasonText('en')): S2Pack {
  const meP: S2Player = { ...playerOf(me.nick, { country: me.country, tier: recap.tier, rp: recap.rp, days: recap.days, plays: recap.plays }), look: me.look, club: me.club };
  const players: Record<string, S2Player> = { [me.nick]: meP };
  const wins: S2Win[] = recap.awards
    .filter((a) => a.group !== 'everyone')
    .map((a) => ({ award: catalogId(a.award, a.scope), nick: me.nick, stat: awardStat(a, { days: recap.days, seasonDays: recap.seasonDays, season: recap.season }, T) ?? '', ...(a.award === 'ambassador' ? { country: a.scope } : {}) }));
  const s = recap.story;
  if (s) {
    let rival: S2Wrapped['rival'];
    if (s.rival) {
      const nick = s.rival.player.private || !s.rival.player.nickname ? T.c.wrapped.privatePlayer : s.rival.player.nickname;
      players[nick] = playerOf(nick, { country: s.rival.player.country, avatar: s.rival.player.avatar });
      rival = { nick, country: s.rival.player.country, n: s.rival.n, w: s.rival.w, l: s.rival.l };
    }
    meP.wrapped = {
      days: s.days, plays: s.plays, games: s.games, top: s.top.map((g) => ({ game: gameName(g.game), key: g.game, plays: g.plays })),
      streak: { len: s.streak.len, from: isoDay(recap.seasonFrom, s.streak.from), to: isoDay(recap.seasonFrom, s.streak.to) },
      bigDay: { date: isoDay(recap.seasonFrom, s.bigDay.day), plays: s.bigDay.plays },
      first: isoDay(recap.seasonFrom, s.days[0] ?? 0), topPlaysPct: s.topPlaysPct, topDaysPct: s.topDaysPct,
      ...(s.qm ? { qm: s.qm } : {}), hours: s.hours, favHour: s.favHour, favDow: s.favDow, ...(rival ? { rival } : {}),
    };
  }
  return {
    real: true, season: recap.season, seasonDays: recap.seasonDays, seasonFrom: recap.seasonFrom, boards: recap.boardTrophies,
    totals: { members: recap.playersRounded, d5: 0, d20: 0, placed: 0, goat: 0 },
    players, wins,
    tots: recap.tots ? [{ slot: recap.tots.slot as TotsSlot, nick: me.nick, stat: gameStat(recap.tots.game, recap.tots.params as Params, T) ?? '' }] : [],
  };
}

/** The Team of the Season as a pack (private members keep their place, not their name or look). */
export function packFromTeam(team: SeasonTeam, T: SeasonText = seasonText('en')): S2Pack {
  const players: Record<string, S2Player> = {};
  const tots = team.spots.map((spot, i) => {
    const nick = nickOf(spot.player, i, T.c.wrapped.privatePlayer);
    players[nick] = playerOf(nick, { country: spot.player.country, avatar: spot.player.avatar });
    return { slot: spot.slot as TotsSlot, nick, stat: gameStat(spot.game, spot.params as Params, T) ?? '', ...(spot.player.userId && !spot.player.private ? { userId: spot.player.userId } : {}) };
  });
  return { real: true, season: team.season, totals: { members: 0, d5: 0, d20: 0, placed: 0, goat: 0 }, players, wins: [], tots };
}
/** Private members get a distinct key (several can be private) but read as "A private player". */
function nickOf(p: Player, i: number, privateName: string): string {
  return p.private || !p.nickname ? `${privateName}${'\u200b'.repeat(i + 1)}` : p.nickname;
}
