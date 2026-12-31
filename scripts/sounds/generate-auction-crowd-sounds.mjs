#!/usr/bin/env node
// Makes the crowd of the Auction's simulated matches with ElevenLabs Sound Effects into public/sounds/auction/crowd/<name>.mp3.
// Usage: node --env-file=.env scripts/sounds/generate-auction-crowd-sounds.mjs [name …]
//        or --key-file <path> instead of the variable. Existing files are kept unless named.
// Needs ffmpeg.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../public/sounds/auction/crowd/', import.meta.url));
/**
 * seconds, prompt, prompt influence, and how the take was cut. Every take is different: the ones in the repo were the
 * best of four (the swell has to rise all through, the penalty has to be a crowd and not one voice).
 */
const SOUNDS = {
  build: [8, 'Inside a packed football stadium: 60,000 fans, constant low crowd murmur that slowly and steadily swells louder and louder into a tense roar at the very end, crescendo, crowd ambience only', 0.7,
    "atrim=2.5:6.3,asetpts=PTS-STARTPTS,volume='if(gt(t,2.2),pow(10,(t-2.2)*6/20),1)':eval=frame,alimiter=limit=0.9,afade=t=out:st=3.4:d=0.4,loudnorm=I=-18:TP=-1.5:LRA=20"],
  groan: [2.2, 'Huge football stadium crowd reacts to a near miss, collective disappointed ooooh groan that falls away, no music, no commentary', 0.6,
    'silenceremove=start_periods=1:start_threshold=-38dB,loudnorm=I=-18:TP=-1.5'],
  penalty: [4, '60,000 football fans in a packed stadium erupt all at once in a massive roar, huge crowd noise, wide stereo stadium recording, crowd ambience only, no single voice', 0.7,
    'atrim=0:2.6,afade=t=out:st=1.4:d=1.2,loudnorm=I=-18:TP=-1.5'],
};

const args = process.argv.slice(2);
const at = args.indexOf('--key-file');
const key = (at >= 0 ? readFileSync(args.splice(at, 2)[1], 'utf8') : process.env.ELEVENLABS_API_KEY ?? '').trim();
if (!key) { console.error('No ELEVENLABS_API_KEY.'); process.exit(1); }
const unknown = args.filter((name) => !SOUNDS[name]);
if (unknown.length) { console.error(`Unknown: ${unknown.join(', ')}`); process.exit(1); }

mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'crowd-'));
const todo = (args.length ? args : Object.keys(SOUNDS).filter((name) => !existsSync(`${OUT}${name}.mp3`)));
let failed = 0;

async function make(name) {
  const [duration_seconds, text, prompt_influence, filters] = SOUNDS[name];
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, duration_seconds, prompt_influence, model_id: 'eleven_text_to_sound_v3' }),
    }).catch((error) => ({ ok: false, status: 0, text: async () => String(error) }));
    if (res.ok) {
      const raw = join(tmp, `${name}.mp3`);
      writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', filters, '-ar', '44100', '-b:a', '96k', `${OUT}${name}.mp3`]);
      console.log('made', name);
      return;
    }
    const body = (await res.text()).slice(0, 300);
    if ((res.status === 0 || res.status === 429 || res.status >= 500) && attempt < 4) { await new Promise((r) => setTimeout(r, 2000 * attempt)); continue; }
    failed++;
    console.error('failed', name, res.status, body);
    return;
  }
}
// Three at a time: the lower plans' concurrency limit.
const queue = [...todo];
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await make(queue.shift()); }));
rmSync(tmp, { recursive: true });
process.exit(failed ? 1 : 0);
