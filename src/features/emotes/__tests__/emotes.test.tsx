import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const wire = vi.hoisted(() => {
  const handlers = new Map<string, Set<(data: unknown) => void>>();
  return {
    handlers,
    connected: true,
    emit: vi.fn(),
    on: (event: string, handler: (data: unknown) => void) => { handlers.set(event, (handlers.get(event) ?? new Set()).add(handler)); },
    off: (event: string, handler: (data: unknown) => void) => { handlers.get(event)?.delete(handler); },
  };
});
vi.mock('@/lib/realtime/socket-client', () => ({ getSocket: () => wire }));
const sale = vi.hoisted(() => ({ pack: false }));
vi.mock('@/features/store/toxic/onSale', () => ({ useToxicOnSale: () => sale.pack }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));

import { AUCTION2_REACTIONS } from '@/features/auction2/types';
import { MatchEmotes } from '../MatchEmotes';
import { EMOTES, EMOTE_LINES, EMOTE_FACES, EMOTE_TEXT } from '../emotes';
import { emotePlaceOf, emoteSpot } from '@/features/zone-match/emotePlace';
import { EMOTE_PLACES, GENERAL_EMOTES, SUGGESTED, emotesAt, type EmotePlace } from '../places';

const say = (event: string, data: unknown) => act(() => { for (const handler of [...(wire.handlers.get(event) ?? [])]) handler(data); });
const mount = (enabled = true, place: EmotePlace = 'auctionBid') => render(<MatchEmotes source="room" matchId="m1" place={place} selfUserId="me" enabled={enabled} />);
const owned = (kinds: string[]) => say('match:emotes', { source: 'room', matchId: 'm1', owned: kinds });
const emote = (userId: string, kind: string, over: object = {}) => say('match:emote', { source: 'room', matchId: 'm1', userId, kind, at: `${userId}${kind}`, ...over });
const shown = (side: string) => document.querySelector(`[data-emote-side="${side}"]`)?.getAttribute('data-emote-shown') ?? null;
const button = () => document.querySelector<HTMLButtonElement>('[data-emote-button]');

beforeEach(() => {
  // The two players at the score: what is said comes out of them.
  document.body.innerHTML = '';
  for (const [side, left] of [['player', 200], ['opponent', 700]] as const) {
    const figure = document.body.appendChild(document.createElement('div'));
    figure.dataset.hudFigure = side;
    figure.getBoundingClientRect = () => ({ left, right: left + 30, top: 20, bottom: 70, width: 30, height: 50 }) as DOMRect;
  }
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => { run(0); return 0; });
  window.localStorage.clear();
  window.sessionStorage.clear();
  wire.handlers.clear();
  wire.emit.mockClear();
  wire.connected = true;
});

