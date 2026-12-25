'use client';

/**
 * Dark Arts: what gets put on a player (a clown nose, a bonnet, a KICK ME sign), drawn over the avatar's upper art in its
 * own units (496 × 543) so it moves with him. Flat fills, one shade, no outlines: the avatars' own style.
 */

import { memo } from 'react';
import { DunceArt, LoserMark, NetArt, NoteArt, PaintSplat } from './momentArt';
import type { Wear, WearKind } from './types';

export type WearEls = Partial<Record<WearKind, SVGGElement | null>>;

/** What each one grows out of as it goes on (art units). */
const PIVOT: Record<WearKind, [number, number]> = {
  peel: [232, 30], nose: [276, 137], wig: [226, 60], bowtie: [226, 268], bonnet: [232, 110], dummy: [288, 168], sign: [238, 384],
  towel: [150, 270], nightcap: [220, 60], box: [230, 215], glasses: [262, 110], tears: [260, 130], fedora: [226, 40],
  pockets: [240, 540], lmark: [268, 82], dunce: [226, 6], net: [248, 330], cashface: [276, 128], paint: [276, 140],
};
/** Writing on these: it is turned back on a figure that is flipped. */
const WRITING: readonly WearKind[] = ['sign', 'lmark', 'dunce', 'cashface'];

/** Shows what he has on; `mirrored`: the figure is flipped, so writing is turned back. */
export function applyWear(els: WearEls, wear: Wear | undefined, mirrored: boolean) {
  for (const key of Object.keys(PIVOT) as WearKind[]) {
    const el = els[key];
    if (!el) continue;
    const k = wear?.[key] ?? 0;
    const display = k > 0.01 ? 'inline' : 'none';
    if (el.getAttribute('display') !== display) el.setAttribute('display', display);
    if (display === 'none') continue;
    const [x, y] = PIVOT[key];
    const flip = mirrored && WRITING.includes(key) ? -1 : 1;
    el.setAttribute('transform', `translate(${x} ${y}) scale(${(k * flip).toFixed(3)} ${k.toFixed(3)}) translate(${-x} ${-y})`);
  }
}

const WIG: [number, number, number, string][] = [
  [88, 182, 46, '#E8352E'], [70, 122, 52, '#E8352E'], [84, 58, 54, '#FF8A1E'], [122, 4, 56, '#FFD21F'], [178, -36, 58, '#37B24D'],
  [240, -46, 58, '#1E9BE8'], [298, -24, 54, '#6A4BD8'], [342, 22, 46, '#D83A9C'], [366, 70, 36, '#D83A9C'],
  [150, 40, 52, '#FF8A1E'], [205, 14, 50, '#FFD21F'], [262, 10, 48, '#37B24D'], [312, 36, 36, '#1E9BE8'], [116, 98, 40, '#E8352E'],
];
const TEAR = 'M0 -16 C9 -3 13 3 13 9 A13 13 0 0 1 -13 9 C-13 3 -9 -3 0 -16 Z';

export const PeelArt = () => (
  <g transform="translate(133 -40)">
    <path d="M100 34 C60 30 26 52 10 98 C8 106 18 110 24 102 C42 78 66 64 92 62 Z" fill="#F6C915" />
    <path d="M100 34 C140 30 174 52 190 98 C192 106 182 110 176 102 C158 78 134 64 108 62 Z" fill="#E9B80C" />
    <path d="M84 40 C74 66 72 94 82 122 C86 130 96 128 97 120 C99 98 106 74 118 50 Z" fill="#FFDD3C" />
    <path d="M100 34 C70 36 44 52 26 84" stroke="#FFF0A0" strokeWidth="6" fill="none" strokeLinecap="round" />
    <path d="M84 48 L92 8 C94 2 106 2 108 8 L118 48 C108 58 94 58 84 48 Z" fill="#FFD62E" />
    <path d="M92 10 C94 1 106 1 108 10 L106 18 L94 18 Z" fill="#6B4A1A" />
    <circle cx="90" cy="92" r="4" fill="#8A6220" />
    <circle cx="160" cy="72" r="4" fill="#8A6220" />
    <circle cx="44" cy="70" r="3.5" fill="#8A6220" />
  </g>
);

