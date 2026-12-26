import countries from '@/data/football-grid/launch-assets/countries.json';
import { footballGridAssetUrl } from '@/lib/football-grid/assets';

/** A footballer's country as the suggestions show it: its flag (when the game has one) and its name in the reader's language. */
export interface NationFlag {
  src: string | null;
  label: string;
}

interface Country { id: string; labelEn: string; labelKa?: string; labelRu?: string; assetPath: string }

const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`.]/g, '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();

const BY_ID = new Map((countries as Country[]).map((country) => [country.id, country]));
const BY_NAME = new Map((countries as Country[]).map((country) => [plain(country.labelEn), country]));

/** Spellings the players table uses that differ from the flag list's own. */
const OTHER_NAMES: Record<string, string> = {
  turkey: 'tr', turkiye: 'tr', 'czech republic': 'cz', 'ivory coast': 'ci', 'cote divoire': 'ci', 'dr congo': 'cd', 'congo dr': 'cd',
  'democratic republic of the congo': 'cd', congo: 'cg', 'republic of the congo': 'cg', 'republic of ireland': 'ie', usa: 'us',
  'united states of america': 'us', 'korea republic': 'kr', 'republic of korea': 'kr', 'korea south': 'kr', 'korea north': 'kp',
  'korea dpr': 'kp', holland: 'nl', 'the netherlands': 'nl', 'bosnia herzegovina': 'ba', 'bosnia and herzegovina': 'ba', 'cape verde islands': 'cv',
  'the gambia': 'gm', gambia: 'gm', 'china pr': 'cn', russia: 'ru', iran: 'ir', syria: 'sy', macedonia: 'mk', 'north macedonia': 'mk',
  'trinidad and tobago': 'tt', 'antigua and barbuda': 'ag', 'saint kitts and nevis': 'kn', 'st kitts and nevis': 'kn', 'sao tome and principe': 'st',
  'guinea bissau': 'gw', 'equatorial guinea': 'gq', swaziland: 'sz', eswatini: 'sz', 'united kingdom': 'gb', 'great britain': 'gb',
  curacao: 'cw', kosovo: 'xk', palestine: 'ps', tanzania: 'tz', venezuela: 've', bolivia: 'bo', moldova: 'md', vietnam: 'vn', laos: 'la',
  brunei: 'bn', 'hong kong': 'hk', macau: 'mo', taiwan: 'tw', 'chinese taipei': 'tw', 'faroe islands': 'fo', 'new zealand': 'nz',
};
/** The home nations play under their own flags, and under three-letter codes of their own. */
const FOOTBALL_CODES: Record<string, string> = { eng: 'gb-eng', sco: 'gb-sct', wal: 'gb-wls', nir: 'gb-nir' };

function find(nat: string | undefined, natCode: string | undefined): Country | null {
  const code = natCode?.trim().toLowerCase();
  // The name decides before a two-letter code: "GB" for an Englishman must not put the Union flag on him.
  const name = nat ? plain(nat) : '';
  return (name && (BY_NAME.get(name) ?? BY_ID.get(OTHER_NAMES[name] ?? ''))) || (code && (BY_ID.get(code) ?? BY_ID.get(FOOTBALL_CODES[code] ?? ''))) || null;
}

/** Null when nothing is known about his country. Without a flag the name alone is shown. */
export function nationFlag(facts: { nat?: string; natCode?: string }, locale: string): NationFlag | null {
  const country = find(facts.nat, facts.natCode);
  if (!country) return facts.nat ? { src: null, label: facts.nat } : null;
  let label = locale === 'ka' ? country.labelKa : locale === 'ru' ? country.labelRu : undefined;
  if (!label && locale !== 'en' && /^[a-z]{2}$/.test(country.id)) {
    try {
      label = new Intl.DisplayNames([locale], { type: 'region' }).of(country.id.toUpperCase());
    } catch { /* an engine without the names keeps the English one */ }
  }
  return { src: footballGridAssetUrl(country.assetPath), label: label || country.labelEn };
}
