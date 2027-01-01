"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronDown, Pipette } from "lucide-react";
import type { CreativeDraft } from "../api/adsTypes";
import { DARK_INK, LIGHT_INK, PALETTE, READABLE, contrast, hexToHsv, hsvToHex, inkFor, mainColours, parseHex, type Hsv } from "../lib/colour";

type EyeDropperWindow = Window & { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
const nameOf = (hex: string) => PALETTE.find((colour) => colour.hex === hex.toUpperCase())?.name;

/** The colours of the uploaded logo, or none (no logo, or a picture from a site that does not let us read it). */
function useLogoColours(imageUrl: string | null | undefined, wanted: boolean): string[] {
  const [found, setFound] = useState<{ url: string; colours: string[] } | null>(null);
  useEffect(() => {
    if (!imageUrl || !wanted) return;
    let live = true;
    const image = new Image();
    if (!imageUrl.startsWith("data:")) image.crossOrigin = "anonymous";
    image.onload = () => {
      if (!live) return;
      const canvas = document.createElement("canvas");
      const fit = Math.min(1, 96 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * fit));
      canvas.height = Math.max(1, Math.round(image.height * fit));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      try { setFound({ url: imageUrl, colours: mainColours(ctx.getImageData(0, 0, canvas.width, canvas.height).data) }); } catch { /* not ours to read */ }
    };
    image.src = imageUrl;
    return () => { live = false; };
  }, [imageUrl, wanted]);
  return found && found.url === imageUrl ? found.colours : [];
}

/** Saturation across, brightness up, for the hue below it. */
function ShadeArea({ hsv, onPick }: { hsv: Hsv; onPick: (hsv: Hsv) => void }) {
  const at = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (value: number) => Math.max(0, Math.min(1, value));
    onPick({ ...hsv, s: share((event.clientX - box.left) / box.width), v: share(1 - (event.clientY - box.top) / box.height) });
  };
  const nudge = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const [ds, dv] = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] } as Record<string, [number, number]>)[event.key] ?? [0, 0];
    if (!ds && !dv) return;
    event.preventDefault();
    onPick({ ...hsv, s: Math.max(0, Math.min(1, hsv.s + ds)), v: Math.max(0, Math.min(1, hsv.v + dv)) });
  };
  return (
    <div
      className="shade" role="slider" tabIndex={0} aria-label="Shade" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hsv.v * 100)}
      aria-valuetext={`${Math.round(hsv.s * 100)}% strong, ${Math.round(hsv.v * 100)}% bright`}
      style={{ backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }) }} onKeyDown={nudge}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); at(event); }}
      onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) at(event); }}
    >
      <i style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hsvToHex(hsv) }} />
    </div>
  );
}