/** The paper sign, its middle at 0 0 (190 wide). */
export const SignArt = () => (
  <g transform="rotate(-5)">
    <path d="M-95 -62 L93 -66 L96 60 L-92 66 Z" fill="#FFFDF4" />
    <path d="M-92 66 L96 60 L95 46 L-92 51 Z" fill="#E6DFC8" />
    <g fill="#16181D" fontFamily="'Poppins', sans-serif" fontWeight={900} fontSize={58} textAnchor="middle">
      <text x={0} y={-6} textLength={150} lengthAdjust="spacingAndGlyphs">KICK</text>
      <text x={0} y={46} textLength={110} lengthAdjust="spacingAndGlyphs">ME</text>
    </g>
    <rect x={-112} y={-76} width={54} height={20} rx={3} fill="#F0D98A" opacity={0.9} transform="rotate(-32 -85 -66)" />
    <rect x={60} y={-78} width={54} height={20} rx={3} fill="#F0D98A" opacity={0.9} transform="rotate(30 87 -68)" />
  </g>
);

export const BoxArt = () => (
  <>
    <path d="M30 0 C8 -44 40 -58 44 -88 C64 -66 84 -78 96 -100 C104 -70 132 -70 150 -84 C146 -52 176 -40 160 0 Z" fill="#FFFFFF" />
    <path d="M96 -100 C92 -62 74 -40 78 0 H102 C100 -40 112 -62 96 -100 Z" fill="#DDE6F0" />
    <rect x={-40} y={-10} width={272} height={190} rx={14} fill="#38A9F0" />
    <path d="M190 -10 H218 Q232 -10 232 4 V166 Q232 180 218 180 H190 Z" fill="#2389CF" />
    <rect x={-40} y={-10} width={272} height={20} rx={10} fill="#7CCBFA" />
    <path d="M-40 118 Q8 92 58 118 T158 118 T232 112 V166 Q232 180 218 180 H-26 Q-40 180 -40 166 Z" fill="#FFFFFF" opacity={0.92} />
    {[[10, 58], [80, 44], [150, 62]].map(([x, y]) => <path key={x} d={TEAR} transform={`translate(${x} ${y}) scale(1.3)`} fill="#FFFFFF" />)}
  </>
);

export const GlassesArt = () => (
  <>
    <path d="M168 104 L118 96" stroke="#1B1D22" strokeWidth={12} strokeLinecap="round" />
    <path d="M254 116 Q264 104 272 110" stroke="#1B1D22" strokeWidth={13} fill="none" />
    {[[212, 118, 50], [310, 104, 46]].map(([x, y, r]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <circle r={r} fill="#CFEBFF" />
        <circle r={r * 0.74} fill="#FFFFFF" />
        <circle cx={5} cy={3} r={r * 0.36} fill="#1B1D22" />
        <circle cx={11} cy={-5} r={r * 0.11} fill="#FFFFFF" />
        <path d={`M${-r * 0.72} ${-r * 0.2} Q${-r * 0.5} ${-r * 0.72} ${r * 0.05} ${-r * 0.78}`} stroke="#FFFFFF" strokeWidth={7} fill="none" strokeLinecap="round" />
        <circle r={r} fill="none" stroke="#1B1D22" strokeWidth={13} />
      </g>
    ))}
  </>
);

export const WigArt = () => (
  <>
    {WIG.map(([x, y, r, fill], i) => <circle key={i} cx={x} cy={y} r={r} fill={fill} />)}
    {WIG.slice(0, 9).map(([x, y, r], i) => <circle key={`h${i}`} cx={x - r * 0.3} cy={y - r * 0.34} r={r * 0.24} fill="#FFFFFF" opacity={0.28} />)}
  </>
);

export const DummyArt = () => (
  <>
    <ellipse rx={36} ry={27} fill="#4FC3F7" transform="rotate(-8)" />
    <ellipse cx={4} cy={-4} rx={26} ry={17} fill="#9BE1FF" transform="rotate(-8)" />
    <circle cx={8} cy={4} r={12} fill="#FFFFFF" />
    <circle cx={14} cy={20} r={20} fill="none" stroke="#FF6FA5" strokeWidth={9} />
  </>
);

