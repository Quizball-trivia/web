/**
 * Joke crests for the jerseys: each club's is a playful nod to its nickname or symbol (the Gunners get a cannon
 * firing a ball, the cockerel club an egg on a ball, the "mattress makers" a striped mattress), never its real crest.
 * Countries get a shield with their flag. Writes scripts/jerseys/crests/<id>.png (256 px tall) for make_jerseys.py.
 *
 *   node scripts/jerseys/crests.mjs
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'crests');
mkdirSync(OUT, { recursive: true });

const SHAPES = {
  shield: 'M8 6 H92 V58 C92 90 50 114 50 114 C50 114 8 90 8 58 Z',
  notched: 'M8 16 L29 6 L50 13 L71 6 L92 16 V60 C92 92 50 114 50 114 C50 114 8 92 8 60 Z',
  round: 'M50 10 A50 50 0 1 1 49.99 10 Z',
  oval: 'M50 4 C82 4 94 30 94 60 C94 92 74 116 50 116 C26 116 6 92 6 60 C6 30 18 4 50 4 Z',
  flat: 'M10 8 H90 V78 C90 98 70 112 50 112 C30 112 10 98 10 78 Z',
};

// Football with a pentagon, centred on (cx, cy).
const ball = (cx, cy, r, fill = '#fff', ink = '#111') => `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="${r * 0.12}"/>
  <polygon points="${[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return `${cx + Math.cos(a) * r * 0.42},${cy + Math.sin(a) * r * 0.42}`; }).join(' ')}" fill="${ink}"/>`;

const ICONS = {
  cannon: (c) => `<g fill="${c}"><rect x="20" y="52" width="50" height="15" rx="7" transform="rotate(-20 45 60)"/></g>
    <circle cx="38" cy="78" r="11" fill="none" stroke="${c}" stroke-width="5"/>${ball(78, 36, 9)}`,
  trident: (c) => `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><path d="M50 34 V98"/><path d="M32 30 V50 Q32 64 50 64 Q68 64 68 50 V30"/></g>
    <g fill="${c}"><polygon points="50,20 42,36 58,36"/><polygon points="32,18 25,34 39,34"/><polygon points="68,18 61,34 75,34"/></g>`,
  seagull: (c) => `<path d="M16 66 Q33 40 50 62 Q67 40 84 66" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>${ball(50, 88, 9)}`,
  crownball: (c) => `<path d="M26 54 L32 32 L43 46 L50 26 L57 46 L68 32 L74 54 Z" fill="${c}"/>${ball(50, 78, 16)}`,
  stripeball: (c) => `${ball(50, 62, 26)}`,
  cat: (c) => `<g fill="${c}"><polygon points="30,48 36,26 48,42"/><polygon points="70,48 64,26 52,42"/><circle cx="50" cy="62" r="24"/></g>
    <g fill="#111"><circle cx="41" cy="58" r="3.5"/><circle cx="59" cy="58" r="3.5"/><polygon points="46,67 54,67 50,72"/></g>
    <g stroke="#111" stroke-width="2"><path d="M28 70 H42 M58 70 H72 M30 76 L42 72 M70 76 L58 72"/></g>`,
  boat: (c) => `<path d="M22 76 H78 L68 92 H32 Z" fill="${c}"/><path d="M50 74 V28" stroke="${c}" stroke-width="4"/><path d="M53 30 L78 70 H53 Z" fill="${c}"/><path d="M47 40 L28 70 H47 Z" fill="${c}" opacity="0.75"/>`,
  bee: (c) => `<g fill="#fff" opacity="0.9"><ellipse cx="36" cy="44" rx="14" ry="9" transform="rotate(-25 36 44)"/><ellipse cx="64" cy="44" rx="14" ry="9" transform="rotate(25 64 44)"/></g>
    <ellipse cx="50" cy="66" rx="17" ry="24" fill="${c}"/><g fill="#111"><rect x="33" y="58" width="34" height="6"/><rect x="34" y="70" width="32" height="6"/><circle cx="50" cy="44" r="9"/></g>`,
  waves: (c) => `<g fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round">${[42, 60, 78].map((y) => `<path d="M20 ${y} q7.5 -9 15 0 t15 0 t15 0 t15 0"/>`).join('')}</g>`,
  paw: (c) => `<g fill="${c}"><ellipse cx="50" cy="72" rx="18" ry="15"/><circle cx="30" cy="50" r="7"/><circle cx="42" cy="40" r="7"/><circle cx="58" cy="40" r="7"/><circle cx="70" cy="50" r="7"/></g>`,
  pretzel: (c) => `<path d="M50 90 C24 76 18 44 34 38 C48 33 56 52 50 66 C44 52 52 33 66 38 C82 44 76 76 50 90 Z M38 80 L62 56 M62 80 L38 56" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`,
  horns: (c) => `<g fill="${c}"><path d="M30 76 C18 60 20 36 34 26 C30 44 36 58 46 66 Z"/><path d="M70 76 C82 60 80 36 66 26 C70 44 64 58 54 66 Z"/></g>${ball(50, 80, 11)}`,
  canary: (c) => `<g fill="${c}"><ellipse cx="46" cy="68" rx="22" ry="17"/><circle cx="64" cy="48" r="12"/><polygon points="20,62 8,52 12,72"/></g><polygon points="75,46 86,50 75,54" fill="#f08a00"/><circle cx="67" cy="46" r="2.6" fill="#111"/>`,
  tower: (c) => `<g fill="${c}"><polygon points="50,22 55,52 63,96 55,96 50,76 45,96 37,96 45,52"/><rect x="38" y="62" width="24" height="5"/><rect x="43" y="44" width="14" height="4"/></g>`,
  eggball: (c) => `${ball(50, 82, 15)}<ellipse cx="50" cy="48" rx="15" ry="20" fill="${c}"/>`,
  wings: (c) => `<path d="M50 52 L14 36 L24 58 L12 62 L34 70 L50 64 L66 70 L88 62 L76 58 L86 36 Z" fill="${c}"/><circle cx="50" cy="46" r="8" fill="${c}"/>`,
  anchor: (c) => `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><circle cx="50" cy="32" r="7"/><path d="M50 40 V92 M34 52 H66 M24 74 Q30 94 50 92 Q70 94 76 74"/></g>`,
  mattress: (c) => `<rect x="20" y="40" width="60" height="42" rx="10" fill="${c}"/><g fill="#c8102e">${[30, 46, 62].map((x) => `<rect x="${x}" y="40" width="8" height="42"/>`).join('')}</g><g fill="#fff">${[[34, 54], [50, 54], [66, 54], [34, 70], [50, 70], [66, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g>`,
  star: (c) => `<polygon points="50,26 58,50 84,50 63,65 71,90 50,75 29,90 37,65 16,50 42,50" fill="${c}"/>`,
  sun: (c) => `<circle cx="50" cy="60" r="15" fill="${c}"/><g stroke="${c}" stroke-width="5" stroke-linecap="round">${[...Array(12)].map((_, i) => { const a = (i * Math.PI) / 6; return `<path d="M${50 + Math.cos(a) * 21} ${60 + Math.sin(a) * 21} L${50 + Math.cos(a) * 31} ${60 + Math.sin(a) * 31}"/>`; }).join('')}</g>`,
  ballonly: () => ball(50, 62, 22),
  snake: (c) => `<path d="M30 92 C72 92 72 70 50 66 C28 62 28 42 50 40 C64 39 68 32 62 24" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><circle cx="61" cy="23" r="7" fill="${c}"/><path d="M64 18 L72 14 M66 20 L74 20" stroke="#d71920" stroke-width="2"/>`,
  arches: (c) => `<rect x="18" y="34" width="64" height="58" rx="4" fill="${c}"/><g fill="#8e1f2f">${[0, 1, 2, 3].map((i) => `<rect x="${23 + i * 15}" y="66" width="9" height="20"/><circle cx="${27.5 + i * 15}" cy="66" r="4.5"/><rect x="${23 + i * 15}" y="44" width="9" height="12"/><circle cx="${27.5 + i * 15}" cy="44" r="4.5"/>`).join('')}</g>`,
  volcano: (c) => `<polygon points="16,92 40,48 60,48 84,92" fill="${c}"/><polygon points="40,48 60,48 55,56 45,56" fill="#d7182a"/><g fill="#ffffff" opacity="0.85"><circle cx="46" cy="38" r="6"/><circle cx="56" cy="30" r="8"/><circle cx="66" cy="22" r="6"/></g>`,
  palm: (c) => `<path d="M50 94 C52 76 50 62 52 46" fill="none" stroke="#8c5a2b" stroke-width="7" stroke-linecap="round"/><g fill="${c}">${[-60, -25, 10, 45, 80, 135].map((a) => `<ellipse cx="52" cy="40" rx="22" ry="6" transform="rotate(${a} 52 40) translate(14 0)"/>`).join('')}</g>`,
  beret: (c) => `<ellipse cx="50" cy="62" rx="32" ry="15" fill="${c}"/><rect x="47" y="40" width="6" height="10" rx="2" fill="${c}"/><path d="M22 66 Q50 78 78 66" fill="none" stroke="#ee2523" stroke-width="4"/>`,
  vulture: (c) => `<path d="M50 54 L16 42 L28 60 L18 66 L38 70 L50 64 L62 70 L82 66 L72 60 L84 42 Z" fill="${c}"/><path d="M50 54 C50 40 60 34 66 40 L58 46 Z" fill="${c}"/>`,
};

/** Each crest: shape, fill, edge, optional stripes behind the icon, the icon and its colour. */
const CLUBS = {
  barcelona: { shape: 'oval', fill: '#a50044', edge: '#f5c400', stripes: ['#a50044', '#16367a'], icon: 'stripeball' },
  real: { shape: 'round', fill: '#ffffff', edge: '#c9a227', icon: 'crownball', color: '#c9a227' },
  man_united: { shape: 'shield', fill: '#da291c', edge: '#f5c400', icon: 'trident', color: '#f5c400' },
  arsenal: { shape: 'notched', fill: '#db0007', edge: '#f5c400', icon: 'cannon', color: '#f5c400' },
  liverpool: { shape: 'shield', fill: '#c8102e', edge: '#00b2a9', icon: 'seagull', color: '#ffffff' },
  chelsea: { shape: 'round', fill: '#034694', edge: '#dba111', icon: 'cat', color: '#ffffff' },
  boca: { shape: 'flat', fill: '#0b3a8c', edge: '#f4b400', icon: 'boat', color: '#f4b400' },
  man_city: { shape: 'round', fill: '#6cabdd', edge: '#1c2c5b', icon: 'bee', color: '#f5c400' },
  river: { shape: 'flat', fill: '#ffffff', edge: '#d71920', icon: 'waves', color: '#d71920' },
  galatasaray: { shape: 'shield', fill: '#a90432', edge: '#fdb912', icon: 'paw', color: '#fdb912' },
  bayern: { shape: 'round', fill: '#dc052d', edge: '#ffffff', icon: 'pretzel', color: '#f5d7a1' },
  milan: { shape: 'oval', fill: '#111111', edge: '#d71920', stripes: ['#d71920', '#111111'], icon: 'horns', color: '#ffffff' },
  fenerbahce: { shape: 'round', fill: '#13235b', edge: '#f5c500', icon: 'canary', color: '#f5c500' },
  psg: { shape: 'round', fill: '#0b1f4f', edge: '#d71920', icon: 'tower', color: '#ffffff' },
  tottenham: { shape: 'flat', fill: '#ffffff', edge: '#132257', icon: 'eggball', color: '#f3eedf' },
  flamengo: { shape: 'shield', fill: '#111111', edge: '#c8102e', icon: 'vulture', color: '#ffffff' },
  besiktas: { shape: 'notched', fill: '#111111', edge: '#ffffff', icon: 'wings', color: '#ffffff' },
  aston_villa: { shape: 'shield', fill: '#7a1e3c', edge: '#8fc3e8', icon: 'star', color: '#f5c400' },
  corinthians: { shape: 'round', fill: '#ffffff', edge: '#111111', icon: 'anchor', color: '#111111' },
  juventus: { shape: 'oval', fill: '#111111', edge: '#c9a227', stripes: ['#111111', '#ffffff'], icon: 'star', color: '#c9a227' },
  inter: { shape: 'round', fill: '#0068a8', edge: '#c9a227', icon: 'snake', color: '#2fa84f' },
  roma: { shape: 'shield', fill: '#8e1f2f', edge: '#f0bc42', icon: 'arches', color: '#f0bc42' },
  napoli: { shape: 'round', fill: '#12a0d7', edge: '#ffffff', icon: 'volcano', color: '#0b3d66' },
  betis: { shape: 'shield', fill: '#ffffff', edge: '#00954c', icon: 'palm', color: '#00954c' },
  athletic: { shape: 'shield', fill: '#ffffff', edge: '#ee2523', icon: 'beret', color: '#111111' },
  atletico: { shape: 'shield', fill: '#272e61', edge: '#cb3524', icon: 'mattress', color: '#ffffff' },
};

