#!/usr/bin/env node
// Records the Auction 2.0 host's Georgian lines with ElevenLabs into public/sounds/auction/host/ka/<id>.mp3.
//
//   node scripts/generate-auction2-host-voice.mjs            # only the lines not recorded yet
//   node scripts/generate-auction2-host-voice.mjs --force    # every line again
//   node scripts/generate-auction2-host-voice.mjs sold-1     # just these lines, again
//   node scripts/generate-auction2-host-voice.mjs --prune    # also delete recordings of lines no longer in the script
//
// Needs ELEVENLABS_API_KEY in the environment. The voice is found by name ("Nika") unless
// ELEVENLABS_HOST_VOICE_ID is set. Besides the lines in hostLines.ka.json it records one call per
// bid amount ("bid-<millions>"), from the lowest bid to HOST_BID_MAX_M.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public/sounds/auction/host/ka');
const lines = JSON.parse(readFileSync(join(root, 'src/features/auction2/host/hostLines.ka.json'), 'utf8'));

// Must match HOST_BID_MIN_M / HOST_BID_MAX_M in src/features/auction2/host/cues.ts.
const BID_MIN_M = 3;
const BID_MAX_M = 200;

const UNITS = ['', 'ერთი', 'ორი', 'სამი', 'ოთხი', 'ხუთი', 'ექვსი', 'შვიდი', 'რვა', 'ცხრა', 'ათი', 'თერთმეტი', 'თორმეტი', 'ცამეტი', 'თოთხმეტი', 'თხუთმეტი', 'თექვსმეტი', 'ჩვიდმეტი', 'თვრამეტი', 'ცხრამეტი'];
const TWENTIES = ['', 'ოც', 'ორმოც', 'სამოც', 'ოთხმოც'];
const HUNDREDS = ['', 'ას', 'ორას', 'სამას', 'ოთხას', 'ხუთას'];

/** Georgian counts in twenties: 75 is "three-twenties-and-fifteen". */
export function georgianNumber(n) {
  if (!Number.isInteger(n) || n < 1 || n > 599) throw new Error(`No Georgian number for ${n}`);
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (rest === 0) return `${HUNDREDS[hundreds]}ი`;
  const twenties = Math.floor(rest / 20);
  const units = rest % 20;
  const below = twenties === 0 ? UNITS[units] : units === 0 ? `${TWENTIES[twenties]}ი` : `${TWENTIES[twenties]}და${UNITS[units]}`;
  return hundreds ? `${HUNDREDS[hundreds]} ${below}` : below;
}

// The number alone, as an auctioneer calls it: bids come quickly and a long call falls behind them.
for (let m = BID_MIN_M; m <= BID_MAX_M; m++) lines[`bid-${m}`] = `${georgianNumber(m)}!`;

const args = process.argv.slice(2);
if (args.includes('--list')) {
  for (const [id, text] of Object.entries(lines)) console.log(`${id}\t${text}`);
  process.exit(0);
}

// Recordings of lines that are no longer in the script.
if (args.includes('--prune')) {
  const stale = existsSync(outDir) ? readdirSync(outDir).filter((file) => file.endsWith('.mp3') && !(file.slice(0, -4) in lines)) : [];
  for (const file of stale) rmSync(join(outDir, file));
  console.log(`Removed ${stale.length} recordings no longer in the script.`);
}

const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error('No ELEVENLABS_API_KEY in the environment.');
  process.exit(1);
}
const model = process.env.ELEVENLABS_HOST_MODEL || 'eleven_v4';
const voiceName = process.env.ELEVENLABS_HOST_VOICE_NAME || 'Nika';
const headers = { 'xi-api-key': key, 'content-type': 'application/json' };

async function findVoice() {
  const id = process.env.ELEVENLABS_HOST_VOICE_ID;
  if (id) return id;
  const res = await fetch(`https://api.elevenlabs.io/v2/voices?search=${encodeURIComponent(voiceName)}&page_size=100`, { headers });
  if (!res.ok) throw new Error(`voices ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const { voices = [] } = await res.json();
  const exact = voices.filter((v) => v.name?.trim().toLowerCase() === voiceName.toLowerCase());
  const found = exact.length ? exact : voices;
  if (found.length !== 1) {
    throw new Error(`Expected one voice named "${voiceName}", found ${found.length}: ${found.map((v) => `${v.name} (${v.voice_id})`).join(', ') || 'none'}. Set ELEVENLABS_HOST_VOICE_ID.`);
  }
  return found[0].voice_id;
}

const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));
const unknown = only.filter((id) => !(id in lines));
if (unknown.length) {
  console.error(`Unknown line ids: ${unknown.join(', ')}`);
  process.exit(1);
}
const ids = (only.length ? only : Object.keys(lines)).filter((id) => force || only.length || !existsSync(join(outDir, `${id}.mp3`)));
if (!ids.length) {
  console.log('Every line is already recorded.');
  process.exit(0);
}

const voiceId = await findVoice();
mkdirSync(outDir, { recursive: true });
let failed = 0;
for (const id of ids) {
  let res = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: lines[id], model_id: model, language_code: 'ka', voice_settings: { stability: 0.4, similarity_boost: 0.75 } }),
      signal: AbortSignal.timeout(120_000),
    }).catch((error) => ({ ok: false, status: 0, text: async () => String(error) }));
    if (res.ok || (res.status !== 429 && res.status < 500 && res.status !== 0)) break;
    await new Promise((resolve) => setTimeout(resolve, 5_000 * (attempt + 1)));
  }
  if (!res.ok) {
    failed += 1;
    console.error(`✗ ${id}: ${res.status} ${(await res.text()).slice(0, 300)}`);
    // Out of credits or a refused key will not get better on the next line.
    if (res.status === 401 || res.status === 402) break;
    continue;
  }
  writeFileSync(join(outDir, `${id}.mp3`), Buffer.from(await res.arrayBuffer()));
  console.log(`✓ ${id}  ${lines[id]}`);
}
console.log(`${ids.length - failed}/${ids.length} recorded with voice ${voiceId}, model ${model}.`);
process.exit(failed ? 1 : 0);
