import { AVATAR_SLOTS, getAvatarPart, getSkinPart, partOnSkin } from "@/lib/avatars/parts";
import type { AvatarCustomization } from "@/types/game";
import { loadPicture } from "./sharePicture";

const RATIO = 495.25 / 543.03;
/** The avatar to the waist, for a share picture: the same parts at the same places as `AvatarPreview`, on a canvas. */
export async function avatarPainter(look: AvatarCustomization): Promise<(g: CanvasRenderingContext2D, x: number, y: number, height: number) => void> {
  const parts = AVATAR_SLOTS.flatMap((slot) => partOnSkin(getAvatarPart(look[slot]), look.skin) ?? []);
  const [body, ...images] = await Promise.all([getSkinPart(look.skin).asset, ...parts.map((part) => part.asset)].map(loadPicture));
  return (g, x, y, height) => {
    const width = height * RATIO, left = x - width / 2, top = y - height / 2;
    if (body) {
      const k = Math.min(width / body.naturalWidth, height / body.naturalHeight), w = body.naturalWidth * k, h = body.naturalHeight * k;
      g.drawImage(body, x - w / 2, y - h / 2, w, h);
    }
    images.forEach((image, i) => {
      if (!image) return;
      const { position } = parts[i]!, w = (position.width / 100) * width;
      g.drawImage(image, left + (position.left / 100) * width, top + (position.top / 100) * height, w, (w * image.naturalHeight) / image.naturalWidth);
    });
  };
}
