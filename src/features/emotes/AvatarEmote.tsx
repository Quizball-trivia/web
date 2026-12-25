'use client';

/**
 * A move acted out by the sender's own avatar: his figure from the pitch, waist up, out of a disc in his colour, with
 * its face and the things he uses drawn over it. Posed every frame straight on the SVG; nothing re-renders while it plays.
 */

import { memo, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { FULL_W, fullBodyColors } from '@/features/zone-match/zoneMatch.fullBody';
import type { AvatarCustomization } from '@/types/game';
import type { EmoteMove } from './emotes';
import { MOVE_S, MOVE_STILL, THINGS, moveAt, type MoveFrame, type Thing, type ThingKey } from './moves';

/** The disc is this many art units across, centred here; the picture is taller, so a head or a hand can leave it. */
const DISC = 560;
const TOP = -130;
const BOTTOM = 580;
const LEFT = FULL_W / 2 - DISC / 2;
const TALL = BOTTOM - TOP;

const EYES = [[224, 114], [297, 103]] as const;
const TEAR = 'M0 -16 C9 -3 13 3 13 9 A13 13 0 0 1 -13 9 C-13 3 -9 -3 0 -16 Z';
const INK = '#1B1D22';

interface Els {
  body: FullBodyEls | null;
  lids: (SVGGElement | null)[];
  yawn: SVGGElement | null;
  wail: SVGGElement | null;
  tears: SVGGElement | null;
  things: Partial<Record<ThingKey, SVGGElement | null>>;
}

const Kernel = () => (
  <>
    {[[-14, 2], [12, 6], [-2, -14], [16, -10], [0, 14]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={15} fill="#FFF3C4" />)}
    <circle cx={2} cy={2} r={9} fill="#FFD95A" />
  </>
);
const Note = ({ double = false }: { double?: boolean }) => (double
  ? <path d="M-20 26 V-26 L22 -34 V18 M-20 -14 L22 -22" stroke="#FFFFFF" strokeWidth={8} fill="none" strokeLinecap="round" />
  : <path d="M0 26 V-32 Q22 -24 20 -2" stroke="#FFFFFF" strokeWidth={8} fill="none" strokeLinecap="round" />);
const Zed = () => <path d="M-24 -28 H24 L-24 28 H24" stroke="#FFFFFF" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />;

const ART: Record<ThingKey, ReactNode> = {
  bucket: (
    <>
      {[[-34, -46], [-10, -58], [18, -56], [38, -42], [-22, -30], [4, -34], [28, -28]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(.82)`}><Kernel /></g>)}
      <path d="M-52 -24 H52 L38 64 H-38 Z" fill="#FFFFFF" />
      <path d="M-52 -24 H-31 L-22 64 H-38 Z M-10 -24 H11 L8 64 H-7 Z M32 -24 H52 L38 64 H23 Z" fill="#E8352E" />
    </>
  ),
  kernel: <Kernel />, crumb1: <Kernel />, crumb2: <Kernel />,
  // The world's smallest.
  violin: (
    <>
      <path d="M30 -6 H106 V6 H30 Z" fill="#2B1A10" />
      <path d="M104 -10 Q124 -12 122 2 Q118 12 106 9 Z" fill="#7A3E17" />
      <path d="M-44 -26 Q-62 -26 -62 0 Q-62 26 -44 26 Q-26 26 -14 17 Q0 12 12 19 Q38 24 40 0 Q38 -24 12 -19 Q0 -12 -14 -17 Q-26 -26 -44 -26 Z" fill="#B4581F" />
      <path d="M-44 26 Q-26 26 -14 17 Q0 12 12 19 Q38 24 40 0 Q36 14 14 11 Q0 6 -14 10 Q-28 18 -44 17 Q-58 16 -62 0 Q-62 26 -44 26 Z" fill="#8C3F12" />
      <path d="M-52 -5 H100 M-52 2 H100" stroke="#F3E2C0" strokeWidth={2.5} />
      <path d="M-26 -13 V13" stroke="#2B1A10" strokeWidth={5} />
    </>
  ),
  bow: (<><path d="M-92 4 H92" stroke="#F3E2C0" strokeWidth={4} /><path d="M-94 -4 Q0 -16 94 0" stroke="#7A3E17" strokeWidth={8} fill="none" strokeLinecap="round" /><rect x={-96} y={-6} width={16} height={14} rx={3} fill={INK} /></>),
  note1: <><ellipse cx={-9} cy={27} rx={13} ry={10} fill="#FFFFFF" transform="rotate(-18 -9 27)" /><Note /></>,
  note2: <><ellipse cx={-29} cy={27} rx={12} ry={9} fill="#FFFFFF" /><ellipse cx={13} cy={19} rx={12} ry={9} fill="#FFFFFF" /><Note double /></>,
  note3: <><ellipse cx={-9} cy={27} rx={13} ry={10} fill="#FFFFFF" transform="rotate(-18 -9 27)" /><Note /></>,
  clap: <path d="M0 -44 V-78 M-34 -34 L-58 -60 M34 -34 L58 -60 M-46 -4 H-80 M46 -4 H80" stroke="#FFD21F" strokeWidth={13} strokeLinecap="round" />,
  zed1: <Zed />, zed2: <Zed />,
};

const put = (el: SVGGElement | null | undefined, thing: Thing | undefined) => {
  if (!el) return;
  if (!thing) { el.setAttribute('display', 'none'); return; }
  el.removeAttribute('display');
  el.setAttribute('transform', `translate(${thing.x.toFixed(1)} ${thing.y.toFixed(1)}) rotate(${(thing.rot ?? 0).toFixed(1)}) scale(${(thing.s ?? 1).toFixed(3)})`);
  el.setAttribute('opacity', (thing.o ?? 1).toFixed(2));
};
const show = (el: SVGGElement | null, k: number, at: readonly [number, number], tall = 1) => {
  if (!el) return;
  if (k <= 0.02) { el.setAttribute('display', 'none'); return; }
  el.removeAttribute('display');
  el.setAttribute('transform', `translate(${at[0]} ${at[1]}) scale(${(0.55 + 0.45 * k).toFixed(3)} ${(k * tall).toFixed(3)})`);
};

function pose(els: Els, frame: MoveFrame, t: number) {
  if (els.body) applyFullBodyPose(els.body, { ...frame.body, arms: frame.arms });
  frame.lids.forEach((k, i) => {
    const lid = els.lids[i];
    if (!lid) return;
    if (k <= 0.02) { lid.setAttribute('display', 'none'); return; }
    lid.removeAttribute('display');
    const [patch, line] = lid.children;
    const y = -15 + 28 * k;
    const sag = k > 0.8 ? 10 : 3;
    patch.setAttribute('d', `M-19 -16 H19 V${y - 1} Q0 ${y + sag} -19 ${y - 1} Z`);
    line.setAttribute('d', `M-20 ${y - 2} Q0 ${y + sag} 20 ${y - 2}`);
  });
  show(els.yawn, frame.yawn, [288, 164]);
  show(els.wail, frame.wail, [288, 178], 0.86 + 0.14 * Math.sin(t * 26));
  if (els.tears) {
    els.tears.setAttribute('opacity', frame.tears.toFixed(2));
    [...els.tears.children].forEach((drop, i) => {
      const [x, y] = EYES[i % 2];
      const way = i % 2 ? 1 : -1;
      const u = (t * 1.5 + i * 0.29) % 1;
      drop.setAttribute('transform', `translate(${(x + way * (14 + (34 + 13 * (i % 3)) * u)).toFixed(1)} ${(y + 16 - 60 * u + 210 * u * u).toFixed(1)}) scale(${(0.5 + 0.8 * Math.min(1, u * 4)).toFixed(2)})`);
    });
  }
  for (const key of THINGS) put(els.things[key], frame.things[key]);
}

export const AvatarEmote = memo(function AvatarEmote({ kind, customization, size, color = '#145CFF', still = false, mirror = false, className = '' }: {
  kind: EmoteMove;
  customization: AvatarCustomization | null;
  /** The disc's width. */
  size: number;
  color?: string;
  /** One picture of it instead of the whole thing. */
  still?: boolean;
  /** Facing the other way (the player on the right). */
  mirror?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const frozen = still || Boolean(reduced);
  const els = useRef<Els>({ body: null, lids: [], yawn: null, wail: null, tears: null, things: {} });
  const skin = useMemo(() => fullBodyColors(customization).skin, [customization]);
  const first = useMemo(() => { const f = moveAt(kind, MOVE_STILL[kind]); return { ...f.body, arms: f.arms }; }, [kind]);
  const onEls = useCallback((body: FullBodyEls) => { els.current.body = body; }, []);

  useEffect(() => {
    if (frozen) { pose(els.current, moveAt(kind, MOVE_STILL[kind]), MOVE_STILL[kind]); return; }
    const began = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const t = (now - began) / 1000;
      pose(els.current, moveAt(kind, t), t);
      // (It stays on its last picture until whoever shows it takes it away.)
      if (t < MOVE_S) raf = requestAnimationFrame(loop);
    };
    pose(els.current, moveAt(kind, 0), 0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, frozen]);

  const thing = (key: ThingKey) => <g key={key} ref={(el) => { els.current.things[key] = el; }} display="none">{ART[key]}</g>;
  const overlay = (
    <svg className="absolute inset-x-0 top-0 w-full overflow-visible" viewBox="0 0 496 543" style={{ aspectRatio: '496 / 543' }} aria-hidden>
      {EYES.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g ref={(el) => { els.current.lids[i] = el; }} display="none"><path fill={skin} /><path stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" /></g>
        </g>
      ))}
      <g ref={(el) => { els.current.yawn = el; }} display="none">
        <ellipse rx={31} ry={44} fill="#4A1016" /><path d="M-22 28 Q0 6 22 28 Q12 44 0 44 Q-12 44 -22 28 Z" fill="#F0606B" />
      </g>
      <g ref={(el) => { els.current.wail = el; }} display="none"><g transform="translate(-288 -178)">
        <path d="M246 172 Q284 138 326 160 Q328 214 288 216 Q252 214 246 172 Z" fill="#4A1016" />
        <path d="M262 200 Q288 180 314 196 Q304 216 288 216 Q272 215 262 200 Z" fill="#F0606B" />
        <path d="M254 164 Q286 144 318 158 L316 168 Q286 156 257 173 Z" fill="#FFFFFF" />
      </g></g>
      <g ref={(el) => { els.current.tears = el; }} opacity={0}>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={TEAR} fill={i % 3 ? '#8FDCFF' : '#4FC3F7'} />)}</g>
      {THINGS.map(thing)}
    </svg>
  );
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} data-emote-move={kind}>
      <div className="absolute inset-0 rounded-full" style={{ backgroundColor: color, boxShadow: 'inset 0 0 0 4px rgba(255,255,255,0.9), 0 8px 22px rgba(0,0,0,0.45)' }} />
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ height: (size * TALL) / DISC, borderRadius: `0 0 ${size / 2}px ${size / 2}px`, transform: mirror ? 'scaleX(-1)' : undefined }}
      >
        <AvatarFullBody
          customization={customization}
          pose={first}
          movingArms
          onEls={onEls}
          upperOverlay={overlay}
          style={{ position: 'absolute', left: (-LEFT * size) / DISC, top: (-TOP * size) / DISC, width: (FULL_W * size) / DISC }}
        />
      </div>
    </div>
  );
});
