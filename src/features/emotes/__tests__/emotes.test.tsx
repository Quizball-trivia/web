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
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));

import { AUCTION2_REACTIONS } from '@/features/auction2/types';
import { MatchEmotes } from '../MatchEmotes';
import { EMOTES, EMOTE_LINES, EMOTE_MOVES, EMOTE_TEXT } from '../emotes';
import { MOVE_S, MOVE_STILL, moveAt } from '../moves';

const say = (event: string, data: unknown) => act(() => { for (const handler of [...(wire.handlers.get(event) ?? [])]) handler(data); });
const mount = (enabled = true) => render(<MatchEmotes source="room" matchId="m1" selfUserId="me" me={null} rival={null} enabled={enabled} />);
const owned = (kinds: string[]) => say('match:emotes', { source: 'room', matchId: 'm1', owned: kinds });
const emote = (userId: string, kind: string, over: object = {}) => say('match:emote', { source: 'room', matchId: 'm1', userId, kind, at: `${userId}${kind}`, ...over });
const shown = (side: string) => document.querySelector(`[data-emote-side="${side}"]`)?.getAttribute('data-emote-shown') ?? null;
const button = () => document.querySelector<HTMLButtonElement>('[data-emote-button]');

beforeEach(() => {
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

describe('the lists', () => {
  it('the Auction takes every one of them, and each has its words', () => {
    for (const kind of EMOTES) {
      expect(AUCTION2_REACTIONS).toContain(kind);
      expect(EMOTE_TEXT[kind]).toMatch(/^emotes\./);
    }
    expect(EMOTES).toHaveLength(EMOTE_LINES.length + EMOTE_MOVES.length);
  });

  it('every move has a finite pose at every moment', () => {
    const numbers = (value: unknown): number[] => (typeof value === 'number' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(numbers) : []);
    for (const kind of EMOTE_MOVES) {
      for (let t = 0; t <= MOVE_S + 1; t += 0.05) expect(numbers(moveAt(kind, t)).every(Number.isFinite), `${kind} at ${t}`).toBe(true);
      expect(numbers(moveAt(kind, MOVE_STILL[kind])).length).toBeGreaterThan(0);
    }
  });
});
