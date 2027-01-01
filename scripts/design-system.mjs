#!/usr/bin/env node
/**
 * Keeps class names inside the Quizball system (docs/design-system.md).
 *
 *   node scripts/design-system.mjs          lists what is outside the system, exits 1 if anything is
 *   node scripts/design-system.mjs --fix    rewrites it (run this on an older branch before merging staging)
 *   node scripts/design-system.mjs --fix src/features/store   only these paths
 *
 * It only rewrites Tailwind class names. Inline styles, canvas and 3D colours are not touched.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Separate brands, developer pages, tests, and the small moving pictures of each game (drawings, not interface). */
const SKIP = /__tests__|\.test\.|\/dev\/|\/demos\/|\/playground\/|\/studio\/|features\/(ads-site|five-demo|partner|zone-match-legacy)\/|\/snippets\/|QuizMatchClip|app\/ads-site\/|api\.generated/;
/** Cards, kits and trophies drawn with HTML: their tiny lettering is part of the picture. */
const ART = /features\/(fifa-universe|awards|stickers|flair|card-animations|stadium|stadiums|balls|season-road)\/|Fut|FUT|TinyCard|MiniCard|Trophy|Jersey|Shirt|Wrapper|PackArt|Scoreboard3D/;
/** Text drawn straight over a moving 3D scene needs its outline to be readable. */
const SCENE = /features\/(zone-match|zone-match-legacy|possession|auction2|sky-shot|ttt-3d|stage|stage-games|search-stage|match-intro|showdown|stadium)\//;

const size = (px) => px < 13 ? 'xs' : px < 15 ? 'sm' : px < 18 ? 'base' : px < 23 ? 'xl' : px < 33 ? '3xl' : px < 49 ? '4xl' : px < 65 ? '6xl' : '7xl';
const px = (value, unit) => Number(value) * (unit === 'rem' ? 16 : 1);
const START = '(?<=["\'`\\s])((?:[\\w\\-\\[\\]=&>:.()*,%@/]+:)?!?)';
const END = '(?=["\'`\\s])';
const GAP = '[ \\t]?';

