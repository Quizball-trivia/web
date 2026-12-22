import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface FakeHowl { tell: (event: string) => void; fail: () => void; refuse: boolean; src: string; loaded: boolean; playing: boolean; starts: number; resumes: number; volume: number; load: () => void; stopped: number }
const howls = vi.hoisted(() => [] as FakeHowl[]);
const muteAll = vi.hoisted(() => vi.fn());
const slow = vi.hoisted(() => ({ on: false }));
/** The browser's audio: locked until the first tap. */
const audio = vi.hoisted(() => ({ ctx: null as null | { state: string }, state: 'running', _autoResume: () => undefined }));

vi.mock('howler', () => ({
  Howler: Object.assign(audio, { mute: muteAll, volume: vi.fn() }),
  Howl: vi.fn(function FakeHowlClass(config: { src: string[]; volume: number; onload?: () => void; onloaderror?: () => void; onplayerror?: () => void }) {
    const listeners: Record<string, () => void> = {};
    const fake: FakeHowl = { tell: (event) => listeners[event]?.(), fail: () => config.onloaderror?.(), refuse: false, src: config.src[0], loaded: !slow.on, playing: false, starts: 0, resumes: 0, volume: config.volume, stopped: 0,
      load: () => { fake.loaded = true; config.onload?.(); } };
    howls.push(fake);
    return {
      state: () => (fake.loaded ? 'loaded' : 'loading'),
      on: (event: string, listener: () => void) => { listeners[event] = listener; },
      once: (event: string, listener: () => void) => { listeners[event] = listener; },
      play: (id?: number) => { if (fake.refuse) { config.onplayerror?.(); return 7; } fake.playing = true; if (id === undefined) fake.starts += 1; else fake.resumes += 1; return 7; },
      pause: () => { fake.playing = false; },
      stop: () => { fake.playing = false; fake.stopped += 1; },
      volume: (value?: number) => { if (value !== undefined) fake.volume = value; return fake.volume; },
      fade: (_from: number, to: number) => { fake.volume = to; },
      unload: vi.fn(),
    };
  }),
}));

