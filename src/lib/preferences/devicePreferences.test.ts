import { afterEach, expect, it, vi } from 'vitest';
import { connectDevicePreferences } from './devicePreferences';
import { getUserPreferences, setUserPreferences } from './userPreferences';

afterEach(() => localStorage.clear());

it('shares audio and ping changes without overwriting the host voice or forwarding account alerts', () => {
  const send = vi.fn();
  setUserPreferences({ hostVoiceEnabled: false, musicEnabled: true, invitesEnabled: false });
  const stop = connectDevicePreferences({ soundEnabled: true, musicEnabled: false, pingIndicatorEnabled: true }, send);
  expect(getUserPreferences()).toMatchObject({
    musicEnabled: false, soundEnabled: true, pingIndicatorEnabled: true, hostVoiceEnabled: false, invitesEnabled: false,
  });
  setUserPreferences({ musicEnabled: false, hostVoiceEnabled: true, invitesEnabled: true });
  expect(send).not.toHaveBeenCalled();
  setUserPreferences({ musicEnabled: true, soundEnabled: false });
  expect(send).toHaveBeenCalledExactlyOnceWith({ type: 'preferences', changes: { musicEnabled: true, soundEnabled: false } });
  stop?.();
  setUserPreferences({ pingIndicatorEnabled: false });
  expect(send).toHaveBeenCalledTimes(1);
});

it('keeps existing web-only choices when the device cannot read preferences', () => {
  setUserPreferences({ musicEnabled: false });
  expect(connectDevicePreferences(undefined, vi.fn())).toBeUndefined();
  expect(getUserPreferences().musicEnabled).toBe(false);
});

it('imports older WebView sound and ping choices only on a first native launch', () => {
  const send = vi.fn();
  setUserPreferences({ musicEnabled: false, soundEnabled: true, pingIndicatorEnabled: true, invitesEnabled: true, hostVoiceEnabled: false });
  const stop = connectDevicePreferences(null, send);
  expect(send).toHaveBeenCalledExactlyOnceWith({
    type: 'preferences', changes: { soundEnabled: true, musicEnabled: false, pingIndicatorEnabled: true },
  });
  expect(getUserPreferences().hostVoiceEnabled).toBe(false);
  stop?.();
});
