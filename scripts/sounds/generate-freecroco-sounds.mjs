#!/usr/bin/env node
// Makes the Freecroco game sounds with ElevenLabs Sound Effects into public/sounds/freecroco/<name>.mp3.
// Usage: node --env-file=.env scripts/sounds/generate-freecroco-sounds.mjs [--out <folder>] [name …]
// Existing files are kept unless named. Needs ffmpeg: every take loses its leading silence, so a hit lands on its frame.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** seconds, prompt, prompt influence. */
const SOUNDS = {
  safe: [0.7, 'Quick light touch on a football followed by one bright short bell ding, satisfying, no voice', 0.65],
  scout: [0.8, 'Short clean radar ping, scanning, soft electronic, no voice', 0.7],
  spotted: [0.7, 'Danger marked, short low double knock with a muted alert tone, no voice', 0.65],
  tackle: [1.4, 'Hard sliding football tackle, body thud on grass then a short sharp referee whistle and crowd groan, no voice', 0.6],
  bank: [1.3, 'Points banked in a quiz show, quick rising sparkle ending in a solid cash register style ding, no coins, no voice', 0.6],
  win: [2.4, 'Football quiz show victory sting, short confident brass hit with stadium crowd cheer, clean ending, no vocals', 0.5],
  zero: [1.2, 'Soft low disappointed two note descending tone, gentle, round over, no voice', 0.6],
  swipe: [0.5, 'Quick paper card swiped off a table, light airy whoosh with a soft flick, dry, no voice', 0.65],
  right: [0.9, 'Correct answer in a fun quiz game, two bright warm marimba notes jumping up with a small sparkle, happy, clean ending, no voice', 0.6],
  wrong: [0.8, 'Wrong answer in a fun quiz game, two quick descending muted trumpet and marimba notes, playful, mid range, not harsh, no bass, no voice', 0.6],
  pop: [0.5, 'Single round bubble pop with a tiny bright pluck, tactile interface sound, dry, no voice', 0.65],
  pin: [0.5, 'Map pin pressed into a wooden board, short woody tock, dry, close, no voice', 0.7],
  count: [1, 'Mechanical split flap scoreboard rattling fast through its numbers then one clear click stop, bright, close, no voice', 0.65],
  perfect: [1.8, 'Perfect round in a quiz show, quick rising bright bells into a warm brass chord with short crowd cheer, clean ending, no vocals', 0.55],
  open: [0.9, 'Quiz show tile flips open, bright airy rising swoosh into a clear glassy hit, no bass, no voice', 0.6],
  dribble: [0.9, 'Footballer dribbles past a defender, three quick crisp ball taps with grass swishes and a fast airy whoosh, bright, close, no bass, no crowd, no voice', 0.6],
  timeup: [0.9, 'Time is up in a quiz game, soft short double buzzer with a wooden clock stop, not harsh, no voice', 0.6],
  stamp: [0.6, 'Heavy rubber stamp slammed on paper on a wooden desk, one firm satisfying thump, dry, no voice', 0.7],
  print: [1, 'Loud close label printer zip then a crisp plastic click, bright, dry, no voice', 0.6],
  reveal: [1.8, 'Football card game star player reveal, fast shimmering riser into a bright golden impact and short sparkle tail, exciting, no voice', 0.55],
  found: [0.6, 'Answer slotted into a list in a word game, quick wooden slide then a bright small bell, positive, no voice', 0.65],
  station: [0.7, 'Next stop on a journey, soft quick whoosh ending on one warm vibraphone note, no voice', 0.6],
  busted: [1.2, 'Liar caught in a quiz show, comic brass stab with a bright bell hit, playful, clean ending, no voice', 0.6],
  climb: [0.6, 'One quick step up in a game, short bright rising pluck glide, happy, clean ending, no voice', 0.65],
  goal: [2.8, 'Football hits the back of the net, net swish, then stadium crowd explodes in a roar, clean fade out, no commentary', 0.6],
  lock: [0.8, 'Answer locked in at the perfect moment, tight metallic snap with a bright high chime, no voice', 0.65],
};

const args = process.argv.slice(2);
const at = args.indexOf('--out');
const OUT = at >= 0 ? resolve(args.splice(at, 2)[1]) : fileURLToPath(new URL('../../public/sounds/freecroco', import.meta.url));
const key = (process.env.ELEVENLABS_API_KEY ?? '').trim();
if (!key) { console.error('No ELEVENLABS_API_KEY.'); process.exit(1); }
const unknown = args.filter((name) => !SOUNDS[name]);
if (unknown.length) { console.error(`Unknown: ${unknown.join(', ')}`); process.exit(1); }

mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'freecroco-'));
const queue = args.length ? args : Object.keys(SOUNDS).filter((name) => !existsSync(join(OUT, `${name}.mp3`)));
let failed = 0;

async function make(name) {
  const [duration_seconds, text, prompt_influence] = SOUNDS[name];
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, duration_seconds, prompt_influence, model_id: 'eleven_text_to_sound_v3' }),
    }).catch((error) => ({ ok: false, status: 0, text: async () => String(error) }));
    if (res.ok) {
      const raw = join(tmp, `${name}.mp3`), ready = join(OUT, `.${name}-new`);
      writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
      const filters = 'silenceremove=start_periods=1:start_threshold=-38dB,loudnorm=I=-16:TP=-1.5';
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', filters, '-ar', '44100', '-b:a', '96k', `${ready}.mp3`]);
      renameSync(`${ready}.mp3`, join(OUT, `${name}.mp3`));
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
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await make(queue.shift()); }));
rmSync(tmp, { recursive: true });
process.exit(failed ? 1 : 0);
