import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareWhatsApp } from './shareWhatsApp';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('WhatsApp result links', () => {
  it.each([
    '/r/pf-12-0-rrrrrrrrrr-ka',
    '/r/12-2-gggrrr-fr',
    '/football-games/what-minute?utm_source=share&utm_medium=minuto&dia=2026-12-18',
  ])('opens the device handler with a public result URL for %s', (path) => {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_APP', '1');
    const send = vi.fn();
    const open = vi.fn();
    vi.stubGlobal('open', open);
    vi.stubGlobal('quizball', { site: 'https://staging.quizball.io/', send });
    const score = '⚽️ 2/10 & შედეგი\n';
    shareWhatsApp(score + window.location.origin + path);
    expect(open).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledOnce();
    const [message] = send.mock.calls[0];
    expect(message.type).toBe('external');
    const url = new URL(message.url);
    expect(url.origin).toBe('https://wa.me');
    expect([...url.searchParams]).toEqual([['text', score + 'https://staging.quizball.io' + path]]);
  });

  it('keeps the isolated popup on web', () => {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_APP', '0');
    const open = vi.fn();
    vi.stubGlobal('open', open);
    const text = '3/10\nhttps://quizball.io/r/example';
    shareWhatsApp(text);
    expect(open).toHaveBeenCalledWith('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
  });
});
