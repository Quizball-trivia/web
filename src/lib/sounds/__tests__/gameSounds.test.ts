import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const howlerVolumeMock = vi.hoisted(() => vi.fn());
const howlerMuteMock = vi.hoisted(() => vi.fn());
const howlInstances = vi.hoisted(() => [] as Array<{
  config: Record<string, unknown>;
  fade: ReturnType<typeof vi.fn>;
  off: ReturnType<typeof vi.fn>;
  once: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
  playing: ReturnType<typeof vi.fn>;
  state: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  unload: ReturnType<typeof vi.fn>;
  volume: ReturnType<typeof vi.fn>;
}>);
const HowlMock = vi.hoisted(() => vi.fn(function createHowlMock(config: Record<string, unknown>) {
  let currentVolume = config.volume;
  const instance = {
    config,
    fade: vi.fn(),
    off: vi.fn(),
    once: vi.fn(),
    pause: vi.fn(),
    play: vi.fn(() => 1),
    playing: vi.fn(() => false),
    state: vi.fn(() => 'loaded'),
    stop: vi.fn(),
    unload: vi.fn(),
    volume: vi.fn((nextVolume?: number) => {
      if (typeof nextVolume === 'number') {
        currentVolume = nextVolume;
        return instance;
      }
      return currentVolume;
    }),
  };
  howlInstances.push(instance);
  return instance;
}));

vi.mock('howler', () => ({
  Howl: HowlMock,
  Howler: {
    mute: howlerMuteMock,
    volume: howlerVolumeMock,
  },
}));

describe('gameSounds', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    window.localStorage.clear();
    howlInstances.length = 0;
    vi.spyOn(window, 'addEventListener');
    vi.spyOn(document, 'addEventListener');
  });

  afterEach(() => {
    for (const [type, listener, options] of vi.mocked(window.addEventListener).mock.calls) {
      window.removeEventListener(type, listener, options);
    }
    for (const [type, listener, options] of vi.mocked(document.addEventListener).mock.calls) {
      document.removeEventListener(type, listener, options);
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('does not download effects or music when the saved preference is muted', async () => {
    window.localStorage.setItem('quizball_audio_muted', 'true');
    const { preloadAll, preloadBgm, playBgm } = await import('../gameSounds');
    preloadAll();
    preloadBgm('search');
    playBgm('search');
    expect(HowlMock).not.toHaveBeenCalled();
  });

  it('loads deferred music once when the user unmutes', async () => {
    window.localStorage.setItem('quizball_audio_muted', 'true');
    const { playBgm, setMuted } = await import('../gameSounds');
    playBgm('search');
    playBgm('search');
    expect(HowlMock).not.toHaveBeenCalled();
    setMuted(false);
    expect(HowlMock).toHaveBeenCalledTimes(1);
    expect(howlInstances[0]?.config.src).toEqual(['/sounds/quizball-search.mp3']);
    expect(howlInstances[0]?.play).toHaveBeenCalledTimes(1);
  });

  it('respects unmuting effects without resuming deferred music', async () => {
    window.localStorage.setItem('quizball_audio_muted', 'true');
    const { playBgm, playSfx, setMuted } = await import('../gameSounds');
    playBgm('search');
    setMuted(false, { resumeBgm: false });
    expect(HowlMock).not.toHaveBeenCalled();
    playSfx('kick');
    expect(howlInstances[0]?.config.src).toEqual(['/sounds/elevenlabs/ball-kick.mp3']);
  });

  it('does not queue duplicate BGM plays for the same active track', async () => {
    const { playBgm } = await import('../gameSounds');

    playBgm('search');
    playBgm('search');

    expect(HowlMock).toHaveBeenCalledTimes(1);
    expect(howlInstances[0]?.play).toHaveBeenCalledTimes(1);
  });

  it('reasserts active BGM playback after unmuting if it is no longer playing', async () => {
    const { playBgm, setMuted } = await import('../gameSounds');

    playBgm('search');
    setMuted(true);
    setMuted(false);

    expect(howlerMuteMock).toHaveBeenCalledWith(true);
    expect(howlerMuteMock).toHaveBeenCalledWith(false);
    expect(howlInstances[0]?.play).toHaveBeenCalledTimes(2);
  });

  it('persists the global mute preference across module reloads', async () => {
    const { setMuted } = await import('../gameSounds');

    setMuted(true);
    expect(window.localStorage.getItem('quizball_audio_muted')).toBe('true');

    vi.resetModules();
    const { isMuted, playSfx } = await import('../gameSounds');

    expect(isMuted()).toBe(true);
    expect(howlerMuteMock).toHaveBeenCalledWith(true);

    playSfx('kick');

    expect(HowlMock).not.toHaveBeenCalledWith(expect.objectContaining({
      src: ['/sounds/elevenlabs/ball-kick.mp3'],
    }));
  });
});
