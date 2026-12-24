import { build } from 'vite';
import tailwind from '@tailwindcss/postcss';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import sharp from 'sharp';
import { basename, dirname, extname, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '..');
const out = resolve(root, '../mobile-app/game-client/season3');
const pages = {};
for (const group of ['app', 'fullscreen']) {
  const dir = resolve(root, 'src/app/(' + group + ')');
  for (const file of readdirSync(dir, { recursive: true })) {
    if (!file.endsWith('/page.tsx') || file.startsWith('dev/') || file.startsWith('auction-packs/')) continue;
    const path = '/' + file.slice(0, -9);
    if (['/play', '/leaderboard', '/play/game/[slug]', '/sala/[matchId]', '/duelo/[matchId]'].includes(path))
      continue;
    pages[path] = { file: resolve(dir, file), group };
  }
}
const routeCode =
  'export default {' +
  Object.entries(pages)
    .map(
      ([path, { file, group }]) =>
        JSON.stringify(path) +
        ': [' +
        JSON.stringify(group) +
        ', () => import(' +
        JSON.stringify(file) +
        ')]',
    )
    .join(',') +
  '}';
const aliases = Object.fromEntries(
  ['link', 'image', 'dynamic', 'navigation', 'font/local'].map((key) => [
    'next/' + key,
    resolve(here, key.replace('/', '-') + '.jsx'),
  ]),
);
await build({
  root: here,
  configFile: false,
  envFile: false,
  publicDir: false,
  // The native SafeAreaView already reserves the status and gesture bars.
  // Android WebView can still report the full window insets after a deep link.
  // Change declarations only, preserving the generated Tailwind selectors.
  css: {
    postcss: {
      plugins: [
        tailwind({ base: root }),
        {
          postcssPlugin: 'native-safe-area',
          OnceExit(sheet) {
            sheet.walkDecls((decl) => {
              decl.value = decl.value.replace(
                /env\(safe-area-inset-(top|bottom|left|right)(?:,[^)]*)?\)/g,
                '0px',
              );
            });
          },
        },
      ],
    },
  },
  resolve: {
    alias: {
      ...aliases,
      '@/lib/auth/supabase': resolve(here, 'session.js'),
      '@/features/auth/GuestAuthDialog': resolve(here, 'session.js'),
      '@': resolve(root, 'src'),
    },
  },
  plugins: [
    {
      name: 'quizball-phone',
      transform(code, id) {
        if (id.endsWith('/src/lib/config.ts'))
          return code.replace(
            "export const CLIENT_PLATFORM = 'web' as const;",
            'export const CLIENT_PLATFORM = window.quizball.platform;',
          );
      },
      resolveId(id) {
        if (id === 'mobile-routes') return '\0mobile-routes';
      },
      load(id) {
        if (id === '\0mobile-routes') return routeCode;
      },
    },
  ],
  define: {
    'process.env.NEXT_PUBLIC_API_URL': 'window.quizball.api',
    'process.env.NEXT_PUBLIC_SUPABASE_URL': 'window.quizball.supabase',
    'process.env.NEXT_PUBLIC_FEATURE_EVENTS_ENABLED': '"true"',
    'process.env.NEXT_PUBLIC_SITE_URL': 'window.quizball.site',
    'process.env.NEXT_PUBLIC_ZONE_BOT': 'window.quizball.zoneBot',
    'process.env.NEXT_PUBLIC_NATIVE_ZONE_RATED': 'window.quizball.zoneRated',
    'process.env.NEXT_PUBLIC_NATIVE_ZONE_QUEUE': 'window.quizball.zoneQueue',
    'process.env.NEXT_PUBLIC_ROOM_GAMES_DISABLED': 'window.quizball.disabledRooms',
    'process.env.NEXT_PUBLIC_SEASON_3': '"1"',
    'process.env.NEXT_PUBLIC_GUEST_LOBBIES': '"1"',
    'process.env.NEXT_PUBLIC_DUEL_GAMES': 'window.quizball.enabledDuels',
    'process.env.NEXT_PUBLIC_NATIVE_APP': '"1"',
    'process.env.NODE_ENV': '"production"',
    'process.env': '{}',
  },
  build: {
    target: ['safari15.1', 'chrome99'],
    outDir: out,
    emptyOutDir: true,
    assetsDir: 'client',
    reportCompressedSize: false,
  },
});
// Skip email art and superseded demo backdrops. Keep the actual game rigs and stadiums.
const unused = new Set(
  [
    'brand/email',
    'download',
    'demos/road-to-goal-stadium-v2.png',
    'demos/road-to-goal-stadium-cartoon-v3.png',
    'demos/final-third-stadium-cartoon-v1.png',
  ].map((file) => resolve(root, 'public/assets', file)),
);
const updatedPreviews = new Set(
  JSON.parse(readFileSync(resolve(root, 'src/features/play/season3/previewVersions.json'), 'utf8')),
);
function includeAsset(file) {
  if (unused.has(file)) return false;
  if (basename(dirname(dirname(file))) !== 'play-previews') return true;
  // Its clip has a new name (pistas-who-am-i); the old one only stays for pages people still have open.
  if (/^pistas\.(mp4|webp)$/.test(basename(file))) return false;
  const useLatest = updatedPreviews.has(basename(file, extname(file)));
  return basename(dirname(file)) === (useLatest ? 'v6' : 'v5');
}
for (const dir of ['assets', 'sounds', 'buscaminas', 'clubs', 'fonts', 'data']) {
  cpSync(resolve(root, 'public', dir), resolve(out, dir), {
    recursive: true,
    filter: includeAsset,
  });
}
// Grid manager portraits only appear as small tiles. Keep their original
// URLs and orientation, but avoid shipping and decoding camera-size JPEGs.
const managers = resolve(out, 'assets/football-grid/managers');
for (const file of readdirSync(managers).filter((file) => /[.]jpe?g$/i.test(file))) {
  const path = resolve(managers, file);
  const bytes = readFileSync(path);
  const image = sharp(bytes);
  const { width, height } = await image.metadata();
  if (Math.max(width, height) <= 512) continue;
  const tile = await image
    .rotate()
    .resize({ width: 512, height: 512, fit: 'inside' })
    .jpeg({ quality: 86 })
    .toBuffer();
  if (tile.length < bytes.length) writeFileSync(path, tile);
}
// The private sticker artwork goes into the binary, never into the public web checkout.
const stickerSource = process.env.QUIZBALL_STICKER_ART || resolve(root, 'public/dev-data/flair-panini');
for (const dir of ['art', 'thumb']) {
  const files = readdirSync(resolve(stickerSource, dir)).filter((file) => /^[a-z0-9_-]+[.]webp$/i.test(file));
  if (!files.length) throw Error('Missing Quizball sticker art in ' + stickerSource);
  for (const file of files)
    cpSync(resolve(stickerSource, dir, file), resolve(out, 'dev-data/flair-panini', dir, file));
}
const digest = createHash('sha256');
const paths = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => resolve(f.parentPath, f.name).slice(out.length + 1))
  .sort();
for (const path of paths) {
  digest.update(path).update(readFileSync(resolve(out, path)));
}
writeFileSync(resolve(out, 'version.txt'), digest.digest('hex'));
console.log('Packaged', Object.keys(pages).length, 'file routes and shared game assets.');
