import { describe, expect, it } from 'vitest';
import { FLOODLIGHT_MS, type CardId } from '../zoneMatch.cards';
import { IDLE, type CardEvent, type Mcq, type MatchState } from '../zoneMatch.machine';
import { cardFx } from '../zoneMatch3d.fx';

const mcqAt = (startedAt: number) => ({ startedAt }) as unknown as Mcq;

function duel(played: { player?: CardId[]; opponent?: CardId[] }, patch: Partial<MatchState> = {}): MatchState {
  return {
    ...IDLE,
    stage: 'play',
    battleStep: 'mcq',
    duelNo: 3,
    played: { player: played.player ?? [], opponent: played.opponent ?? [] },
    mcq: mcqAt(1000),
    ...patch,
  };
}

describe('cardFx', () => {
  it('reads sabotage off the engine: the floodlight window, fog on the player, mud on the victim', () => {
    const fx = cardFx(duel({ opponent: ['floodlight-failure'] }), null);
    expect(fx.dark).toEqual({ victim: 'player', from: 1000, until: 1000 + FLOODLIGHT_MS });
    expect(cardFx(duel({ opponent: ['fog'] }), null).fog).toBe(true);
    expect(cardFx(duel({ player: ['fog'] }), null).fog).toBe(false);
    expect(cardFx(duel({ player: ['muddy-pitch'] }), null).mud).toEqual(['opponent']);
  });

  it('drops a card VAR cancelled and Home Advantage played by both', () => {
    expect(cardFx(duel({ player: ['captains-armband'] }, { cancelled: { player: true, opponent: false }, choice: { player: 'captains-armband', opponent: null } }), null).armband).toBeNull();
    expect(cardFx(duel({ player: ['captains-armband'] }), null).armband).toBe('player');
    expect(cardFx(duel({ player: ['home-advantage'], opponent: ['home-advantage'] }), null).home).toBeNull();
  });

  it('keeps Goalkeeper Gloves on between duels and passes on only this duel’s moment and result cards', () => {
    const stale: CardEvent = { id: 1, duelNo: 2, side: 'player', card: 'fog', effect: 'fog-on', phase: 'reveal' };
    const result: CardEvent = { id: 2, duelNo: 3, side: 'opponent', card: 'counter-attack', effect: 'counter-break', phase: 'result' };
    const fx = cardFx(duel({}, { battleStep: 'outcome', gloves: { player: false, opponent: true }, cardEvents: [stale, result] }), stale);
    expect(fx.gloves.opponent).toBe(true);
    expect(fx.moment).toBeNull();
    expect(fx.results).toEqual([{ card: 'counter-attack', side: 'opponent', against: null }]);
  });
});
