/**
 * Takes the store's pictures of the home stadiums from /dev/grounds: node scripts/stadium-shots.mjs <dev server url> <set>
 * [ids]. Needs playwright-core and Chrome (neither is a dependency: PLAYWRIGHT_CORE=<a folder that has it>). Writes
 * public/assets/stadium/shots/<id>-<card|wide>-<set>.webp; then change SET in features/stadiums/StadiumPhoto.tsx.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';

const [base, set, only] = process.argv.slice(2);
if (!base || !set) throw new Error('Usage: node scripts/stadium-shots.mjs <dev server url> <set> [ids]');
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_CORE ?? process.cwd(), '/'))('playwright-core');
const catalogue = readFileSync('src/features/stadiums/catalog.ts', 'utf8');
const ids = only?.split(',') ?? [...new Set([...catalogue.matchAll(/\bid: ["'](\w+)["']/g)].map((m) => m[1]))];
const out = 'public/assets/stadium/shots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const queue = [...ids];
await Promise.all(Array.from({ length: 3 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  for (let id = queue.shift(); id; id = queue.shift()) {
    await page.goto(`${base}/dev/grounds?shot=1&ground=${id}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await page.waitForSelector('html[data-ground-painted]', { state: 'attached', timeout: 60_000 });
    await page.addStyleTag({ content: 'nextjs-portal,.tsqd-parent-container{display:none!important}' });
    await page.waitForTimeout(1800);
    const png = await page.locator('canvas').screenshot({ type: 'png' });
    const sizes = await Promise.all([['card', 640, 72], ['wide', 1280, 74]].map(([size, width, quality]) =>
      sharp(png).resize({ width }).webp({ quality, effort: 6, smartSubsample: true }).toFile(`${out}/${id}-${size}-${set}.webp`)));
    console.log(id, sizes.map((s) => `${Math.round(s.size / 1024)} KB`).join(' '));
  }
}));
await browser.close();
