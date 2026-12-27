export interface CareerRoute {
  stops: Array<{ x: number; y: number }>;
  path: string;
  columnWidth: number;
  rowHeight: number;
}

/** Lays `count` stops out in rows that turn back and forth, with one smooth line through them all. */
export function careerRoute(count: number, width: number, height: number): CareerRoute {
  const wide = width > 640;
  const columns = Math.max(1, Math.min(count, wide ? (count > 6 ? Math.ceil(count / 2) : count) : count <= 9 ? 3 : 4));
  const rows = Math.ceil(count / columns);
  const columnWidth = width / columns;
  const rowHeight = height / rows;
  const stops = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const at = i % columns;
    const column = row % 2 ? columns - 1 - at : at;
    // Neighbours sit a little higher and lower, so the way reads as a run and not as a table.
    const sway = Math.min(12, rowHeight * 0.08) * (at % 2 ? -1 : 1);
    return { x: (column + 0.5) * columnWidth, y: (row + 0.5) * rowHeight + sway - LIFT };
  });
  let path = "";
  stops.forEach((stop, i) => {
    const from = stops[i - 1];
    if (!from) { path = `M${round(stop.x)} ${round(stop.y)}`; return; }
    if (Math.abs(stop.x - from.x) < 1) {
      // A turn to the next row bulges out to the side it is on.
      const out = (stop.x > width / 2 ? 1 : -1) * columnWidth * 0.42;
      path += `C${round(from.x + out)} ${round(from.y)} ${round(stop.x + out)} ${round(stop.y)} ${round(stop.x)} ${round(stop.y)}`;
    } else {
      const middle = (from.x + stop.x) / 2;
      path += `C${round(middle)} ${round(from.y)} ${round(middle)} ${round(stop.y)} ${round(stop.x)} ${round(stop.y)}`;
    }
  });
  return { stops, path, columnWidth, rowHeight };
}

/** Names hang under their crests: the stops sit this much above the middle of their row. */
const LIFT = 22;

const round = (value: number) => Math.round(value * 10) / 10;
