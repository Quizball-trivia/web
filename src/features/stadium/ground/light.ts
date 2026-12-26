/** The light, sky and haze of each ground's hour. */
import type { TimeOfDay } from '../timeOfDay';

export const GROUND_LIGHT: Record<TimeOfDay, { sky: string; hemi: [string, string, number]; sun: [string, number, [number, number, number]]; fill: number; fog: [string, number, number] }> = {
  day: { sky: '#8fc6ea', hemi: ['#f4fbff', '#a9b8a0', 1.9], sun: ['#fff6e0', 1.9, [18, 36, 20]], fill: 0.5, fog: ['#b9d9ea', 95, 240] },
  dusk: { sky: '#3b3560', hemi: ['#fff1ea', '#9a9aa0', 1.7], sun: ['#ffddc2', 1.5, [-30, 22, 14]], fill: 0.5, fog: ['#4a3f63', 90, 230] },
  night: { sky: '#07111d', hemi: ['#e4edff', '#93a0a8', 1.7], sun: ['#fff8ec', 1.35, [14, 40, 24]], fill: 0.45, fog: ['#0a1424', 80, 210] },
};
