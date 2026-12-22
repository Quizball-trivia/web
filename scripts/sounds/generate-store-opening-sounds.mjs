#!/usr/bin/env node
// Makes the store-opening sounds with ElevenLabs Sound Effects into public/sounds/opening/<name>.mp3.
// Usage: node --env-file=.env scripts/sounds/generate-store-opening-sounds.mjs [name …]
//        or --key-file <path> instead of the variable. Existing files are kept unless named.
// Needs ffmpeg: every take loses its leading silence (so a hit lands on its frame) and is levelled.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = new URL('../../public/sounds/opening/', import.meta.url).pathname;
/** seconds, prompt, prompt influence. */
const SOUNDS = {
  'crowd-roar': [5, 'Huge football stadium crowd explodes celebrating a last minute goal, instant massive roar, no music, no commentary', 0.5],
  rush: [0.9, 'Fast cinematic whoosh passing by the camera from front to back, clean', 0.6],
  impact: [1.8, 'Deep cinematic sports broadcast impact hit, sub bass boom with short tail, premium trailer sound', 0.6],
  'pack-shake': [0.8, 'Foil trading card pack being shaken and crinkled quickly in hand, close mic', 0.7],
  'pack-rip': [1, 'Foil trading card pack ripped open in one fast tear, crisp, close mic', 0.7],
  'cards-burst': [0.9, 'Stack of glossy trading cards flying out and fanning onto a table, fast flutter', 0.6],
  'card-flip': [0.5, 'Single thick glossy trading card snapping over, crisp satisfying flip, very short', 0.7],
  drumroll: [1.8, 'Tight snare drum roll building tension, sports show reveal, ends abruptly', 0.7],
  star: [2.4, 'Premium legendary item reveal in a football video game, bright brass and shimmering hit, triumphant, short', 0.5],
  coins: [1.4, 'Shower of heavy gold coins pouring onto a pile, bright metallic, game reward', 0.6],
  finale: [3.5, 'Triumphant football broadcast ident sting, brass, drums and stadium clap, confident ending, no vocals', 0.5],
};

const args = process.argv.slice(2);
const at = args.indexOf('--key-file');
const key = (at >= 0 ? readFileSync(args.splice(at, 2)[1], 'utf8') : process.env.ELEVENLABS_API_KEY ?? '').trim();
if (!key) { console.error('No ELEVENLABS_API_KEY.'); process.exit(1); }
const unknown = args.filter((name) => !SOUNDS[name]);
if (unknown.length) { console.error(`Unknown: ${unknown.join(', ')}`); process.exit(1); }

mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'opening-'));
const todo = (args.length ? args : Object.keys(SOUNDS).filter((name) => !existsSync(`${OUT}${name}.mp3`)));
let failed = 0;

async function make(name) {
  const [duration_seconds, text, prompt_influence] = SOUNDS[name];
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
      method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, duration_seconds, prompt_influence, model_id: 'eleven_text_to_sound_v3' }),
    }).catch((error) => ({ ok: false, status: 0, text: async () => String(error) }));
    if (res.ok) {
      const raw = join(tmp, `${name}.mp3`);
      writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
      const filters = 'silenceremove=start_periods=1:start_threshold=-38dB,loudnorm=I=-16:TP=-1.5';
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
