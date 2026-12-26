'use client';

/**
 * A fixed creative on the stadium boards, for the Ads site's live preview: the same faces a served sponsor gets
 * (`sponsorFace`), on every board, all the time. Nothing is fetched and nothing is counted.
 */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { sponsorFace } from './boardPanels';
import type { SponsorSlot } from './feed';
import type { BoardShape } from './useSponsorBoards';

export interface BoardPreview { text: string; line: string; bg: string; fg: string; imageUrl: string | null }

function createPreview(shape: BoardShape) {
  let shown: THREE.Texture[] | null = null;
  const dispose = (textures: THREE.Texture[] | null) => new Set(textures ?? []).forEach((texture) => texture.dispose());
  return {
    /** Shows this creative until the returned function is called. */
    show(preview: BoardPreview): () => void {
      let live = true;
      const slot: SponsorSlot = { lineId: 'preview', campaignId: 'preview', brand: preview.text, ...preview };
      const build = (image: HTMLImageElement | null): THREE.Texture[] => {
        const byLen = new Map<number, THREE.Texture>();
        return shape.lens.map((len) => {
          let texture = byLen.get(len);
          if (!texture) {
            texture = shape.texture(sponsorFace(slot, image));
            texture.repeat.set(len / shape.faceLen, 1);
            byLen.set(len, texture);
          }
          return texture;
        });
      };
      let mine: THREE.Texture[] | null = build(null);
      shown = mine;
      const redraw = (image: HTMLImageElement | null) => {
        if (!live) return;
        try {
          const next = build(image);
          const old = mine;
          mine = next;
          shown = next;
          dispose(old);
        } catch { /* the name stays */ }
      };
      let image: HTMLImageElement | null = null;
      if (preview.imageUrl) {
        image = new Image();
        if (!preview.imageUrl.startsWith('data:')) image.crossOrigin = 'anonymous';
        const loaded = image;
        image.onload = () => redraw(loaded);
        image.src = preview.imageUrl;
      } else if (typeof document !== 'undefined' && document.fonts) {
        // The board font may arrive after the first draw: draw the name again once it is in.
        void document.fonts.load('800 48px Poppins').then(() => redraw(null), () => undefined);
      }
      return () => {
        live = false;
        if (image) image.onload = null;
        if (shown === mine) shown = null;
        dispose(mine);
      };
    },
    /** Once a frame: the textures the boards show (one per board) scrolled to `scroll`, or null with no preview. */
    frame(scroll: number): THREE.Texture[] | null {
      if (shown) for (const texture of shown) texture.offset.x = scroll;
      return shown;
    },
  };
}

export type PreviewBoards = Pick<ReturnType<typeof createPreview>, 'frame'>;

export function usePreviewBoards(preview: BoardPreview | null | undefined, shape: BoardShape): PreviewBoards {
  const runtime = useMemo(() => createPreview(shape), [shape]);
  const on = !!preview;
  const text = preview?.text ?? '';
  const line = preview?.line ?? '';
  const bg = preview?.bg ?? '';
  const fg = preview?.fg ?? '';
  const imageUrl = preview?.imageUrl ?? null;
  useEffect(() => {
    if (!on) return;
    return runtime.show({ text, line, bg, fg, imageUrl });
  }, [runtime, on, text, line, bg, fg, imageUrl]);
  return runtime;
}