/** Country shields: the flag, simplified, inside the shield. */
const FLAGS = {
  GE: `<rect width="100" height="120" fill="#fff"/><rect x="43" width="14" height="120" fill="#da291c"/><rect y="53" width="100" height="14" fill="#da291c"/>${[[21, 27], [79, 27], [21, 93], [79, 93]].map(([x, y]) => `<rect x="${x - 7}" y="${y - 2.5}" width="14" height="5" fill="#da291c"/><rect x="${x - 2.5}" y="${y - 7}" width="5" height="14" fill="#da291c"/>`).join('')}`,
  AR: '<rect width="100" height="120" fill="#74acdf"/><rect y="40" width="100" height="40" fill="#fff"/><circle cx="50" cy="60" r="10" fill="#f6b40e"/>',
  BR: '<rect width="100" height="120" fill="#009c3b"/><polygon points="50,24 92,60 50,96 8,60" fill="#ffdc02"/><circle cx="50" cy="60" r="18" fill="#1f3fa8"/>',
  ES: '<rect width="100" height="120" fill="#c60b1e"/><rect y="34" width="100" height="52" fill="#ffc400"/>',
  TR: '<rect width="100" height="120" fill="#e30a17"/><circle cx="44" cy="60" r="20" fill="#fff"/><circle cx="50" cy="60" r="16" fill="#e30a17"/><polygon points="70,52 72.5,58 79,58 74,62 76,68 70,64.5 64,68 66,62 61,58 67.5,58" fill="#fff"/>',
  US: `<rect width="100" height="120" fill="#fff"/>${[0, 2, 4, 6, 8, 10, 12].map((i) => `<rect y="${i * 9.2}" width="100" height="9.2" fill="#c8102e"/>`).join('')}<rect width="48" height="50" fill="#0a2463"/>`,
  'GB-ENG': '<rect width="100" height="120" fill="#fff"/><rect x="42" width="16" height="120" fill="#c8102e"/><rect y="52" width="100" height="16" fill="#c8102e"/>',
  'GB-SCT': '<rect width="100" height="120" fill="#0065bd"/><path d="M0 0 L100 120 M100 0 L0 120" stroke="#fff" stroke-width="16"/>',
  'GB-WLS': '<rect width="100" height="60" fill="#fff"/><rect y="60" width="100" height="60" fill="#00b140"/><circle cx="50" cy="60" r="16" fill="#c8102e"/>',
  'GB-NIR': '<rect width="100" height="120" fill="#009a49"/>',
  IN: '<rect width="100" height="40" fill="#ff9933"/><rect y="40" width="100" height="40" fill="#fff"/><rect y="80" width="100" height="40" fill="#138808"/><circle cx="50" cy="60" r="10" fill="none" stroke="#000080" stroke-width="3"/>',
  CO: '<rect width="100" height="60" fill="#fcd116"/><rect y="60" width="100" height="30" fill="#003893"/><rect y="90" width="100" height="30" fill="#ce1126"/>',
  MX: '<rect width="34" height="120" fill="#006847"/><rect x="34" width="32" height="120" fill="#fff"/><rect x="66" width="34" height="120" fill="#ce1126"/><circle cx="50" cy="60" r="9" fill="#8c5a2b"/>',
  CL: '<rect width="100" height="60" fill="#fff"/><rect y="60" width="100" height="60" fill="#d52b1e"/><rect width="44" height="60" fill="#0039a6"/><polygon points="22,18 26,30 38,30 28,38 32,50 22,42 12,50 16,38 6,30 18,30" fill="#fff"/>',
  GR: `${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect y="${i * 13.4}" width="100" height="13.4" fill="${i % 2 ? '#fff' : '#0d5eaf'}"/>`).join('')}<rect width="46" height="54" fill="#0d5eaf"/><rect x="18" width="10" height="54" fill="#fff"/><rect y="22" width="46" height="10" fill="#fff"/>`,
  PE: '<rect width="34" height="120" fill="#d91023"/><rect x="34" width="32" height="120" fill="#fff"/><rect x="66" width="34" height="120" fill="#d91023"/>',
  DE: '<rect width="100" height="40" fill="#111"/><rect y="40" width="100" height="40" fill="#dd0000"/><rect y="80" width="100" height="40" fill="#ffce00"/>',
  PT: '<rect width="40" height="120" fill="#006600"/><rect x="40" width="60" height="120" fill="#ff0000"/><circle cx="40" cy="60" r="14" fill="#ffcc00"/>',
};

function svg(inner, shape, edge) {
  const d = SHAPES[shape];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 128" width="216" height="256">
    <defs><clipPath id="c"><path d="${d}"/></clipPath></defs>
    <g clip-path="url(#c)">${inner}</g>
    <path d="${d}" fill="none" stroke="${edge}" stroke-width="7"/></svg>`;
}

async function write(id, content) {
  await sharp(Buffer.from(content)).png().toFile(join(OUT, `${id}.png`));
}

for (const [id, c] of Object.entries(CLUBS)) {
  const back = c.stripes
    ? c.stripes.map((col, i, a) => [0, 1, 2, 3, 4].filter((k) => k % a.length === i).map((k) => `<rect x="${k * 20}" width="20" height="120" fill="${col}"/>`).join('')).join('')
    : `<rect width="100" height="120" fill="${c.fill}"/>`;
  await write(`club_${id}`, svg(back + ICONS[c.icon](c.color ?? '#fff'), c.shape, c.edge));
}
for (const [code, flag] of Object.entries(FLAGS)) {
  const extra = code === 'GB-NIR' ? ball(50, 60, 20) : '';
  await write(`flag_${code}`, svg(flag + extra, 'shield', '#f5c400'));
}
console.log('crests written to', OUT);
