/**
 * A sponsor's face for the stadium's LED boards, in the boards' own panel format (Stadium3D's `boardTexture` lays four
 * of these side by side on its 1536 × 96 canvas and adds the gloss, scan lines and seams): the brand panel (the logo
 * when there is one and it has loaded, else the name in the sponsor's colours) alternating with the line panel in the
 * colours swapped. The Ads site's preview (`panelTexture` / `textPanel`) draws the same thing.
 */

import type { SponsorSlot } from './feed';

/** Structurally Stadium3D's BoardPanel. */
export interface SponsorPanel { bg: string; draw: (ctx: CanvasRenderingContext2D, x: number, w: number, h: number) => void }

/** Upper-case text centred in the panel, `scale` of its height tall, shrunk to fit its width. */
function textPanel(text: string, bg: string, fg: string, scale: number): SponsorPanel {
  return {
    bg,
    draw: (ctx, x, w, h) => {
      const label = text.toUpperCase();
      const font = (size: number) => `800 ${size}px Poppins, Arial, sans-serif`;
      let size = h * scale;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = fg;
      ctx.font = font(size);
      const room = w - 44;
      const wide = ctx.measureText(label).width;
      if (wide > room) {
        size *= room / wide;
        ctx.font = font(size);
      }
      ctx.fillText(label, x + w / 2, h / 2 + size * 0.04);
      ctx.restore();
    },
  };
}

/** The logo fitted inside the panel, whole, on the sponsor's background. */
function imagePanel(image: HTMLImageElement, bg: string): SponsorPanel {
  return {
    bg,
    draw: (ctx, x, w, h) => {
      const iw = image.naturalWidth || image.width;
      const ih = image.naturalHeight || image.height;
      if (!iw || !ih) return;
      const fit = Math.min((w - 20) / iw, (h - 12) / ih);
      ctx.drawImage(image, x + (w - iw * fit) / 2, (h - ih * fit) / 2, iw * fit, ih * fit);
    },
  };
}

/** The four panels of a sponsor's face: brand, line, brand, line (brand four times when there is no line). */
export function sponsorFace(slot: SponsorSlot, image: HTMLImageElement | null): SponsorPanel[] {
  const brand = image ? imagePanel(image, slot.bg) : textPanel(slot.text, slot.bg, slot.fg, 0.6);
  const line = slot.line ? textPanel(slot.line, slot.fg, slot.bg, 0.46) : brand;
  return [brand, line, brand, line];
}
