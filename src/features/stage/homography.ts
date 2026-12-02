/**
 * The CSS transform that maps an element's own w × h box onto any four screen points (a projective map, so a DOM board
 * can lie exactly on the 3D pitch and still be the real, clickable element). `quad`: x0,y0 … x3,y3 for the box's
 * top-left, top-right, bottom-right, bottom-left. Use with `transform-origin: 0 0`.
 */
export function quadMatrix3d(w: number, h: number, quad: number[]): string {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = quad;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  let a: number, b: number, d: number, e: number, g: number, k: number;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
    a = x1 - x0;
    b = x3 - x0;
    d = y1 - y0;
    e = y3 - y0;
    g = 0;
    k = 0;
  } else {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    k = (dx1 * dy3 - dx3 * dy1) / den;
    a = x1 - x0 + g * x1;
    b = x3 - x0 + k * x3;
    d = y1 - y0 + g * y1;
    e = y3 - y0 + k * y3;
  }
  // Unit square → quad, scaled to the element's px box; column-major for matrix3d.
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => (Math.abs(v) < 1e-12 ? 0 : v).toPrecision(8)).join(',')})`;
}

/** Where the transform puts a point of the box (px in the box → screen px): the same map, for tests and hit checks. */
export function mapQuad(w: number, h: number, quad: number[], x: number, y: number): { x: number; y: number } {
  const m = quadMatrix3d(w, h, quad)
    .slice(9, -1)
    .split(',')
    .map(Number);
  const X = m[0] * x + m[4] * y + m[12];
  const Y = m[1] * x + m[5] * y + m[13];
  const W = m[3] * x + m[7] * y + m[15];
  return { x: X / W, y: Y / W };
}

/** An element's layout box inside `root` (offsets: the transform on the root doesn't change them); null outside it. */
export function layoutBox(el: HTMLElement, root: HTMLElement): { x: number; y: number; w: number; h: number } | null {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    const parent: Element | null = node.offsetParent;
    if (!parent || (parent !== root && !root.contains(parent))) return null;
    node = parent as HTMLElement;
  }
  return node === root ? { x, y, w: el.offsetWidth, h: el.offsetHeight } : null;
}
