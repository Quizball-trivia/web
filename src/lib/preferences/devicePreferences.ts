import { getUserPreferences, setUserPreferences, subscribeUserPreferences, type UserPreferences } from './userPreferences';

const deviceKeys = ['soundEnabled', 'musicEnabled', 'pingIndicatorEnabled'] as const;
type DevicePreferences = Pick<UserPreferences, (typeof deviceKeys)[number]>;

// The native app owns device settings. Preserve preferences that live only
// in the game client, such as the Auction host's voice. Older apps don't seed.
export function connectDevicePreferences(
  seed: DevicePreferences | null | undefined,
  send: (message: { type: 'preferences'; changes: Partial<DevicePreferences> }) => void,
) {
  if (seed === undefined) return;
  const initial = seed ?? getUserPreferences();
  if (!deviceKeys.every(key => typeof initial[key] === 'boolean')) return;
  const { soundEnabled, musicEnabled, pingIndicatorEnabled } = initial;
  const settings = { soundEnabled, musicEnabled, pingIndicatorEnabled };
  // On upgrade keep previous game audio choices if the native preference
  // store has never been initialized. Do not import account-specific fields.
  if (seed === null) send({ type: 'preferences', changes: settings });
  let previous = seed === null ? initial : setUserPreferences(settings);
  return subscribeUserPreferences(() => {
    const current = getUserPreferences();
    const changes: Partial<DevicePreferences> = {};
    for (const key of deviceKeys) {
      if (previous[key] !== current[key]) changes[key] = current[key];
    }
    previous = current;
    if (Object.keys(changes).length) send({ type: 'preferences', changes });
  });
}
