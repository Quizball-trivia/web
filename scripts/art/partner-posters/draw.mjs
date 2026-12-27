#!/usr/bin/env node
// Draws the partner games' posters that the Play page has no flat matchday art for, in that art's style, as SVG next to this file.
// Then turn the SVGs into PNGs (e.g. rsvg-convert -w 936 x.svg -o <folder>/x.png) and run export.py with that folder.
import { writeFileSync } from 'node:fs';

const NAVY = '#041a33', CREAM = '#ffeec6', CORAL = '#ff6a60', MINT = '#7fd3a6', YELLOW = '#ffcf26', SKY = '#8fcbff', LILAC = '#cfa3e6', GREEN = '#43c06a';
const rad = (d) => (d * Math.PI) / 180;
const at = (r, d, cx = 0, cy = 0) => [cx + r * Math.sin(rad(d)), cy - r * Math.cos(rad(d))];
const pts = (list) => list.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
const poly = (list, fill, extra = '') => `<polygon points="${pts(list)}" fill="${fill}" ${extra}/>`;
const g = (transform, ...inner) => `<g transform="${transform}">${inner.join('')}</g>`;
const penta = (r, turn = 0) => [0, 1, 2, 3, 4].map((i) => at(r, turn + i * 72));

let clips = 0;
function ball(cx, cy, r, turn = 0) {
  const id = `b${clips++}`;
  const w = r * 0.075;
  let inner = poly(penta(0.38, 0).map((p) => p.map((n) => n * r)), NAVY, `stroke="${NAVY}" stroke-width="${w}" stroke-linejoin="round"`);
  for (let i = 0; i < 5; i++) {
    const a = i * 72, [x1, y1] = at(r * 0.34, a), [x2, y2] = at(r * 0.7, a);
    inner += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${NAVY}" stroke-width="${w}"/>`;
    inner += poly([at(r * 0.68, a), at(r * 0.83, a + 19), at(r * 1.1, a + 15), at(r * 1.1, a - 15), at(r * 0.83, a - 19)], NAVY);
  }
  return g(`translate(${cx} ${cy}) rotate(${turn})`, `<clipPath id="${id}"><circle r="${r}"/></clipPath><circle r="${r}" fill="${CREAM}"/><g clip-path="url(#${id})">${inner}</g>`);
}
/** The burst marks of the matchday art: long wedges, thin end towards the middle. */
const ray = (cx, cy, r1, r2, angle, color, w = 9) => {
  const d = (n, r) => [cx + r * Math.sin(rad(angle)) + n * Math.cos(rad(angle)), cy - r * Math.cos(rad(angle)) + n * Math.sin(rad(angle))];
  return poly([d(-w * 0.35, r1), d(w * 0.35, r1), d(w * 1.35, r2), d(-w * 1.35, r2)], color);
};
const card = (w, h, r, fill) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const tick = (s, color, w) => `<polyline points="${pts([[-0.95 * s, 0.05 * s], [-0.25 * s, 0.75 * s], [1 * s, -0.7 * s]])}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="square" stroke-linejoin="miter"/>`;
const cross = (s, color, w) => `<path d="M${-s} ${-s}L${s} ${s}M${s} ${-s}L${-s} ${s}" stroke="${color}" stroke-width="${w}"/>`;
const shirt = (s, fill, collar = NAVY) => g(`scale(${s})`, `<path d="M-22-50 Q0-30 22-50 L48-40 L74-2 L50 16 L40 4 L40 56 L-40 56 L-40 4 L-50 16 L-74-2 L-48-40Z" fill="${fill}"/><path d="M-22-50 Q0-30 22-50" fill="none" stroke="${collar}" stroke-width="8"/>`);