/** Each rule: name, pattern, replacement (null result = leave it as it is). */
const RULES = [
  ['picture ground', / bg-\[url\((['"]?)\/assets\/bg-pattern\.webp\1\)\](?: bg-cover| bg-center| bg-fixed| bg-no-repeat)*/g, () => ''],
  ['text size', new RegExp(`${START}text-\\[([\\d.]+)(px|rem)\\]((?:\\/[\\w.\\[\\]]+)?)${END}`, 'g'), (m, v, n, unit, lh, file) => px(n, unit) < 10 && ART.test(file) ? null : `${v}text-${size(px(n, unit))}${lh}`],
  ['letter spacing', new RegExp(`${START}-?tracking-(?:\\[[^\\]]+\\]|tight(?:er)?|normal|wide(?:r|st)?)${END}${GAP}`, 'g'), () => ''],
  ['capitals', new RegExp(`${START}(?:uppercase|normal-case)${END}${GAP}`, 'g'), () => ''],
  ['corner', new RegExp(`${START}rounded((?:-[tblrse]{1,2})?)-\\[([\\d.]+)(px|rem|%)\\]${END}`, 'g'), (m, v, side, n, unit) => unit === '%' ? (Number(n) >= 50 ? `${v}rounded${side}-full` : null) : px(n, unit) < 5 ? null : `${v}rounded${side}-${px(n, unit) < 12 ? 'lg' : 'xl'}`],
  ['shadow', new RegExp(`${START}shadow-\\[((?!inset_0_0_0_)[^\\]]*[_][^\\]]*)\\]${END}${GAP}`, 'g'), () => ''],
  ['drop shadow', new RegExp(`${START}drop-shadow-\\[[^\\]]*\\]${END}${GAP}`, 'g'), (m, v, a, b, file) => SCENE.test(file) ? null : ''],
  ['text strength', new RegExp(`${START}(text|placeholder|placeholder:text)-white\\/(\\d+)${END}`, 'g'), (m, v, p, n) => n >= 85 ? `${v}${p}-white` : n >= 55 ? (n === '70' ? null : `${v}${p}-white/70`) : (n === '50' || n < 20 ? null : `${v}${p}-white/50`)],
  ['line colour', new RegExp(`${START}(border(?:-[tblrxyse])?|divide|ring)-white\\/(?:\\[[\\d.]+\\]|[1-4]?\\d)${END}`, 'g'), (m, v, p) => `${v}${p}-line`],
  // Three steps of the line colour over whatever is behind: a panel on the page, a raised part on a panel, a pressed part.
  ['fill', new RegExp(`${START}bg-white\\/(\\[[\\d.]+\\]|[\\d.]+)${END}`, 'g'), (m, v, raw) => { const n = raw[0] === '[' ? Number(raw.slice(1, -1)) * 100 : Number(raw); return n > 40 ? null : `${v}bg-line/${n <= 6 ? 30 : n <= 14 ? 50 : 80}`; }],
];

const GO = /(?<=[\s"'])bg-brand-(?:green(?:-light|-bright|-deep)?)(?=[\s"'])/;
const SECOND = /(?<=[\s"'])bg-brand-(?:blue|cyan|orange|purple|cyan-deep)(?=[\s"'])/;
/** A button's plain className: green and yellow both mean "go" (yellow); blue, cyan, orange and purple are second buttons. */
function buttons(source, hits) {
  return source.replace(/(<(?:button|Link|a|m\.button|motion\.button|Button|PrefetchLink)\b(?:[^<>]|=>|\{[^{}]*\}){0,900}?className=(?:\{cn\(\s*)?)("[^"]*")/g, (all, head, cls) => {
    let next = cls;
    if (GO.test(next)) next = next.replace(GO, 'bg-brand-yellow').replace(/(?<=[\s"])text-(?:white|black)(?=[\s"])/, 'text-play-ink').replace(/hover:bg-brand-green[\w-]*/g, 'hover:bg-brand-yellow-deep');
    else if (SECOND.test(next)) next = next.replace(SECOND, 'bg-raised').replace(/(?<=[\s"])text-black(?=[\s"])/, 'text-white').replace(/hover:bg-brand-(?:blue|cyan|orange|purple)[\w/-]*/g, 'hover:bg-line');
    // A text button has the system's corner; only faces, icons and chips are round.
    if (/(?<=[\s"])bg-(?:brand-yellow|raised|brand-red[\w-]*)(?=[\s"])/.test(next) && /(?<=[\s"])(?:px-\d|w-full|flex-1)/.test(next)) next = next.replace(/(?<=[\s"])rounded-full(?=[\s"])/, 'rounded-xl');
    // Buttons speak in bold, in three heights: 40, 48, 56.
    if (/(?<=[\s"])bg-(?:brand-yellow|raised|brand-red[\w-]*|friends)(?=[\s"])/.test(next) && /(?<=[\s"])(?:px-\d|w-full|flex-1)/.test(next)) next = next.replace(/(?<=[\s"])font-(?:medium|semibold|normal)(?=[\s"])/, 'font-bold').replace(/(?<=[\s"])(min-)?h-(9|11|13|15|16)(?=[\s"])/, (m, min = '', n) => `${min}h-${{ 9: 10, 11: 12, 13: 12, 15: 14, 16: 14 }[n]}`);
    if (next !== cls) { hits.push(['button colour', cls.slice(0, 90)]); return head + next; }
    return all;
  });
}
/** The same button rule for class strings kept in a constant or a condition: a solid brand fill that has a hover fill is a button. */
function loose(source, hits) {
  return source.replace(/(["'`])((?:(?!\1)[^\n$])*)\1/g, (all, q, cls) => {
    let next = cls;
    if (/(?:^|\s)bg-brand-(?:green|green-light)(?=\s)/.test(cls) && /hover:bg-brand-green/.test(cls)) next = next.replace(/(^|\s)bg-brand-green(?:-light)?(?=\s)/, '$1bg-brand-yellow').replace(/hover:bg-brand-green[\w/-]*/g, 'hover:bg-brand-yellow-deep').replace(/(^|\s)text-(?:white|black|surface-page)(?=\s|$)/, '$1text-play-ink');
    else if (/(?:^|\s)bg-brand-(?:blue|cyan|orange|purple)(?=\s)/.test(cls) && /hover:bg-brand-(?:blue|cyan|orange|purple)/.test(cls)) next = next.replace(/(^|\s)bg-brand-(?:blue|cyan|orange|purple)(?=\s)/, '$1bg-raised').replace(/hover:bg-brand-[\w/-]*/g, 'hover:bg-line').replace(/(^|\s)text-(?:black|play-ink)(?=\s|$)/, '$1text-white');
    if (/(?:^|\s)bg-(?:brand-yellow|raised)(?=\s)/.test(next) && /(?:^|\s)hover:bg-/.test(next) && /(?:^|\s)px-\d/.test(next)) next = next.replace(/(^|\s)rounded-full(?=\s|$)/, '$1rounded-xl');
    // Titles are bold.
    if (/(?:^|\s)text-(?:xl|2xl|3xl|4xl|5xl|6xl|7xl)(?=\s|$)/.test(next)) next = next.replace(/(^|\s)font-(?:medium|semibold)(?=\s|$)/, '$1font-bold');
    if (/(?:^|\s)placeholder:/.test(next)) next = next.replace(/(^|\s)bg-(?:brand-blue|line\/\d+|black\/\d+)(?=\s|$)/, '$1bg-raised');
    // Cream text needs the deeper red behind it.
    if (/(?:^|\s)text-white(?=\s|$)/.test(next)) next = next.replace(/(^|\s)bg-brand-red(?:-soft)?(?=\s|$)/, '$1bg-tictactoe');
    if (next !== cls) hits.push(['button, title or field', cls.slice(0, 90)]);
    return q + next + q;
  });
}
/** A filled panel has no outline: the fill is the edge. (An outline stays on fields and on outlined buttons, which have no fill.) */
function panels(source, hits) {
  return source.replace(/(["'`])((?:(?!\1)[^\n$])*)\1/g, (all, q, cls) => {
    const has = (re) => re.test(` ${cls} `);
    if (!has(/ border /) || !has(/ border-line /) || !has(/ rounded(?:-\S+)? /) || !has(/ bg-(?:line\/\d+|surface\S*|raised|card|store-card|play-panel|rank-panel|black\/\d+) /) || has(/ (?:border-dashed|outline-none|placeholder:\S+) /)) return all;
    hits.push(['outline on a panel', cls.slice(0, 90)]);
    return q + cls.replace(/(^|\s)border(?=\s|$)/, '$1').replace(/(^|\s)border-line(?=\s|$)/, '$1').replace(/ {2,}/g, ' ').trim() + q;
  });
}
/** Win and loss are light colours: text on them is ink. */
function onColour(source, hits) {
  return source.replace(/(["'`])((?:(?!\1)[^\n$])*)\1/g, (all, q, cls) => {
    if (!/(?:^|\s)bg-brand-(?:green(?:-light|-bright|-deep)?|red(?:-soft|-light)?|orange|gold|yellow)(?=\s|$)/.test(cls) || !/(?:^|\s)text-white(?=\s|$)/.test(cls)) return all;
    hits.push(['text on colour', cls.slice(0, 90)]);
    return q + cls.replace(/(^|\s)text-white(?=\s|$)/, '$1text-play-ink') + q;
  });
}

export function convert(source, file) {
  const hits = [];
  let out = source;
  const rewrite = (line) => /^\s*(?:\/\/|\*|\/\*|\{\/\*)|textTransform/.test(line) ? line : RULES.reduce((text, [name, pattern, fn]) => text.replace(pattern, (...a) => {
    const groups = a.slice(0, a.findIndex((x, i) => i > 0 && typeof x === 'number'));
    while (groups.length < 4) groups.push(undefined);
    const next = name === 'text size' ? fn(...groups.slice(0, 5), file) : name === 'drop shadow' ? fn(groups[0], groups[1], 0, 0, file) : fn(...groups);
    if (next === null || next === a[0]) return a[0];
    hits.push([name, a[0].trim()]);
    return next;
  }), line);
  out = out.split('\n').map(rewrite).join('\n');
  out = panels(onColour(loose(buttons(out, hits), hits), hits), hits);
  return { out, hits };
}

function files(dir) {
  if (fs.statSync(dir).isFile()) return [dir];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const fix = args.includes('--fix');
  const roots = args.filter((a) => !a.startsWith('--'));
  let total = 0, touched = 0;
  const kinds = {};
  for (const file of (roots.length ? roots.map((r) => path.resolve(r)) : [path.join(ROOT, 'src')]).flatMap(files)) {
    const name = path.relative(ROOT, file);
    if (SKIP.test(`/${name}`)) continue;
    const source = fs.readFileSync(file, 'utf8');
    const { out, hits } = convert(source, name);
    if (!hits.length) continue;
    total += hits.length; touched += 1;
    for (const [k] of hits) kinds[k] = (kinds[k] ?? 0) + 1;
    if (fix) fs.writeFileSync(file, out);
    else for (const [k, text] of hits.slice(0, 5)) console.log(`${name}: ${k}: ${text}`);
  }
  console.log(`${fix ? 'Rewrote' : 'Found'} ${total} class names in ${touched} files`, kinds);
  if (!fix && total) process.exitCode = 1;
}
