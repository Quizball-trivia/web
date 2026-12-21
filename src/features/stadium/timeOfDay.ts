/**
 * Day, dusk or night for the 3D stadium from the player's own clock: a rough sunrise/sunset per month (no location
 * permission; southern-hemisphere time zones get the opposite season). Dusk runs from an hour before sunset to half an
 * hour after it, and the same round sunrise. `?time=day|dusk|night` overrides it (dev).
 *
 * Opt-in: today's Quiz Match keeps its night stadium until a scene passes `time={useMatchTimeOfDay()}` to Stadium3D
 * (ZoneMatch3DScene's TeamStadium / MixedStadium, and the staged games' MatchStage) and lights itself from TIME_LIGHT.
 */

import { useSyncExternalStore } from 'react';

export type TimeOfDay = 'day' | 'dusk' | 'night';
export const TIMES: TimeOfDay[] = ['day', 'dusk', 'night'];

/** Local sunrise and sunset (hours, daylight saving included) around 40° north, by month. */
const SUNRISE = [7.9, 7.5, 7.0, 7.1, 6.5, 6.1, 6.3, 6.7, 7.2, 7.7, 7.4, 7.9];
const SUNSET = [17.4, 18.0, 18.6, 20.0, 20.5, 21.0, 21.0, 20.5, 19.7, 18.8, 17.4, 17.1];

const SOUTHERN = /^(America\/(Sao_Paulo|Argentina|Buenos_Aires|Montevideo|Santiago|Asuncion|La_Paz|Lima|Bahia|Recife|Fortaleza|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho)|Australia\/|Pacific\/Auckland|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Lusaka))/;

function southern(): boolean {
  try {
    return SOUTHERN.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');
  } catch {
    return false;
  }
}

export function timeOfDayAt(date: Date, southernHemisphere = false): TimeOfDay {
  const month = (date.getMonth() + (southernHemisphere ? 6 : 0)) % 12;
  const h = date.getHours() + date.getMinutes() / 60;
  const rise = SUNRISE[month];
  const set = SUNSET[month];
  if (h >= set - 1 && h < set + 0.5) return 'dusk';
  if (h >= rise - 0.5 && h < rise + 0.5) return 'dusk';
  if (h >= set + 0.5 || h < rise - 0.5) return 'night';
  return 'day';
}

function override(): TimeOfDay | null {
  const t = new URLSearchParams(window.location.search).get('time');
  return t === 'day' || t === 'dusk' || t === 'night' ? t : null;
}

const read = (): TimeOfDay => override() ?? timeOfDayAt(new Date(), southern());

/** Re-read once a minute (a match can run across sunset). */
function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}

/** The player's time of day; 'night' while server-rendering (today's look). */
export function useMatchTimeOfDay(): TimeOfDay {
  return useSyncExternalStore(subscribe, read, () => 'night');
}

/** Scene lights for each time (the host's hemisphere + sun + fill), and the sky colour behind a canvas. */
export const TIME_LIGHT: Record<TimeOfDay, { hemi: number; sun: number; fill: number; sunColor: string; background: string }> = {
  day: { hemi: 0.95, sun: 1.6, fill: 0.7, sunColor: '#fff8ec', background: '#8fc0e4' },
  dusk: { hemi: 0.7, sun: 1.05, fill: 0.45, sunColor: '#ffc89a', background: '#2b2a4a' },
  night: { hemi: 0.55, sun: 0.8, fill: 0.35, sunColor: '#dfe8ff', background: '#07111d' },
};