describe('Dark Arts emotes in a match', () => {
  it('shows no button to a player who has none, but still shows what the rival sends', () => {
    mount();
    owned([]);
    expect(button()).toBeNull();
    emote('rival', 'yawn');
    expect(shown('rival')).toBe('yawn');
  });

  it('what is being said stays while its player is out of the picture, and the button waits for him', () => {
    vi.useFakeTimers();
    try {
      const stand = document.body.appendChild(document.createElement('div'));
      stand.dataset.stageSeat = '0';
      stand.style.opacity = '1';
      stand.getBoundingClientRect = () => ({ left: 300, right: 340, top: 400, bottom: 470, width: 40, height: 70 }) as DOMRect;
      mount();
      owned(['robbed']);
      emote('me', 'robbed');
      stand.style.opacity = '0';
      act(() => { vi.advanceTimersByTime(400); });
      expect(shown('me')).toBe('robbed');
      act(() => { vi.advanceTimersByTime(4_000); });
      expect(button()?.closest('.invisible') ?? null).not.toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it('Kick Off: the button keeps its one place wherever the players are, and waits there while his words are up', () => {
    vi.useFakeTimers();
    try {
      const spot = emoteSpot(true, false);
      const view = render(<MatchEmotes source="room" matchId="m1" place="kickoffGoal" selfUserId="me" spot={spot} />);
      owned(['robbed']);
      const holder = () => document.querySelector<HTMLElement>('[data-emote-spot]')!;
      const before = holder().className;
      expect(before).toContain('right-2');
      const figure = document.querySelector<HTMLElement>('[data-hud-figure="player"]')!;
      figure.getBoundingClientRect = () => ({ left: 20, right: 50, top: 300, bottom: 350, width: 30, height: 50 }) as DOMRect;
      act(() => { vi.advanceTimersByTime(400); });
      expect(holder().className).toBe(before);
      expect(holder().getAttribute('style')).toBeNull();
      emote('me', 'robbed');
      expect(holder()).toContainElement(button());
      expect(holder().className).toContain('pointer-events-none');
      act(() => { vi.advanceTimersByTime(8_000); });
      expect(holder().className).toBe(before);
      view.rerender(<MatchEmotes source="room" matchId="m1" place="kickoffGoal" selfUserId="me" spot={spot} covered />);
      expect(holder().className).toContain('invisible');
    } finally { vi.useRealTimers(); }
  });

  it('asks the server which emotes he owns, and not at all when the match is not ranked', () => {
    mount();
    expect(wire.emit).toHaveBeenCalledWith('match:emotes_get', { source: 'room', matchId: 'm1' });
    wire.emit.mockClear();
    wire.handlers.clear();
    mount(false);
    expect(wire.emit).not.toHaveBeenCalled();
    expect(wire.handlers.get('match:emote')?.size ?? 0).toBe(0);
  });

  it('ignores another match, another game and a kind it does not know', () => {
    mount();
    emote('rival', 'yawn', { matchId: 'm2' });
    emote('rival', 'yawn', { source: 'grid' });
    emote('rival', 'from_the_future');
    expect(shown('rival')).toBeNull();
  });

  it('sends one, closes the tray, refuses a second at once and strikes off a said line', () => {
    mount();
    owned(['robbed', 'yawn']);
    fireEvent.click(button()!);
    fireEvent.click(document.querySelector('[data-emote="robbed"]')!);
    const sent = () => wire.emit.mock.calls.filter(([event]) => event === 'match:emote_send');
    expect(sent()).toEqual([['match:emote_send', { source: 'room', matchId: 'm1', kind: 'robbed' }]]);
    if (button()!.getAttribute('aria-expanded') === 'false') fireEvent.click(button()!);
    expect(document.querySelector('[data-emote-top] [data-emote="robbed"]')).toBeNull();
    expect(document.querySelector<HTMLButtonElement>('[data-emote="robbed"]')!.disabled).toBe(true);
    fireEvent.click(document.querySelector('[data-emote="yawn"]')!);
    expect(sent()).toHaveLength(1);
  });

  it('muting hides the rival, keeps his own, and can be taken back without owning any', () => {
    mount();
    owned([]);
    emote('rival', 'robbed');
    fireEvent.click(screen.getByRole('button', { name: 'emotes.mute' }));
    emote('rival', 'yawn');
    emote('me', 'popcorn');
    expect(document.querySelector('[data-emote-side="rival"][data-emote-shown="yawn"]')).toBeNull();
    expect(shown('me')).toBe('popcorn');
    fireEvent.click(screen.getByRole('button', { name: 'emotes.unmute' }));
    emote('rival', 'yawn', { at: 'later' });
    expect(document.querySelector('[data-emote-side="rival"][data-emote-shown="yawn"]')).not.toBeNull();
  });
});

describe('the free words and the Toxic Cards he does not have', () => {
  const open = () => { fireEvent.click(button()!); return document.querySelector('[data-emote-tray]')!; };
  const kinds = (sel: string) => [...document.querySelectorAll(`${sel} [data-emote]`)].map((el) => el.getAttribute('data-emote'));
  beforeEach(() => { sale.pack = false; });

  it('everybody has the two words, and may say one again', () => {
    vi.useFakeTimers();
    mount(true, 'auctionBid');
    owned(['great_save', 'too_slow']);
    for (let i = 0; i < 2; i++) {
      open();
      fireEvent.click(document.querySelector('[data-emote="great_save"]')!);
      act(() => { vi.advanceTimersByTime(3_000); });
    }
    expect(wire.emit.mock.calls.filter(([event]) => event === 'match:emote_send')).toHaveLength(2);
    vi.useRealTimers();
  });

  it('shows the toxic ones locked while they are on sale: a tap shows one, sends nothing and is remembered', () => {
    sale.pack = true;
    mount(true, 'auctionBid');
    owned(['great_save', 'too_slow']);
    open();
    expect(kinds('[data-emote-locked]')).toEqual(expect.arrayContaining(['too_broke', 'robbed', 'yawn']));
    wire.emit.mockClear();
    const first = document.querySelector<HTMLButtonElement>('[data-emote-locked] [data-emote]')!;
    fireEvent.click(first);
    expect(document.querySelector('[data-emote-look]')?.getAttribute('data-emote-look')).toBe(first.dataset.emote);
    expect(wire.emit).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem('store:toxic-interest')).toContain('locked');
  });

  it('shows none of them where they cannot be bought, and none to who has them all', () => {
    mount(true, 'auctionBid');
    owned(['great_save', 'too_slow']);
    open();
    expect(kinds('[data-emote-locked]')).toEqual([]);
    sale.pack = true;
    owned(['great_save', 'too_slow', ...EMOTES]);
    expect(kinds('[data-emote-locked]')).toEqual([]);
  });

  it('a toxic one from the rival is a reason to offer them after the match', () => {
    mount(true, 'auctionBid');
    owned(['great_save']);
    emote('rival', 'too_slow');
    expect(window.sessionStorage.getItem('store:toxic-interest')).toBeNull();
    emote('rival', 'yawn', { at: 'later' });
    expect(window.sessionStorage.getItem('store:toxic-interest')).toContain('rival');
  });
});

describe('each place has its own emotes', () => {
  const places = Object.keys(EMOTE_PLACES) as EmotePlace[];
  it('offers four in every place, no two places the same, and never twice', () => {
    const tops = places.map((place) => emotesAt(place, EMOTES).top);
    for (const [i, place] of places.entries()) {
      const { top, more } = emotesAt(place, EMOTES);
      expect(top).toEqual(EMOTE_PLACES[place].slice(0, SUGGESTED));
      expect(new Set([...top, ...more]).size).toBe(top.length + more.length);
      expect(tops.filter((other) => other.join() === tops[i].join())).toHaveLength(1);
    }
  });
  it('every emote is at home somewhere, and a price line only in the Auction', () => {
    const all = new Set([...places.flatMap((place) => [...EMOTE_PLACES[place]] as string[]), ...GENERAL_EMOTES]);
    expect([...EMOTES].filter((kind) => !all.has(kind))).toEqual([]);
    for (const place of places.filter((name) => !name.startsWith('auction'))) {
      const { top, more } = emotesAt(place, EMOTES);
      for (const kind of ['robbed', 'too_broke', 'nobody_wanted', 'all_that_money'] as const) expect([...top, ...more], place).not.toContain(kind);
    }
  });
  it('a said line gives its spot to the next one; a small pack is filled up with general ones', () => {
    const { top, more } = emotesAt('kickoffPenalties', EMOTES, ['legs_shaking']);
    expect(top).toEqual(['bottle_it', 'google', 'popcorn', 'guessing']);
    expect(more.at(-1)).toBe('legs_shaking');
    expect(emotesAt('kickoffGoal', ['robbed', 'fetch_ball', 'yawn'])).toEqual({ top: ['fetch_ball', 'yawn'], more: [] });
  });
  it('an open tray does not change when the game moves on', () => {
    const view = mount(true, 'kickoffQuestion');
    owned([...EMOTES]);
    fireEvent.click(button()!);
    view.rerender(<MatchEmotes source="room" matchId="m1" place="kickoffGoal" selfUserId="me" />);
    expect(document.querySelector('[data-emote-tray]')!.getAttribute('data-emote-place')).toBe('kickoffQuestion');
  });
  it('Kickoff: a goal of his own stays one until the next question; the rival’s is not one', () => {
    const goal = (scorer: 'player' | 'opponent') => ({ kind: 'goal', scorer }) as never;
    const at = (over: object) => emotePlaceOf({ stage: 'play', battleStep: 'mcq', outcome: null, lastOutcome: null, score: { player: 0, opponent: 0 }, ...over } as never);
    expect(at({ stage: 'draft' })).toBe('kickoffStart');
    expect(at({})).toBe('kickoffQuestion');
    expect(at({ battleStep: 'outcome', outcome: goal('player') })).toBe('kickoffGoal');
    expect(at({ battleStep: 'category', lastOutcome: goal('player') })).toBe('kickoffGoal');
    expect(at({ battleStep: 'mcq', lastOutcome: goal('player') })).toBe('kickoffQuestion');
    expect(at({ battleStep: 'outcome', outcome: goal('opponent') })).toBe('kickoffQuestion');
    expect(at({ stage: 'shootout' })).toBe('kickoffPenalties');
    expect(at({ stage: 'shootout', battleStep: 'outcome', outcome: goal('player') })).toBe('kickoffGoal');
  });
});

describe('the lists', () => {
  it('the Auction takes every one of them, and each has its words', () => {
    for (const kind of EMOTES) {
      expect(AUCTION2_REACTIONS).toContain(kind);
      expect(EMOTE_TEXT[kind]).toMatch(/^emotes\./);
    }
    expect(EMOTES).toHaveLength(EMOTE_LINES.length + EMOTE_FACES.length);
  });
});