const posters = {
  'true-false': [
    ray(468, 270, 235, 320, -62, MINT), ray(468, 270, 240, 340, -78, MINT), ray(468, 270, 235, 320, -94, MINT),
    ray(468, 270, 235, 320, 62, CORAL), ray(468, 270, 240, 340, 78, CORAL), ray(468, 270, 235, 320, 94, CORAL),
    g('translate(585 262) rotate(9)', card(236, 330, 26, CORAL), g('translate(8 0)', cross(56, CREAM, 38))),
    g('translate(362 262) rotate(-9)', card(262, 356, 32, NAVY), card(236, 330, 26, CREAM), g('translate(0 0)', tick(66, '#2f9e63', 38))),
  ],
  'pick-em': [
    ray(468, 262, 330, 395, -72, YELLOW), ray(468, 262, 330, 405, -86, YELLOW), ray(468, 262, 330, 395, -100, YELLOW),
    ray(468, 262, 330, 395, 72, YELLOW), ray(468, 262, 330, 405, 86, YELLOW), ray(468, 262, 330, 395, 100, YELLOW),
    ...[[-1, -1, 1], [0, -1, 0], [1, -1, 0], [-1, 1, 0], [0, 1, 1], [1, 1, 1]].map(([c, r, on]) => g(`translate(${468 + c * 176} ${262 + r * 98})`,
      card(156, 176, 22, on ? YELLOW : CREAM), g('translate(0 6)', shirt(0.86, NAVY, on ? YELLOW : CREAM)),
      on ? g('translate(62 -70)', `<circle r="37" fill="${NAVY}"/><circle r="29" fill="${CREAM}"/>`, tick(13, NAVY, 9)) : '')),
  ],
  'higher-lower': [
    ray(468, 266, 340, 410, -76, SKY), ray(468, 266, 340, 420, -90, SKY), ray(468, 266, 340, 410, -104, SKY),
    ray(468, 266, 340, 410, 76, CORAL), ray(468, 266, 340, 420, 90, CORAL), ray(468, 266, 340, 410, 104, CORAL),
    poly([[270, 62], [386, 210], [322, 210], [322, 452], [218, 452], [218, 210], [154, 210]], SKY),
    poly([[666, 462], [782, 314], [718, 314], [718, 72], [614, 72], [614, 314], [550, 314]], CORAL),
    `<circle cx="468" cy="262" r="114" fill="${NAVY}"/>`, ball(468, 262, 98, 8),
  ],
  'road-to-goal': [
    `<path d="M560 226V62H872V226" fill="none" stroke="${CREAM}" stroke-width="17" stroke-linejoin="miter"/>`,
    ...[612, 664, 716, 768, 820].map((x) => `<line x1="${x}" y1="70" x2="${716 + (x - 716) * 0.9}" y2="222" stroke="${CREAM}" stroke-width="5"/>`),
    ...[108, 146, 184].map((y) => `<line x1="566" y1="${y}" x2="866" y2="${y}" stroke="${CREAM}" stroke-width="5"/>`),
    `<path d="M500 230H930" stroke="${CREAM}" stroke-width="10"/>`,
    `<path d="M232 398C330 470 420 440 420 370S500 270 566 318 690 380 712 272" fill="none" stroke="${GREEN}" stroke-width="19" stroke-dasharray="44 24"/>`,
    poly([[716, 176], [758, 262], [670, 258]], GREEN),
    ...[[318, 326, 1], [532, 436, 1.12], [610, 236 + 34, 0.72]].map(([x, y, s]) => g(`translate(${x} ${y}) scale(${s})`, poly([[-15, -78], [15, -78], [42, 28], [-42, 28]], CORAL), poly([[-26, -36], [26, -36], [33, -8], [-33, -8]], CREAM), `<rect x="-64" y="26" width="128" height="20" rx="7" fill="${CORAL}"/>`)),
    ball(160, 366, 98, -12),
    ray(160, 366, 120, 190, -52, GREEN), ray(160, 366, 120, 200, -28, GREEN), ray(160, 366, 120, 190, -4, GREEN),
  ],
  'trivia-mines': [
    g('translate(468 262) rotate(-5)', ...[-2, -1, 0, 1, 2].flatMap((c) => [-1, 0, 1].map((r) => {
      const [x, y] = [c * 142, r * 142], k = `${c},${r}`;
      const open = ['-2,1', '-1,1', '-1,0', '0,0'].includes(k), foe = ['1,-1', '-2,-1', '1,1'].includes(k);
      return g(`translate(${x} ${y})`, card(128, 128, 18, open ? CREAM : foe ? CORAL : GREEN),
        foe ? g('translate(0 0)', shirt(0.72, CREAM, CORAL)) : '',
        open && k !== '0,0' ? `<circle r="13" fill="${GREEN}"/>` : '');
    })), card(128, 128, 18, '#1f8f4b'), ball(0, 0, 54, 10)),
  ],
  'quiz-board': [
    ray(468, 262, 352, 420, -76, LILAC), ray(468, 262, 352, 430, -90, LILAC), ray(468, 262, 352, 420, -104, LILAC),
    ray(468, 262, 352, 420, 76, LILAC), ray(468, 262, 352, 430, 90, LILAC), ray(468, 262, 352, 420, 104, LILAC),
    ...[0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => {
      const x = 468 + (c - 1.5) * 158, y = 108 + r * 154 - (r ? 22 : 0) + (r === 0 ? -14 : 0);
      if (r === 0) return g(`translate(${x} ${y})`, card(144, 84, 16, LILAC), [g('scale(.42)', shirt(1, NAVY, LILAC)), `<path d="M-24-24H24V-6C24 14 10 26 0 32C-10 26-24 14-24-6Z" fill="${NAVY}"/>`, ball(0, 0, 29), `<path d="M-20-27H20V-14C20 6 8 12 5 14V20H16V28H-16V20H-5V14C-8 12-20 6-20-14Z" fill="${NAVY}"/>`][c]);
      if (c === 2 && r === 1) return '';
      return g(`translate(${x} ${y})`, card(144, 140, 18, CREAM), `<text y="19" text-anchor="middle" font-family="Poppins" font-weight="900" font-size="56" fill="${NAVY}">${r === 1 ? 50 : 100}</text>`);
    })),
    g('translate(548 218) rotate(9)', card(190, 186, 26, NAVY), card(164, 160, 20, YELLOW), `<text y="46" text-anchor="middle" font-family="Poppins" font-weight="900" font-size="130" fill="${NAVY}">?</text>`),
  ],
};

for (const [name, parts] of Object.entries(posters)) {
  writeFileSync(new URL(`./${name}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 936 520"><rect width="936" height="520" fill="${NAVY}"/>${parts.flat().join('')}</svg>\n`);
}
console.log(Object.keys(posters).join(' '));
