import { describe, expect, it, beforeEach } from 'vitest';
import {
  getPostAuthEntryRoute,
  normalizePostAuthRedirect,
  pageWithLinkedDay,
  peekPostAuthRedirect,
  rememberPostAuthRedirect,
  rememberForSignIn,
  consumePostAuthRedirect,
} from '../postAuthRedirect';
import { extractFriendInviteCode } from '@/lib/friend/inviteCode';
import { STORAGE_KEYS } from '@/utils/storage';
import type { User } from '@/lib/types';

const completeUser = { onboarding_complete: true } as User;
const incompleteUser = { onboarding_complete: false } as User;

describe('post-auth redirect helpers', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEYS.POST_AUTH_REDIRECT);
  });

  it('returns Turkish visitors to their original page without allowing external redirects', () => {
    expect(normalizePostAuthRedirect('/tr')).toBe('/tr');
    expect(normalizePostAuthRedirect('/tr/football-quiz/arsenal?next=https://evil.test')).toBe('/tr/football-quiz/arsenal');
    expect(normalizePostAuthRedirect('//evil.test/tr')).toBeNull();
    expect(normalizePostAuthRedirect('/tr/../../auth')).toBeNull();
    rememberPostAuthRedirect('/tr/football-quiz/arsenal');
    expect(getPostAuthEntryRoute(completeUser)).toBe('/tr/football-quiz/arsenal');
    expect(peekPostAuthRedirect()).toBeNull();
  });

  it('normalizes friend room invite paths', () => {
    expect(normalizePostAuthRedirect('/friend/room/abc123')).toBe('/friend/room/ABC123');
    expect(normalizePostAuthRedirect('/friend/room/ABC123/')).toBe('/friend/room/ABC123');
    expect(normalizePostAuthRedirect('https://evil.test/friend/room/ABC123')).toBeNull();
    expect(normalizePostAuthRedirect('/friend/room/a')).toBeNull();
    expect(normalizePostAuthRedirect('/friend/room/ABC-123')).toBeNull();
  });

  it('accepts internal game entry points and public locale pages, nothing else', () => {
    expect(normalizePostAuthRedirect('/play')).toBe('/play');
    expect(normalizePostAuthRedirect('/play/friend')).toBe('/play/friend');
    expect(normalizePostAuthRedirect('/auction')).toBe('/auction');
    expect(normalizePostAuthRedirect('/pistas')).toBe('/pistas');
    expect(normalizePostAuthRedirect('/ultimo')).toBe('/ultimo');
    expect(normalizePostAuthRedirect('/en/football-games/auction')).toBe('/en/football-games/auction');
    expect(normalizePostAuthRedirect('/es/juegos-de-futbol/subasta/')).toBe('/es/juegos-de-futbol/subasta');
    expect(normalizePostAuthRedirect('/daily/challenges/money-drop')).toBe('/daily/challenges/money-drop');
    expect(normalizePostAuthRedirect('/en/football-games/auction?x=1#play')).toBe('/en/football-games/auction');
    expect(normalizePostAuthRedirect('/settings')).toBeNull();
    expect(normalizePostAuthRedirect('//evil.test/en')).toBeNull();
    expect(normalizePostAuthRedirect('https://evil.test/en')).toBeNull();
    expect(normalizePostAuthRedirect('/en/football-games/a/b/c')).toBeNull();
  });

  it('extracts backend-compatible codes from copied invite links', () => {
    expect(extractFriendInviteCode('abc123')).toBe('ABC123');
    expect(extractFriendInviteCode('https://quizball.test/friend/room/abc123')).toBe('ABC123');
    expect(extractFriendInviteCode('quizball.test/friend/room/abc123')).toBe('ABC123');
    expect(extractFriendInviteCode('Join me: https://quizball.test/friend/room/abc123?utm=share')).toBe('ABC123');
    expect(extractFriendInviteCode('Join me: https://quizball.test/friend/room/abc123.')).toBe('ABC123');
    expect(extractFriendInviteCode('/friend/room/abc123')).toBe('ABC123');
    expect(extractFriendInviteCode('https://quizball.test/friend/room/abc-123')).toBeNull();
  });

  it('routes incomplete users to onboarding and complete users to pending invite', () => {
    rememberPostAuthRedirect('/friend/room/abc123');

    expect(getPostAuthEntryRoute(incompleteUser)).toBe('/onboarding');
    expect(getPostAuthEntryRoute(completeUser)).toBe('/friend/room/ABC123');
    expect(getPostAuthEntryRoute(completeUser)).toBe('/play');
  });
  it("whoever leaves a page to sign in comes back to the day and the country its address names, and to nothing else in it", () => {
    const from = (address: string, path = address.split("?")[0]!) => { window.history.replaceState(null, "", address); return normalizePostAuthRedirect(pageWithLinkedDay(path)); };
    for (const game of ["daily-grid", "ortak-futbolcu", "football-tenable", "horserace"]) {
      expect(from(`/${game}?dia=2027-01-08&c=tr`)).toBe(`/${game}?dia=2027-01-08&c=tr`);
      expect(from(`/${game}?utm_source=x&c=tr&dia=2027-01-08`)).toBe(`/${game}?dia=2027-01-08&c=tr`);
      expect(from(`/${game}?dia=2027-01-08&c=//evil.example`)).toBe(`/${game}`);
      expect(from(`/${game}?c=tr`)).toBe(`/${game}`);
      expect(from(`/${game}?dia=2027-01-08&c=tr&challenge=abc123XY`)).toBe(`/${game}?dia=2027-01-08&c=tr`);
    }
    expect(from("/football-draft?challenge=abc123XY")).toBe("/football-draft?challenge=abc123XY");
    expect(from("/minuto?dia=2027-01-08")).toBe("/minuto");
    // The public page of a game, in every alphabet, and a room a friend sent: never lost to what else the address says.
    expect(from("/en/football-horse-race?jugar=1&dia=2027-01-08&c=tr")).toBe("/en/football-horse-race?dia=2027-01-08&c=tr");
    expect(from(`/ar/${encodeURIComponent("لعبة")}?dia=2027-01-08&c=tr`)).toBe("/ar/لعبة?dia=2027-01-08&c=tr");
    expect(from("/en/football-horse-race?dia=2027-01-08&c=//evil.example")).toBe("/en/football-horse-race");
    expect(from("/friend/room/abc123?dia=2027-01-08")).toBe("/friend/room/ABC123");
    // The sign-in page leads on to what it was opened for, and nowhere else.
    expect(from(`/play?signin=1&next=${encodeURIComponent("/horserace?dia=2027-01-08&c=tr")}`)).toBe("/horserace?dia=2027-01-08&c=tr");
    expect(from("/play?signin=1&next=https%3A%2F%2Fevil.example")).toBe("/play");
    expect(from("/play?next=%2Fhorserace")).toBe("/play");
    // The address is already another page's.
    expect(from("/daily-grid?dia=2027-01-08&c=tr", "/horserace")).toBe("/horserace");
    window.history.replaceState(null, "", "/");
  });
  it("a press that leads to sign-in leaves nothing of an earlier one behind, also from a page nobody returns to", () => {
    rememberPostAuthRedirect("/horserace?dia=2027-01-08&c=tr");
    rememberForSignIn("/ranked2");
    expect(peekPostAuthRedirect()).toBeNull();
    rememberForSignIn("/daily-grid");
    expect(consumePostAuthRedirect()).toBe("/daily-grid");
  });
  it("keeps a Football Draft challenge or past day, and nothing else in a query", () => {
    expect(normalizePostAuthRedirect("/football-draft?challenge=abc123XY")).toBe("/football-draft?challenge=abc123XY");
    expect(normalizePostAuthRedirect("/football-draft?dia=2026-11-01")).toBe("/football-draft?dia=2026-11-01");
    expect(normalizePostAuthRedirect("/football-draft?next=https://evil.example")).toBe("/football-draft");
    expect(normalizePostAuthRedirect("/football-draft?challenge=../../x")).toBe("/football-draft");
  });
});