const load = async () => {
  const sounds = await import('../gameSounds');
  const prefs = await import('@/lib/preferences/userPreferences');
  const hooks = await import('../useGameSounds');
  return { ...sounds, ...prefs, ...hooks };
};
const track = (name: 'match' | 'search') => howls.find((howl) => howl.src.includes(name === 'match' ? 'anthem' : 'search'));
const hide = (hidden: boolean) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: hidden ? 'hidden' : 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('gameSounds', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    window.localStorage.clear();
    howls.length = 0;
    slow.on = false;
    audio.ctx = null;
    audio.state = 'running';
    muteAll.mockClear();
  });
  afterEach(() => { hide(false); vi.useRealTimers(); });

  it('neither plays nor downloads anything while muted, and starts what the screen wanted when unmuted', async () => {
    window.localStorage.setItem('quizball_audio_muted', 'true');
    const s = await load();
    s.preloadAll(); s.preloadSfx('kick'); s.preloadBgm('match'); s.playBgm('match'); s.playSfx('whistle');
    expect(howls).toHaveLength(0);
    s.setMuted(false);
    expect(track('match')).toMatchObject({ playing: true, starts: 1 });
  });

  it('obeys the music and effects switches whatever a game asks for', async () => {
    const s = await load();
    s.setUserPreferences({ musicEnabled: false });
    s.playBgm('match');
    s.playSfx('kick');
    expect(howls.map((howl) => howl.src)).toEqual(['/sounds/kick.mp3']);
    s.setUserPreferences({ musicEnabled: true, soundEnabled: false });
    expect(track('match')?.playing).toBe(true);
    s.playSfx('whistle');
    expect(howls.some((howl) => howl.src.includes('whistle'))).toBe(false);
    expect(howls[0].stopped).toBe(1);
  });

  it('pauses on mute, in the background and when music is switched off, and goes on from the same place', async () => {
    const s = await load();
    s.playBgm('match');
    const song = track('match')!;
    s.setMuted(true); expect(song.playing).toBe(false);
    s.setMuted(false); expect(song.playing).toBe(true);
    hide(true); expect(song.playing).toBe(false);
    s.setMuted(true); hide(false); expect(song.playing).toBe(false);
    s.setMuted(false); expect(song.playing).toBe(true);
    s.setUserPreferences({ musicEnabled: false }); expect(song.playing).toBe(false);
    s.setUserPreferences({ musicEnabled: true });
    expect(song).toMatchObject({ playing: true, starts: 1, resumes: 3 });
  });

  it('does not begin the song again when it is asked for twice or a screen lets go of it for a moment', async () => {
    const s = await load();
    s.playBgm('match'); s.playBgm('match');
    s.stopBgm(400); s.playBgm('match');
    vi.advanceTimersByTime(1_000);
    const song = track('match')!;
    expect(song).toMatchObject({ playing: true, starts: 1, volume: 0.015 });
    s.stopBgm(400);
    vi.advanceTimersByTime(500);
    expect(song.playing).toBe(false);
    vi.advanceTimersByTime(5 * 60_000);
    s.playBgm('match');
    expect(song).toMatchObject({ playing: true, starts: 1 });
    s.stopBgm();
    vi.advanceTimersByTime(11 * 60_000);
    s.playBgm('match');
    expect(song).toMatchObject({ playing: true, starts: 2 });
  });

  it('starts once when the download arrives, and not at all if the match is over by then', async () => {
    slow.on = true;
    const s = await load();
    s.playBgm('match'); s.playBgm('match');
    const song = track('match')!;
    expect(song.starts).toBe(0);
    song.load(); song.load();
    expect(song.starts).toBe(1);
    s.playBgm('search'); s.stopBgm();
    track('search')!.load();
    expect(track('search')!.starts).toBe(0);
    expect(song.playing).toBe(false);
  });

  it('keeps the player\'s choice across visits and follows a change made in another tab', async () => {
    const s = await load();
    s.setMuted(true);
    expect(window.localStorage.getItem('quizball_audio_muted')).toBe('true');
    s.setMuted(false);
    s.playBgm('match');
    window.localStorage.setItem('quizball_audio_muted', 'true');
    window.dispatchEvent(new StorageEvent('storage', { key: 'quizball_audio_muted' }));
    expect(track('match')?.playing).toBe(false);
    vi.resetModules();
    expect((await load()).isMuted()).toBe(true);
  });

  it('switches one kind of sound on without the other, and the one button always does something', async () => {
    const s = await load();
    s.setMuted(true);
    s.setAudioChannel('effects', true);
    expect([s.isMusicOn(), s.areEffectsOn(), s.isMuted()]).toEqual([false, true, false]);
    s.setAudioChannel('effects', false);
    expect(s.isMuted()).toBe(true);
    expect(s.toggleMute()).toBe(false);
    expect([s.isMusicOn(), s.areEffectsOn()]).toEqual([true, true]);
  });

  it('starts nothing on a page whose audio is still locked, and once when the first tap unlocks it', async () => {
    audio.ctx = { state: 'suspended' };
    audio.state = 'suspended';
    const s = await load();
    s.playBgm('match');
    const song = track('match')!;
    hide(true); hide(false); hide(true); hide(false);
    s.setMuted(true); s.setMuted(false);
    expect(song).toMatchObject({ playing: false, starts: 0, resumes: 0 });
    audio.ctx.state = 'running';
    audio.state = 'running';
    song.tell('resume');
    expect(song).toMatchObject({ playing: true, starts: 1, resumes: 0 });
    s.stopBgm();
    expect(song.playing).toBe(false);
  });

  it('tries again after the browser refused, or after a download that failed', async () => {
    slow.on = true;
    const s = await load();
    s.playBgm('match');
    howls[0].fail();
    s.playBgm('match');
    expect(howls).toHaveLength(2);
    howls[1].refuse = true;
    howls[1].load();
    expect(howls[1].playing).toBe(false);
    howls[1].refuse = false;
    window.dispatchEvent(new Event('pointerdown'));
    expect(howls[1]).toMatchObject({ playing: true, starts: 1 });
  });

  it('drops an effect asked for while the audio is locked, and downloads a failed one again', async () => {
    const s = await load();
    s.playSfx('kick');
    howls[0].fail();
    s.playSfx('kick');
    expect(howls).toHaveLength(2);
    audio.ctx = { state: 'suspended' };
    s.playSfx('whistle');
    expect(howls).toHaveLength(2);
  });

  it('keeps the song\'s place through a search nobody heard', async () => {
    const s = await load();
    s.playBgm('match');
    s.setUserPreferences({ musicEnabled: false });
    s.stopBgm(); s.playBgm('search'); s.stopBgm();
    s.setUserPreferences({ musicEnabled: true });
    s.playBgm('match');
    expect(track('match')).toMatchObject({ playing: true, starts: 1 });
  });

  it('never lets the search and the match be heard together', async () => {
    const s = await load();
    const search = renderHook(() => s.useBgm('search', true));
    s.preloadBgm('match');
    search.unmount();
    expect(track('search')!.playing).toBe(true); // fading out
    renderHook(() => s.useBgm('match', true));
    expect([track('search')!.playing, track('match')!.playing]).toEqual([false, true]);
  });

  it('carries the song from one screen to the next and stops with the last', async () => {
    const s = await load();
    const search = renderHook(({ on }) => s.useBgm('search', on), { initialProps: { on: true } });
    const outer = renderHook(() => s.useBgm('match', true));
    search.rerender({ on: false });
    const inner = renderHook(() => s.useBgm('match', true));
    inner.unmount();
    const song = track('match')!;
    expect(song).toMatchObject({ playing: true, starts: 1, resumes: 0 });
    expect(track('search')!.playing).toBe(false);
    outer.unmount();
    act(() => { vi.advanceTimersByTime(500); });
    expect(song.playing).toBe(false);
  });
});
