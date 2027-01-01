#!/usr/bin/env node
// Makes Kickoff's match sounds with ElevenLabs Sound Effects into public/sounds/kickoff/<name>.m4a.
// Usage: node scripts/sounds/generate-kickoff-sounds.mjs --key-file <path> [name …]   (or ELEVENLABS_API_KEY)
// Existing files are kept unless named. Needs macOS (afconvert): every take loses its leading silence, so a hit lands
// on its moment, is cut to length with a short fade and levelled.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../public/sounds/kickoff/', import.meta.url));
/** seconds asked for, seconds kept, peak level (0–1), prompt; `loop`: made to repeat without a seam. */
const SOUNDS = {
  'rival-in': [0.6, 0.45, 0.8, 'Single short bright wooden pop with a tiny upward pitch, game interface notification, clean, no reverb'],
  tick: [0.5, 0.2, 0.7, 'One single tight dry clock tick, wooden stopwatch, close microphone, tense quiz show'],
  ban: [0.8, 0.7, 0.9, 'One heavy rubber stamp slammed on a wooden desk, single punchy hit, close, dry'],
  lock: [0.5, 0.4, 0.8, 'One solid metal padlock click snapping shut, crisp and satisfying, very short, dry'],
  'coin-flip': [1.2, 1.1, 0.7, 'Metal coin flicked into the air by a thumb, bright ring and fast spinning shimmer, no landing'],
  'coin-land': [1, 0.9, 0.85, 'Heavy metal coin lands on a hard table, one clear clink and a very quick settle'],
  goal: [3.5, 3.4, 0.95, 'Football hits the goal net and a huge stadium crowd instantly explodes with joy, no music, no commentary'],
  conceded: [2.5, 2.4, 0.7, 'Large football stadium home crowd groans in disappointment after conceding a goal, distant away fans cheering, no commentary'],
  save: [1.8, 1.7, 0.9, 'Goalkeeper gloves slap a hard football shot away, loud leather thud, then stadium crowd gasps ooh'],
  miss: [2, 1.9, 0.75, 'Football stadium crowd collective disappointed ohhh after a shot misses the goal, no commentary'],
  tackle: [0.7, 0.6, 0.85, 'Football tackle on grass, boots hit the ball, one short dull thud with a scrape of turf'],
  crowd: [10, 10, 0.55, 'Football stadium crowd, steady excited murmur and distant chanting, constant level, no whistle, no commentary, no music', 'loop'],
};

const args = process.argv.slice(2);
const at = args.indexOf('--key-file');
const key = (at >= 0 ? readFileSync(args.splice(at, 2)[1], 'utf8') : process.env.ELEVENLABS_API_KEY ?? '').trim();
if (!key) { console.error('No ELEVENLABS_API_KEY.'); process.exit(1); }
const unknown = args.filter((name) => !SOUNDS[name]);
if (unknown.length) { console.error(`Unknown: ${unknown.join(', ')}`); process.exit(1); }

const RATE = 44_100;
mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'kickoff-'));

/** 16-bit mono samples in and out of a WAV file. */
function samplesOf(wav) {
  const data = wav.indexOf('data', 12, 'latin1');
  const size = wav.readUInt32LE(data + 4);
  return Float32Array.from({ length: Math.floor(size / 2) }, (_, i) => wav.readInt16LE(data + 8 + i * 2) / 32_768);
}
function wavOf(samples) {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + samples.length * 2, 4); out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
  out.write('data', 36); out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32_767), 44 + i * 2));
  return out;
}
function finish(raw, keepS, peak, loop) {
  const loudest = raw.reduce((max, v) => Math.max(max, Math.abs(v)), 0) || 1;
  const start = loop ? 0 : Math.max(0, raw.findIndex((v) => Math.abs(v) > loudest * 0.06) - Math.round(RATE * 0.004));
  let cut = raw.slice(start, start + Math.round(keepS * RATE));
  if (loop) {
    // The end is laid over the beginning, so it comes round without a step.
    const fade = RATE;
    const body = cut.slice(0, cut.length - fade);
    for (let i = 0; i < fade; i++) body[i] = body[i] * Math.sqrt(i / fade) + cut[cut.length - fade + i] * Math.sqrt(1 - i / fade);
    cut = body;
  } else {
    const fade = Math.min(cut.length, Math.round(RATE * Math.min(0.5, keepS * 0.35)));
    for (let i = 0; i < fade; i++) cut[cut.length - 1 - i] *= i / fade;
  }
  return cut.map((v) => (v / loudest) * peak);
}

async function make(name) {
  const [duration_seconds, keep, peak, text, loop] = SOUNDS[name];
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, duration_seconds, prompt_influence: 0.6 }),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  const [mp3, wav, trimmed] = ['mp3', 'wav', 'trim.wav'].map((ext) => join(tmp, `${name}.${ext}`));
  writeFileSync(mp3, Buffer.from(await res.arrayBuffer()));
  execFileSync('afconvert', ['-f', 'WAVE', '-d', `LEI16@${RATE}`, '-c', '1', mp3, wav]);
  writeFileSync(trimmed, wavOf(finish(samplesOf(readFileSync(wav)), keep, peak, loop === 'loop')));
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', trimmed, `${OUT}${name}.m4a`]);
  console.log('made', name);
}

let failed = 0;
for (const name of args.length ? args : Object.keys(SOUNDS).filter((n) => !existsSync(`${OUT}${n}.m4a`))) {
  await make(name).catch((error) => { failed++; console.error(String(error)); });
}
rmSync(tmp, { recursive: true });
process.exit(failed ? 1 : 0);
