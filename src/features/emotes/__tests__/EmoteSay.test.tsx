import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('../EmoteTray', () => ({ EmoteTray: ({ onSend }: { onSend: (kind: string) => void }) => <button type="button" data-emote-tray onClick={() => onSend('gg')}>tray</button> }));

import { EmoteSay, trayPlace } from '../EmoteSay';

afterEach(cleanup);
const phone = { width: 390, height: 664 };
const at = (top: number, left = 100) => ({ top, bottom: top + 44, left });

it('opens under the button where there is room, over it near the foot, and inside the screen either way', () => {
  expect(trayPlace(at(100), phone)).toMatchObject({ top: 156, left: 58, width: 320, maxHeight: 400 });
  const low = trayPlace(at(560), phone)!;
  expect(low.top).toBeUndefined();
  expect(low).toMatchObject({ bottom: 116, maxHeight: 400 });
  const sideways = trayPlace(at(200), { width: 740, height: 360 })!;
  expect(sideways).toMatchObject({ bottom: 172, maxHeight: 176 });
  expect(trayPlace(at(100, 380), { width: 320, height: 568 })).toMatchObject({ left: 12, width: 296 });
});

it('opens over a button that has the question under it, where there is room to use it there', () => {
  const tall = { width: 390, height: 844 };
  expect(trayPlace(at(304, 330), tall)).toHaveProperty('top');
  expect(trayPlace(at(304, 330), tall, true)).toMatchObject({ bottom: 552, maxHeight: 280 });
  expect(trayPlace(at(182, 330), phone, true)).toMatchObject({ top: 238 });
});

it('has no place once the button has scrolled away', () => {
  expect(trayPlace(at(-60), phone)).toBeNull();
  expect(trayPlace(at(700), phone)).toBeNull();
});

it('stands on the page itself, outside a moved card, and goes while the match is covered', () => {
  const onSend = vi.fn();
  const say = (hidden: boolean) => <div data-testid="card" style={{ transform: 'translateY(20px)' }}><EmoteSay owned={['gg' as never]} place={'won' as never} matchId="m" onSend={onSend} tail="mouth" hidden={hidden} /></div>;
  const view = render(say(false));
  fireEvent.click(screen.getByLabelText('emotes.say'));
  const tray = screen.getByText('tray');
  expect(screen.getByTestId('card')).not.toContainElement(tray);
  fireEvent.pointerDown(tray);
  fireEvent.click(tray);
  expect(onSend).toHaveBeenCalledWith('gg');
  fireEvent.click(screen.getByLabelText('emotes.say'));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.getByLabelText('emotes.say')).toHaveFocus();
  const expanded = () => screen.getByLabelText('emotes.say').getAttribute('aria-expanded');
  fireEvent.click(screen.getByLabelText('emotes.say'));
  expect(expanded()).toBe('true');
  view.rerender(say(true));
  expect(expanded()).toBe('false');
  view.rerender(say(false));
  expect(expanded()).toBe('false');
});

it('makes way for a window that takes the focus', () => {
  render(<><EmoteSay owned={['gg' as never]} place={'won' as never} matchId="m" onSend={() => {}} tail="mouth" /><button type="button">Stay</button></>);
  fireEvent.click(screen.getByLabelText('emotes.say'));
  fireEvent.focusIn(screen.getByText('Stay'));
  expect(screen.getByLabelText('emotes.say')).toHaveAttribute('aria-expanded', 'false');
});

it('keeps the keys pressed in its menu from the question behind it', () => {
  const behind = vi.fn();
  window.addEventListener('keydown', behind);
  render(<EmoteSay owned={['gg' as never]} place={'won' as never} matchId="m" onSend={() => {}} tail="mouth" />);
  fireEvent.click(screen.getByLabelText('emotes.say'));
  fireEvent.keyDown(screen.getByText('tray'), { key: '7' });
  fireEvent.keyDown(screen.getByText('tray'), { key: 'Enter' });
  expect(behind).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByText('tray'), { key: 'Escape' });
  expect(screen.getByLabelText('emotes.say')).toHaveAttribute('aria-expanded', 'false');
  window.removeEventListener('keydown', behind);
});
