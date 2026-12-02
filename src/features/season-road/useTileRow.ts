"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { LEVELS_PER_CHAPTER } from "./road";

/**
 * The Road's tile row on a desktop mouse (owner 12-01: "scroll this carousel left and right with the mouse"): a vertical
 * wheel scrolls it sideways while it can still move that way (otherwise the page scrolls), a drag pulls it, and both
 * settle on a tile edge. Phones keep native swipe and CSS snap. Reports the chapter in view for the pager.
 */
export function useTileRow(lastLevel: number) {
  const [row, setRow] = useState<HTMLDivElement | null>(null);
  const [chapter, setChapter] = useState(1);
  const dragged = useRef(false);

  const tiles = useCallback(() => (row ? Array.from(row.querySelectorAll<HTMLElement>("[data-road-tile]")) : []), [row]);

  /** Where a tile's left edge sits in the row's scroll coordinates. */
  const leftOf = useCallback((tile: HTMLElement) => (row ? tile.offsetLeft - row.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft || "0") : 0), [row]);

  const settle = useCallback(() => {
    if (!row) return;
    const list = tiles();
    if (!list.length) return;
    const nearest = list.reduce((best, t) => (Math.abs(leftOf(t) - row.scrollLeft) < Math.abs(leftOf(best) - row.scrollLeft) ? t : best), list[0]!);
    row.scrollTo({ left: leftOf(nearest), behavior: "smooth" });
  }, [row, tiles, leftOf]);

  const scrollToLevel = useCallback(
    (level: number, align: "start" | "center" = "start", smooth = true) => {
      if (!row) return;
      const tile = row.querySelector<HTMLElement>(`[data-road-tile="${level}"]`);
      if (!tile) return;
      const left = align === "start" ? leftOf(tile) : leftOf(tile) - (row.clientWidth - tile.offsetWidth) / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
    },
    [row, leftOf],
  );

  // The chapter in view: the one holding the tile at the row's centre.
  useEffect(() => {
    if (!row) return;
    let frame = 0;
    const read = () => {
      const list = tiles();
      const centre = row.scrollLeft + row.clientWidth / 2;
      const at = list.find((t) => leftOf(t) + t.offsetWidth >= centre) ?? list[list.length - 1];
      const level = Number(at?.dataset.roadTile ?? 1);
      setChapter(Math.max(1, Math.ceil(Math.min(level, lastLevel) / LEVELS_PER_CHAPTER)));
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    read();
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      row.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [row, tiles, leftOf, lastLevel]);

  // Wheel → sideways, only while the row can still move that way.
  useEffect(() => {
    if (!row) return;
    let idle = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = row.scrollWidth - row.clientWidth;
      if ((e.deltaY > 0 && row.scrollLeft >= max - 1) || (e.deltaY < 0 && row.scrollLeft <= 1)) return;
      e.preventDefault();
      row.scrollLeft += e.deltaY;
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 160);
    };
    row.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      row.removeEventListener("wheel", onWheel);
      window.clearTimeout(idle);
    };
  }, [row, settle]);

  // Drag with the mouse (touch keeps native scrolling); a drag doesn't count as a tap on the tile it ends on.
  useEffect(() => {
    if (!row) return;
    let start: { x: number; left: number; id: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      start = { x: e.clientX, left: row.scrollLeft, id: e.pointerId };
      dragged.current = false;
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      if (!dragged.current && Math.abs(dx) < 5) return;
      if (!dragged.current) {
        dragged.current = true;
        row.setPointerCapture(e.pointerId);
        row.style.cursor = "grabbing";
      }
      row.scrollLeft = start.left - dx;
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      start = null;
      row.style.cursor = "";
      if (dragged.current) settle();
    };
    const click = (e: MouseEvent) => {
      if (!dragged.current) return;
      e.stopPropagation();
      e.preventDefault();
      dragged.current = false;
    };
    row.addEventListener("pointerdown", down);
    row.addEventListener("pointermove", move);
    row.addEventListener("pointerup", up);
    row.addEventListener("pointercancel", up);
    row.addEventListener("click", click, true);
    return () => {
      row.removeEventListener("pointerdown", down);
      row.removeEventListener("pointermove", move);
      row.removeEventListener("pointerup", up);
      row.removeEventListener("pointercancel", up);
      row.removeEventListener("click", click, true);
    };
  }, [row, settle]);

  return { attach: setRow, row, chapter, scrollToLevel };
}