function Panel({ id, up, creative, onChange, onClose }: { id: string; /** Above the field, where there is more room. */ up: boolean; creative: CreativeDraft; onChange: (next: CreativeDraft) => void; onClose: () => void }) {
  const bg = parseHex(creative.bg) ?? "#FFFFFF";
  const [hsv, setHsv] = useState(() => hexToHsv(bg));
  const [typed, setTyped] = useState<string | null>(null);
  // Lettering the visitor chose stays while it can be read; otherwise it follows the board.
  const chosen = useRef(false);
  const logo = useLogoColours(creative.imageUrl, true);
  const box = useRef<HTMLDivElement | null>(null);
  // On a phone there may be too little room both above and below: then the page moves the few steps it takes to show all of it.
  useEffect(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView?.({ block: "nearest" }); }, []);
  // A grey has no hue of its own: the slider keeps the one it had.
  const shown = hsvToHex(hsv) === bg ? hsv : hexToHsv(bg);
  const set = (hex: string, next: Hsv = hexToHsv(hex)) => {
    setHsv(next);
    const keep = chosen.current && contrast(creative.fg, hex) >= READABLE;
    onChange({ ...creative, bg: hex, fg: keep ? creative.fg : inkFor(hex) });
  };
  const pick = (next: Hsv) => { setTyped(null); set(hsvToHex(next), next); };
  const pickHex = (hex: string) => { setTyped(null); set(hex); };
  const eyedropper = typeof window !== "undefined" ? (window as EyeDropperWindow).EyeDropper : undefined;
  const chips = (label: string, colours: readonly { name: string; hex: string }[]) => (
    <div className="chipsrow">
      <span className="lbl">{label}</span>
      <div className="tones" role="group" aria-label={label}>
        {colours.map(({ name, hex }) => <button type="button" key={hex} title={name} aria-label={name} aria-pressed={hex === bg} style={{ background: hex }} onClick={() => pickHex(hex)} />)}
      </div>
    </div>
  );
  const readable = contrast(creative.fg, bg) >= READABLE;
  return (
    <div
      className={`colourpanel${up ? " up" : ""}`} id={id} role="dialog" aria-label="Board colour" ref={box} tabIndex={-1}
      onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}
    >
      <ShadeArea hsv={shown} onPick={pick} />
      <input className="hue" type="range" min={0} max={359} value={Math.round(shown.h) % 360} aria-label="Hue" onChange={(event) => pick({ ...shown, h: Number(event.target.value) })} />
      <div className="hexrow">
        <label className="f">Hex code
          <input
            className="in" spellCheck={false} autoComplete="off" maxLength={7} value={typed ?? bg}
            onChange={(event) => { const text = event.target.value; setTyped(text); const hex = text.trim().replace(/^#/, "").length === 6 ? parseHex(text) : null; if (hex) set(hex); }}
            onBlur={() => { const hex = typed === null ? null : parseHex(typed); if (hex && hex !== bg) set(hex); setTyped(null); }}
          />
        </label>
        {eyedropper ? (
          <button type="button" className="btn" aria-label="Pick a colour from the screen" title="Pick a colour from the screen" onClick={() => { new eyedropper().open().then(({ sRGBHex }) => { const hex = parseHex(sRGBHex); if (hex) pickHex(hex); }, () => undefined); }}><Pipette aria-hidden="true" /></button>
        ) : null}
      </div>
      {logo.length ? chips("From your logo", logo.map((hex) => ({ name: nameOf(hex) ?? hex, hex }))) : null}
      {chips("Standard colours", PALETTE)}
      <div className="chipsrow">
        <span className="lbl">Lettering</span>
        <div className="seg" role="group" aria-label="Lettering">
          {[{ name: "White", hex: LIGHT_INK }, { name: "Dark", hex: DARK_INK }].map(({ name, hex }) => (
            <button type="button" key={hex} aria-pressed={creative.fg.toUpperCase() === hex} onClick={() => { chosen.current = true; onChange({ ...creative, fg: hex }); }}>{name}</button>
          ))}
        </div>
      </div>
      {readable ? null : <p className="small warn" role="status">This lettering is hard to read on this colour.</p>}
      <button type="button" className="btn primary" onClick={onClose}>Done</button>
    </div>
  );
}

/** About how tall the open panel is, with a row of colours from a logo. */
const PANEL_H = 590;

/** The board's colour: any brand colour by hex code, by eye, from the logo or from a short standard list. */
export function ColourField({ creative, onChange, dark }: { creative: CreativeDraft; onChange: (next: CreativeDraft) => void; dark?: boolean }) {
  const [open, setOpen] = useState<false | "down" | "up">(false);
  const id = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => {
      if (root.current?.contains(event.target as Node)) return;
      // Leaving the code field is what takes a short code (#14f): it has to happen before the panel is gone.
      const field = document.activeElement;
      if (field instanceof HTMLInputElement && root.current?.contains(field)) field.blur();
      setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open]);
  const toggle = () => {
    const box = trigger.current?.getBoundingClientRect();
    const below = box ? window.innerHeight - box.bottom : PANEL_H;
    // Upwards only where the page has that much above it: what sticks out below can be scrolled to, what sticks out at the top cannot.
    setOpen((now) => (now ? false : box && below < PANEL_H && box.top > below && box.top + window.scrollY > PANEL_H ? "up" : "down"));
  };
  const hex = creative.bg.toUpperCase();
  const name = nameOf(hex);
  return (
    <div className={`colourfield${dark ? " dark" : ""}`} ref={root}>
      <span className="flabel" id={`${id}-label`}>Board colour</span>
      <button type="button" ref={trigger} className="in colourbtn" aria-haspopup="dialog" aria-expanded={!!open} aria-controls={open ? id : undefined} aria-labelledby={`${id}-label ${id}-value`} onClick={toggle}>
        <i style={{ background: hex }} aria-hidden="true" />
        <span id={`${id}-value`}>{name ? <>{name} <span className="hex">{hex}</span></> : hex}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open ? <Panel id={id} up={open === "up"} creative={creative} onChange={onChange} onClose={() => { setOpen(false); trigger.current?.focus(); }} /> : null}
    </div>
  );
}
