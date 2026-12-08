/**
 * Managers: the last lots of the auction. Each brings one style of play, which
 * moves his side's lines by a few rating points. The numbers mirror the
 * server's; they are shown here, never applied.
 */
export const MANAGER_STYLES = {
  tiki_taka: { name: 'Tiki-taka', gk: 0, def: 0, mid: 4, att: 0 },
  gegenpress: { name: 'Gegenpress', gk: 0, def: -1, mid: 2, att: 3 },
  park_the_bus: { name: 'Park the Bus', gk: 1, def: 5, mid: 0, att: -2 },
  catenaccio: { name: 'Catenaccio', gk: 0, def: 3, mid: 1, att: 0 },
  total_football: { name: 'Total Football', gk: 0, def: 1.5, mid: 1.5, att: 1.5 },
  counter_punch: { name: 'Counter-punch', gk: 0, def: 2, mid: 0, att: 2 },
  wing_play: { name: 'Wing Play', gk: 0, def: -0.5, mid: 0, att: 4 },
  route_one: { name: 'Route One', gk: 1, def: 0, mid: 0, att: 3 },
  fortress: { name: 'Fortress', gk: 4, def: 2, mid: 0, att: 0 },
  high_line: { name: 'High Line', gk: 0, def: -2, mid: 3, att: 3 },
  man_marking: { name: 'Man Marking', gk: 0, def: 3, mid: 2, att: -1 },
  joga_bonito: { name: 'Joga Bonito', gk: 0, def: -1.5, mid: 0, att: 5 },
} as const;

export interface Auction2Manager {
  id: string;
  name: string;
  imageUrl?: string | null;
  style: string;
}

const LINES = [['att', 'FWD'], ['mid', 'MID'], ['def', 'DEF'], ['gk', 'GK']] as const;

/** A style's name, or the raw key for one this client does not know yet. */
export function styleName(style: string): string {
  return (MANAGER_STYLES as Record<string, { name: string }>)[style]?.name ?? style;
}

/** What a style does, line by line: "FWD +3 · MID +2 · DEF −1". The same in every language. */
export function styleEffect(style: string): string {
  const move = (MANAGER_STYLES as Record<string, { gk: number; def: number; mid: number; att: number }>)[style];
  if (!move) return '';
  return LINES.filter(([key]) => move[key] !== 0)
    .map(([key, label]) => `${label} ${move[key] > 0 ? '+' : '−'}${Math.abs(move[key])}`)
    .join(' · ');
}