/** Mounted once a match has seen a Dark Art; everything in it stays hidden until it is put on. */
export const WearLayer = memo(function WearLayer({ els }: { els: WearEls }) {
  const on = (key: WearKind) => (el: SVGGElement | null) => { els[key] = el; };
  return (
    <svg className="absolute inset-x-0 top-0 w-full overflow-visible" viewBox="0 0 496 543" style={{ aspectRatio: '496 / 543' }} aria-hidden>
      <style>{'@keyframes zm-tear{0%{transform:translate(0,0) scale(.4)}25%{transform:translate(var(--x),-14px) scale(1)}100%{transform:translate(calc(var(--x)*2.2),120px) scale(.9)}}@keyframes zm-wail{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.72)}}'}</style>
      <g ref={on('towel')} display="none">
        <path d="M112 262 Q150 236 196 262 L206 300 L204 520 L96 512 L92 300 Z" fill="#F7F9FB" />
        <path d="M204 520 L206 300 L196 262 L184 262 L188 300 L186 519 Z" fill="#D3DCE6" />
        <path d="M95 438 L205 446 V464 L95 456 Z" fill="#E8352E" />
        <path d="M95 470 L205 478 V486 L95 478 Z" fill="#E8352E" />
      </g>
      <g ref={on('bowtie')} display="none">
        <path d="M226 270 L128 222 Q112 270 130 322 Z" fill="#FFD21F" />
        <path d="M226 270 L324 222 Q340 270 322 322 Z" fill="#F2B705" />
        {[[156, 254], [152, 292], [186, 270], [296, 254], [300, 292], [266, 270]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={9} fill="#E8352E" />)}
        <circle cx={226} cy={270} r={22} fill="#E8352E" />
      </g>
      <g ref={on('sign')} display="none"><g transform="translate(238 384)"><SignArt /></g></g>
      <g ref={on('tears')} display="none">
        {/* Bawling: a mouth wide open over the smile, and tears off both cheeks. */}
        <g style={{ transformOrigin: '288px 178px', animation: 'zm-wail .24s ease-in-out infinite' }}>
          <path d="M246 172 Q284 138 326 160 Q328 214 288 216 Q252 214 246 172 Z" fill="#4A1016" />
          <path d="M262 200 Q288 180 314 196 Q304 216 288 216 Q272 215 262 200 Z" fill="#F0606B" />
          <path d="M254 164 Q286 144 318 158 L316 168 Q286 156 257 173 Z" fill="#FFFFFF" />
        </g>
        {[[214, 132, -34, 0], [214, 132, -20, 0.22], [210, 130, -46, 0.44], [312, 120, 26, 0.1], [312, 120, 40, 0.32], [308, 122, 16, 0.54]].map(([x, y, dx, delay], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d={TEAR} fill={i % 2 ? '#8FDCFF' : '#4FC3F7'} style={{ ['--x' as string]: `${dx}px`, animation: `zm-tear .66s linear ${-delay}s infinite` }} />
          </g>
        ))}
        {[[222, 114], [297, 103]].map(([x, y]) => <path key={x} d={`M${x - 20} ${y - 4} Q${x} ${y + 14} ${x + 20} ${y - 4}`} stroke="#1B1D22" strokeWidth={9} fill="none" strokeLinecap="round" />)}
      </g>
      <g ref={on('glasses')} display="none"><GlassesArt /></g>
      <g ref={on('bonnet')} display="none">
        {/* Over the hair, open round the face, a frill along the edge, tied under the chin. */}
        <path fillRule="evenodd" d="M232 -62 C120 -66 52 20 62 128 C68 196 112 236 168 240 L196 236 C150 190 140 110 176 62 C214 30 300 26 336 70 C346 84 350 96 350 108 C374 60 356 -52 232 -62 Z" fill="#FFB3D1" />
        <path d="M232 -62 C120 -66 52 20 62 128 C68 196 112 236 168 240 C104 180 96 60 178 8 C214 -14 262 -20 306 -36 C286 -52 262 -60 232 -62 Z" fill="#FF93BE" opacity={0.7} />
        {[[186, 232], [160, 200], [146, 162], [144, 122], [152, 84], [174, 54], [206, 36], [242, 28], [280, 30], [314, 44], [338, 68], [350, 98]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={20} fill="#FFFFFF" />)}
        <path d="M214 244 L160 262 Q150 286 172 296 L214 258 Z M222 244 L276 264 Q284 288 262 298 L220 258 Z" fill="#FF6FA5" />
        <circle cx={218} cy={252} r={13} fill="#E94F8B" />
      </g>
      <g ref={on('dummy')} display="none"><g transform="translate(288 168)"><DummyArt /></g></g>
      <g ref={on('wig')} display="none"><WigArt /></g>
      <g ref={on('nose')} display="none">
        <circle cx={278} cy={138} r={31} fill="#E8352E" />
        <path d="M254 156 A31 31 0 0 0 308 146 A34 34 0 0 1 254 156 Z" fill="#B8231F" />
        <circle cx={267} cy={126} r={9} fill="#FFFFFF" opacity={0.85} />
      </g>
      <g ref={on('nightcap')} display="none">
        <path d="M112 66 C120 -40 210 -86 300 -58 C366 -38 398 24 392 96 C372 44 340 26 318 34 L340 70 Z" fill="#3B6FE0" />
        <path d="M300 -58 C366 -38 398 24 392 96 C372 44 340 26 318 34 C334 4 326 -34 300 -58 Z" fill="#2A54B8" />
        <path d="M96 78 Q222 14 350 60 L354 92 Q226 46 104 112 Z" fill="#FFFFFF" />
        <circle cx={392} cy={108} r={25} fill="#FFFFFF" />
        {[[176, 8], [238, -30], [282, 10], [228, 24]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={8} fill="#FFE27A" />)}
      </g>
      <g ref={on('fedora')} display="none">
        <path d="M118 44 C116 -40 150 -84 206 -72 Q232 -56 258 -76 C312 -80 338 -36 340 26 Z" fill="#6B4A2E" />
        <path d="M114 18 Q228 -16 340 2 L344 34 Q228 14 118 52 Z" fill="#22160D" />
        <path d="M50 66 Q222 -8 410 38 Q404 62 368 58 Q222 34 88 90 Q54 90 50 66 Z" fill="#57391F" />
      </g>
      <g ref={on('box')} display="none"><g transform="translate(134 18)"><BoxArt /></g></g>
      <g ref={on('peel')} display="none"><PeelArt /></g>
      <g ref={on('pockets')} display="none">
        {/* Both linings out, and nothing in them. */}
        {[[142, 536, -1], [338, 536, 1]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s} 1)`}>
            <path d="M-26 -18 Q10 -32 34 -12 Q74 36 62 98 Q34 126 2 102 Q-18 44 -26 -18 Z" fill="#EAD9B4" stroke="#8C7444" strokeWidth={6} strokeLinejoin="round" />
            <path d="M34 -12 Q74 36 62 98 Q50 112 36 114 Q50 50 18 -24 Z" fill="#CDB681" />
            <path d="M-10 8 Q8 50 16 96" stroke="#8C7444" strokeWidth={5} fill="none" strokeDasharray="9 8" />
          </g>
        ))}
      </g>
      <g ref={on('cashface')} display="none"><g transform="translate(276 128) rotate(-14) scale(1.12)"><NoteArt /></g></g>
      <g ref={on('paint')} display="none"><g transform="translate(276 136) scale(1.05)"><PaintSplat /></g></g>
      <g ref={on('lmark')} display="none"><g transform="translate(268 82) rotate(-9)"><LoserMark /></g></g>
      <g ref={on('dunce')} display="none"><g transform="translate(222 14) rotate(-6)"><DunceArt /></g></g>
      <g ref={on('net')} display="none"><g transform="translate(248 322) scale(1.02)"><NetArt id="zm-net-worn" /></g></g>
    </svg>
  );
});
