/** ISO 3166-1 alpha-2 codes; the names come from the browser (Intl.DisplayNames). */
const CODES = "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PS PT PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS SV SY SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VE VN YE ZA ZM ZW".split(" ");

export type Country = { code: string; name: string };

export function countries(): Country[] {
  let names: Intl.DisplayNames | null = null;
  try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch { names = null; }
  return CODES.map((code) => ({ code, name: names?.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name));
}

/** The catalogue's market for a country: its own if it is sold separately, otherwise the "every other country" one. */
export function marketForCountry(country: string | null | undefined, marketCodes: string[]): string | null {
  const code = country?.toLowerCase() ?? "";
  if (code && marketCodes.includes(code)) return code;
  if (marketCodes.includes("row")) return "row";
  return marketCodes[0] ?? null;
}
